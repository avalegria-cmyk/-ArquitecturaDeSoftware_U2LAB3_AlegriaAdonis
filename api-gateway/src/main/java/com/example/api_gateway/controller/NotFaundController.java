package com.example.api_gateway.controller;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import io.swagger.v3.oas.annotations.Hidden;

// Respuesta interna para rutas que no existen: no se documenta
@Hidden
@RestController
public class NotFaundController {

    @RequestMapping("/not-found")
    @ResponseStatus(HttpStatus.NOT_FOUND)
    public Map<String, Object> notFound() {
        return Map.of(
            "status", "404",
            "error", "Not Found",
            "message", "La API no tiene esa ruta",
            "servicios", Map.of(
                "cliente", "/api/clientes",
                "producto", "/api/productos",
                "factura", "/api/facturas"
            )
        );
    }
}