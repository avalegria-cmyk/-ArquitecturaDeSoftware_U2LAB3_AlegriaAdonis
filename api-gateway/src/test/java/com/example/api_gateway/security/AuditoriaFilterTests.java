package com.example.api_gateway.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;

class AuditoriaFilterTests {

    private static final String LOGIN = "/api/auth/login";

    @Test
    void clasificaLosEventos() {
        assertEquals("LOGIN_EXITOSO", AuditoriaFilter.evento(HttpMethod.POST, LOGIN, 200));
        assertEquals("LOGIN_FALLIDO", AuditoriaFilter.evento(HttpMethod.POST, LOGIN, 401));
        assertEquals("LIMITE_SUPERADO", AuditoriaFilter.evento(HttpMethod.POST, LOGIN, 429));
        assertEquals("ACCESO_SIN_AUTENTICAR", AuditoriaFilter.evento(HttpMethod.GET, "/api/clientes", 401));
        assertEquals("ACCESO_DENEGADO", AuditoriaFilter.evento(HttpMethod.POST, "/api/productos", 403));
        assertEquals("OPERACION_REALIZADA", AuditoriaFilter.evento(HttpMethod.POST, "/api/productos", 201));
        assertEquals("OPERACION_RECHAZADA", AuditoriaFilter.evento(HttpMethod.PATCH, "/api/productos/1", 422));
    }

    @Test
    void noRegistraLasConsultasPermitidas() {
        assertNull(AuditoriaFilter.evento(HttpMethod.GET, "/api/clientes", 200));
    }

    @Test
    void noPermiteAgregarLineasFalsas() {
        assertEquals("admin__evento_LOGIN_EXITOSO", AuditoriaFilter.limpiar("admin\r\nevento=LOGIN_EXITOSO"));
        assertEquals("-", AuditoriaFilter.limpiar(null));
        assertEquals(100, AuditoriaFilter.limpiar("a".repeat(500)).length());
    }
}
