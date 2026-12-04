package com.example.api_gateway.auth;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.reactive.ReactorClientHttpConnector;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;

import com.example.api_gateway.security.JwtConfig;

import reactor.core.publisher.Mono;
import reactor.netty.http.client.HttpClient;

@Service
public class AuthService {

    // Lo que responde el servicio Cliente cuando el correo y la contraseña coinciden
    record Cuenta(Integer codigo, String correo, String nombre, String rol) {
    }

    private final WebClient servicioCliente;
    private final JwtEncoder jwtEncoder;
    private final Duration duracion;

    // Las cuentas y sus contraseñas (hash BCrypt) están en la base del servicio Cliente.
    // El gateway solo pregunta si los datos son correctos y, si lo son, firma el token
    public AuthService(JwtEncoder jwtEncoder,
            @Value("${app.cliente.url}") String urlCliente,
            @Value("${app.jwt.minutes}") long minutos) {
        this.jwtEncoder = jwtEncoder;
        this.duracion = Duration.ofMinutes(minutos);
        this.servicioCliente = WebClient.builder()
            .baseUrl(urlCliente)
            .clientConnector(new ReactorClientHttpConnector(HttpClient.create().responseTimeout(Duration.ofSeconds(10))))
            .build();
    }

    // Devuelve vacío si los datos no coinciden. Si el servicio Cliente está caído, el error sigue hacia el controlador
    public Mono<Optional<Map<String, Object>>> login(String correo, String contrasena) {
        return servicioCliente.post()
            .uri("/interno/autenticar")
            .bodyValue(Map.of("correo", correo, "contrasena", contrasena))
            .retrieve()
            .bodyToMono(Cuenta.class)
            .map(cuenta -> Optional.of(crearToken(cuenta)))
            .onErrorResume(WebClientResponseException.class, error -> error.getStatusCode().is4xxClientError()
                ? Mono.just(Optional.empty())
                : Mono.error(error));
    }

    private Map<String, Object> crearToken(Cuenta cuenta) {
        Instant ahora = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
            .issuer(JwtConfig.EMISOR)
            .audience(List.of(JwtConfig.AUDIENCIA))
            .subject(cuenta.correo())
            .issuedAt(ahora)
            .expiresAt(ahora.plus(duracion))
            .claim("rol", cuenta.rol())
            .claim("codigo", cuenta.codigo()) // El servicio Factura lo usa para mostrarle al CLIENTE solo sus facturas
            .build();
        JwsHeader header = JwsHeader.with(SignatureAlgorithm.RS256).build();
        String token = jwtEncoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();

        return Map.of(
            "token", token,
            "tipo", "Bearer",
            "expira_en", duracion.toSeconds(),
            "usuario", cuenta.correo(),
            "nombre", cuenta.nombre(),
            "codigo", cuenta.codigo(),
            "rol", cuenta.rol());
    }
}
