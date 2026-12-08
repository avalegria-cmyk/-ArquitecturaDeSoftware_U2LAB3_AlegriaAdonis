package com.example.api_gateway.controller;

import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

@Tag(name = "Gateway", description = "Estado del gateway y rutas que publica")
@RestController
public class HomeController {

    @Operation(summary = "Estado del gateway",
        description = "Responde si el gateway está en marcha y muestra la ruta de cada microservicio. Es público.")
    @GetMapping("/")
    public Map<String, Object> inicio() {
        return Map.of(
            "application", "API GATEWAY Microservicio Factura",
            "message", "Funcionando correctamente. Bienvenido al API GATEWAY de microservicios",
            "version", "1.0.0",
            "servicios", Map.of(
                "cliente", "/api/clientes",
                "producto", "/api/productos",
                "factura", "/api/facturas"
            )
        );
    }
}