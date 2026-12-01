package com.example.api_gateway.security;

import java.nio.charset.StandardCharsets;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.server.reactive.ServerHttpResponse;

import reactor.core.publisher.Mono;

// Escribe errores en formato JSON. Los mensajes son fijos, no vienen del usuario
public final class JsonResponse {

    private JsonResponse() {
    }

    public static Mono<Void> error(ServerHttpResponse response, HttpStatus status, String mensaje) {
        response.setStatusCode(status);
        response.getHeaders().setContentType(MediaType.APPLICATION_JSON);
        byte[] cuerpo = "{\"status\":%d,\"error\":\"%s\"}".formatted(status.value(), mensaje)
            .getBytes(StandardCharsets.UTF_8);
        return response.writeWith(Mono.just(response.bufferFactory().wrap(cuerpo)));
    }
}
