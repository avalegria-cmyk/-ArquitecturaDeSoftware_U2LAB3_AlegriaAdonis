package com.example.api_gateway.auth;

import java.util.Map;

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
import reactor.core.scheduler.Schedulers;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    public record LoginRequest(String usuario, String contrasena) {
    }

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public Mono<ResponseEntity<Map<String, Object>>> login(@RequestBody LoginRequest datos,
            ServerWebExchange exchange) {
        // La auditoría solo recibe el nombre de usuario, nunca la contraseña
        if (datos.usuario() != null) {
            exchange.getAttributes().put(AuditoriaFilter.USUARIO, datos.usuario());
        }
        // BCrypt solo usa 72 bytes, por eso se limita el tamaño de la contraseña
        if (datos.usuario() == null || datos.contrasena() == null
                || datos.usuario().isBlank() || datos.contrasena().isBlank()
                || datos.usuario().length() > 50 || datos.contrasena().length() > 72) {
            return Mono.just(respuesta(HttpStatus.BAD_REQUEST, "Debes enviar un usuario y una contraseña válidos"));
        }
        // BCrypt es lento a propósito, así que se ejecuta fuera del hilo principal
        return Mono.fromCallable(() -> authService.login(datos.usuario().trim(), datos.contrasena()))
            .subscribeOn(Schedulers.boundedElastic())
            .map(resultado -> resultado.map(ResponseEntity::ok)
                .orElseGet(() -> respuesta(HttpStatus.UNAUTHORIZED, "Usuario o contraseña incorrectos")));
    }

    @GetMapping("/perfil")
    public Map<String, Object> perfil(@AuthenticationPrincipal Jwt jwt) {
        return Map.of("usuario", jwt.getSubject(), "rol", jwt.getClaimAsString("rol"));
    }

    private static ResponseEntity<Map<String, Object>> respuesta(HttpStatus status, String mensaje) {
        return ResponseEntity.status(status).body(Map.of("status", status.value(), "error", mensaje));
    }
}
