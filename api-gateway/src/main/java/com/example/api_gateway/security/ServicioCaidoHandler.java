package com.example.api_gateway.security;

import java.net.ConnectException;
import java.net.UnknownHostException;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.server.WebExceptionHandler;

import reactor.core.publisher.Mono;

// Si un microservicio está caído, responde 503 sin mostrar detalles internos
@Component
@Order(-2)
public class ServicioCaidoHandler implements WebExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(ServicioCaidoHandler.class);

    @Override
    public Mono<Void> handle(ServerWebExchange exchange, Throwable error) {
        boolean caido = error instanceof ConnectException || error instanceof UnknownHostException;
        if (!caido || exchange.getResponse().isCommitted()) {
            return Mono.error(error);
        }
        log.error("No se pudo conectar con el microservicio: {}", error.getMessage());
        return JsonResponse.error(exchange.getResponse(), HttpStatus.SERVICE_UNAVAILABLE,
            "El servicio no está disponible en este momento");
    }
}
