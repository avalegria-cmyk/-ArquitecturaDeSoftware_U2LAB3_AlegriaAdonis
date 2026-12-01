package com.example.api_gateway.security;

import java.net.InetSocketAddress;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.security.core.context.ReactiveSecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.server.WebFilter;
import org.springframework.web.server.WebFilterChain;

import reactor.core.publisher.Mono;

// Registra los eventos de seguridad. Nunca guarda contraseñas, tokens ni el cuerpo de la solicitud
public class AuditoriaFilter implements WebFilter {

    public static final String USUARIO = "auditoria.usuario";
    private static final String ROL = "auditoria.rol";
    private static final Logger log = LoggerFactory.getLogger("AUDITORIA");

    // El registro se escribe cuando ya se conoce el código de la respuesta
    @Override
    public Mono<Void> filter(ServerWebExchange exchange, WebFilterChain chain) {
        exchange.getResponse().beforeCommit(() -> Mono.fromRunnable(() -> registrar(exchange)));
        return chain.filter(exchange);
    }

    // Este filtro va después de validar el token y guarda quién hizo la solicitud
    public static Mono<Void> identificar(ServerWebExchange exchange, WebFilterChain chain) {
        return ReactiveSecurityContextHolder.getContext()
            .doOnNext(contexto -> {
                if (contexto.getAuthentication() instanceof JwtAuthenticationToken jwt) {
                    exchange.getAttributes().put(USUARIO, jwt.getName());
                    exchange.getAttributes().put(ROL, String.valueOf(jwt.getToken().getClaimAsString("rol")));
                }
            })
            .then(chain.filter(exchange));
    }

    private static void registrar(ServerWebExchange exchange) {
        ServerHttpRequest solicitud = exchange.getRequest();
        HttpStatusCode respuesta = exchange.getResponse().getStatusCode();
        int estado = respuesta == null ? 200 : respuesta.value();
        String ruta = solicitud.getPath().value();
        String evento = evento(solicitud.getMethod(), ruta, estado);
        if (evento == null) {
            return;
        }
        InetSocketAddress remota = solicitud.getRemoteAddress();
        String ip = remota == null || remota.getAddress() == null
            ? "desconocida" : remota.getAddress().getHostAddress();

        String mensaje = "evento={} usuario={} rol={} ip={} metodo={} ruta={} estado={}";
        Object[] datos = {evento, limpiar(exchange.getAttribute(USUARIO)), limpiar(exchange.getAttribute(ROL)),
            ip, solicitud.getMethod(), limpiar(ruta), estado};
        if (estado >= 400) {
            log.warn(mensaje, datos);
        } else {
            log.info(mensaje, datos);
        }
    }

    // Devuelve null si la solicitud no es un evento de seguridad, por ejemplo una consulta permitida
    static String evento(HttpMethod metodo, String ruta, int estado) {
        boolean esLogin = metodo == HttpMethod.POST && ruta.equals("/api/auth/login");
        if (estado == 429) {
            return "LIMITE_SUPERADO";
        }
        if (esLogin) {
            return estado == 200 ? "LOGIN_EXITOSO" : "LOGIN_FALLIDO";
        }
        if (estado == 401) {
            return "ACCESO_SIN_AUTENTICAR";
        }
        if (estado == 403) {
            return "ACCESO_DENEGADO";
        }
        boolean cambiaDatos = metodo == HttpMethod.POST || metodo == HttpMethod.PATCH || metodo == HttpMethod.DELETE;
        if (cambiaDatos && ruta.startsWith("/api/")) {
            return estado < 400 ? "OPERACION_REALIZADA" : "OPERACION_RECHAZADA";
        }
        return null;
    }

    // Evita que alguien agregue líneas o campos falsos al registro
    static String limpiar(String valor) {
        if (valor == null || valor.isBlank()) {
            return "-";
        }
        String limpio = valor.replaceAll("[^A-Za-z0-9_./%@-]", "_");
        return limpio.length() > 100 ? limpio.substring(0, 100) : limpio;
    }
}
