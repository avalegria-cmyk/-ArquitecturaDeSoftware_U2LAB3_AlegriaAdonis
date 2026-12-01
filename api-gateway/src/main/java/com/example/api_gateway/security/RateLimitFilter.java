package com.example.api_gateway.security;

import java.net.InetSocketAddress;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.server.WebFilter;
import org.springframework.web.server.WebFilterChain;

import reactor.core.publisher.Mono;

// Cuenta las solicitudes de cada IP por minuto. El login tiene un límite más bajo.
// No usa X-Forwarded-For porque el cliente puede falsificar ese encabezado.
public class RateLimitFilter implements WebFilter {

    private static final long VENTANA_MS = 60_000;

    private record Contador(long inicio, int total) {
    }

    private final Map<String, Contador> contadores = new ConcurrentHashMap<>();
    private final int limiteGeneral;
    private final int limiteLogin;

    public RateLimitFilter(int limiteGeneral, int limiteLogin) {
        this.limiteGeneral = limiteGeneral;
        this.limiteLogin = limiteLogin;
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, WebFilterChain chain) {
        boolean esLogin = exchange.getRequest().getMethod() == HttpMethod.POST
            && exchange.getRequest().getPath().value().equals("/api/auth/login");
        int limite = esLogin ? limiteLogin : limiteGeneral;

        InetSocketAddress remota = exchange.getRequest().getRemoteAddress();
        String ip = remota == null || remota.getAddress() == null
            ? "desconocida" : remota.getAddress().getHostAddress();

        long ahora = System.currentTimeMillis();
        // Evita que el mapa crezca sin límite
        if (contadores.size() > 10_000) {
            contadores.values().removeIf(c -> ahora - c.inicio() >= VENTANA_MS);
        }
        Contador actual = contadores.compute((esLogin ? "login:" : "general:") + ip, (clave, c) ->
            c == null || ahora - c.inicio() >= VENTANA_MS
                ? new Contador(ahora, 1)
                : new Contador(c.inicio(), c.total() + 1));

        if (actual.total() > limite) {
            long espera = Math.max(1, (VENTANA_MS - (ahora - actual.inicio())) / 1000);
            exchange.getResponse().getHeaders().set("Retry-After", String.valueOf(espera));
            return JsonResponse.error(exchange.getResponse(), HttpStatus.TOO_MANY_REQUESTS,
                "Demasiadas solicitudes. Intenta nuevamente en unos segundos");
        }
        return chain.filter(exchange);
    }
}
