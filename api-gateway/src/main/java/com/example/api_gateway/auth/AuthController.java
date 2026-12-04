package com.example.api_gateway.auth;

import java.nio.charset.StandardCharsets;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ServerWebExchange;

import com.example.api_gateway.security.AuditoriaFilter;

import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    public record LoginRequest(String correo, String contrasena) {
    }

    private static final Logger log = LoggerFactory.getLogger(AuthController.class);
    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public Mono<ResponseEntity<Map<String, Object>>> login(@RequestBody LoginRequest datos,
            ServerWebExchange exchange) {
        // La auditoría solo recibe el correo, nunca la contraseña
        if (datos.correo() != null) {
            exchange.getAttributes().put(AuditoriaFilter.USUARIO, datos.correo());
        }
        // BCrypt solo usa 72 bytes, por eso se limita el tamaño de la contraseña
        if (datos.correo() == null || datos.contrasena() == null
                || datos.correo().isBlank() || datos.contrasena().isBlank()
                || datos.correo().length() > 120
                || datos.contrasena().getBytes(StandardCharsets.UTF_8).length > 72) {
            return Mono.just(respuesta(HttpStatus.BAD_REQUEST, "Debes enviar un correo y una contraseña válidos"));
        }
        return authService.login(datos.correo().trim(), datos.contrasena())
            .map(resultado -> resultado.map(ResponseEntity::ok)
                .orElseGet(() -> respuesta(HttpStatus.UNAUTHORIZED, "Correo o contraseña incorrectos")))
            .onErrorResume(error -> {
                log.error("No se pudo validar el inicio de sesión con el servicio Cliente: {}", error.getMessage());
                return Mono.just(respuesta(HttpStatus.SERVICE_UNAVAILABLE, "El servicio no está disponible en este momento"));
            });
    }

    @GetMapping("/perfil")
    public Map<String, Object> perfil(@AuthenticationPrincipal Jwt jwt) {
        return Map.of("usuario", jwt.getSubject(), "rol", jwt.getClaimAsString("rol"),
            "codigo", jwt.getClaims().getOrDefault("codigo", 0));
    }

    private static ResponseEntity<Map<String, Object>> respuesta(HttpStatus status, String mensaje) {
        return ResponseEntity.status(status).body(Map.of("status", status.value(), "error", mensaje));
    }
}
