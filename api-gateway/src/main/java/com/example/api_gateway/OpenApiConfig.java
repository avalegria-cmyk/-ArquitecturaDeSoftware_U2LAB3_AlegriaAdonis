package com.example.api_gateway;

import java.util.List;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.servers.Server;

// Documenta la API propia del gateway (inicio de sesión y perfil).
// Las rutas de los microservicios no se importan aquí: Swagger UI las carga
// desde la especificación de cada servicio (ver springdoc.swagger-ui.urls)
@Configuration
public class OpenApiConfig {

    private static final String DESCRIPCION = """
        Punto de entrada único del sistema. Emite los tokens JWT, revisa el rol de cada solicitud \
        y la envía al microservicio que corresponde por la red interna de Docker.

        | Ruta pública | Servicio | Tecnología |
        |---|---|---|
        | /api/clientes/** | Cliente | Bun + Fastify + PostgreSQL |
        | /api/productos/** | Producto | Python + FastAPI + SQLite |
        | /api/facturas/** | Factura | NestJS + MongoDB |

        Para probar las rutas protegidas: ejecuta **POST /api/auth/login**, copia el token, \
        pulsa **Authorize** y pégalo. El menú de arriba cambia entre la documentación del gateway \
        y la de cada microservicio.
        """;

    @Bean
    public OpenAPI apiGatewayOpenAPI() {
        return new OpenAPI()
            .info(new Info()
                .title("API Gateway - Sistema de Microservicios")
                .description(DESCRIPCION)
                .version("2.0.0"))
            .servers(List.of(new Server().url("https://localhost:3000").description("API Gateway (HTTPS)")))
            .components(new Components().addSecuritySchemes("bearerAuth", new SecurityScheme()
                .type(SecurityScheme.Type.HTTP)
                .scheme("bearer")
                .bearerFormat("JWT")));
    }
}
