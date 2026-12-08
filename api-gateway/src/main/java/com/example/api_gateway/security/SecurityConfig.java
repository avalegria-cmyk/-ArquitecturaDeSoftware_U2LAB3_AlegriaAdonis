package com.example.api_gateway.security;

import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.reactive.EnableWebFluxSecurity;
import org.springframework.security.config.web.server.SecurityWebFiltersOrder;
import org.springframework.security.config.web.server.ServerHttpSecurity;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import org.springframework.security.oauth2.server.resource.authentication.ReactiveJwtAuthenticationConverterAdapter;
import org.springframework.security.web.server.SecurityWebFilterChain;
import org.springframework.security.web.server.ServerAuthenticationEntryPoint;
import org.springframework.security.web.server.authorization.ServerAccessDeniedHandler;
import org.springframework.security.web.server.context.NoOpServerSecurityContextRepository;
import org.springframework.security.web.server.header.ReferrerPolicyServerHttpHeadersWriter.ReferrerPolicy;
import org.springframework.security.web.server.header.XFrameOptionsServerHttpHeadersWriter.Mode;
import org.springframework.security.web.server.util.matcher.ServerWebExchangeMatchers;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.reactive.UrlBasedCorsConfigurationSource;

@Configuration
@EnableWebFluxSecurity
public class SecurityConfig {

    private static final String ADMIN = "ADMINISTRADOR";
    private static final String USUARIO = "USUARIO";
    private static final String CLIENTE = "CLIENTE";

    // Documentación: Swagger UI y las especificaciones OpenAPI son públicas y de solo lectura (GET).
    // Va en una cadena aparte porque Swagger UI necesita cargar sus scripts, estilos e íconos,
    // y la CSP de la API (default-src 'none') los bloquearía. Las pruebas que se hacen desde
    // Swagger UI llaman a /api/**, así que pasan por la cadena de abajo con su JWT y su rol
    @Bean
    @Order(1)
    SecurityWebFilterChain documentacion(ServerHttpSecurity http,
            @Value("${app.rate-limit.general}") int limiteGeneral,
            @Value("${app.rate-limit.login}") int limiteLogin) {
        return http
            .securityMatcher(ServerWebExchangeMatchers.pathMatchers(HttpMethod.GET,
                "/swagger-ui.html", "/swagger-ui/**", "/webjars/swagger-ui/**", "/v3/api-docs/**", "/docs/**"))
            .csrf(ServerHttpSecurity.CsrfSpec::disable)
            .httpBasic(ServerHttpSecurity.HttpBasicSpec::disable)
            .formLogin(ServerHttpSecurity.FormLoginSpec::disable)
            .logout(ServerHttpSecurity.LogoutSpec::disable)
            .securityContextRepository(NoOpServerSecurityContextRepository.getInstance())
            .headers(h -> h
                .hsts(ServerHttpSecurity.HeaderSpec.HstsSpec::disable)
                .frameOptions(f -> f.mode(Mode.DENY))
                .referrerPolicy(r -> r.policy(ReferrerPolicy.NO_REFERRER))
                // Solo recursos del mismo gateway; los íconos de Swagger UI vienen como data:
                .contentSecurityPolicy(c -> c.policyDirectives(
                    "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'")))
            .addFilterAt(new AuditoriaFilter(), SecurityWebFiltersOrder.FIRST)
            .addFilterAfter(new RateLimitFilter(limiteGeneral, limiteLogin), SecurityWebFiltersOrder.CORS)
            .authorizeExchange(auth -> auth.anyExchange().permitAll())
            .build();
    }

    @Bean
    @Order(2)
    SecurityWebFilterChain seguridad(ServerHttpSecurity http,
            UrlBasedCorsConfigurationSource cors,
            @Value("${app.rate-limit.general}") int limiteGeneral,
            @Value("${app.rate-limit.login}") int limiteLogin) {

        ServerAuthenticationEntryPoint sinSesion = (exchange, error) -> JsonResponse.error(
            exchange.getResponse(), HttpStatus.UNAUTHORIZED, "Debes iniciar sesión o tu token no es válido");
        ServerAccessDeniedHandler sinPermiso = (exchange, error) -> JsonResponse.error(
            exchange.getResponse(), HttpStatus.FORBIDDEN, "No tienes permiso para realizar esta operación");

        return http
            // No se usan cookies ni sesiones: cada solicitud lleva su JWT
            .csrf(ServerHttpSecurity.CsrfSpec::disable)
            .httpBasic(ServerHttpSecurity.HttpBasicSpec::disable)
            .formLogin(ServerHttpSecurity.FormLoginSpec::disable)
            .logout(ServerHttpSecurity.LogoutSpec::disable)
            .securityContextRepository(NoOpServerSecurityContextRepository.getInstance())
            .cors(c -> c.configurationSource(cors))
            .headers(h -> h
                // HSTS obligaría al navegador a usar HTTPS en todos los proyectos de localhost
                .hsts(ServerHttpSecurity.HeaderSpec.HstsSpec::disable)
                .frameOptions(f -> f.mode(Mode.DENY))
                .referrerPolicy(r -> r.policy(ReferrerPolicy.NO_REFERRER))
                .contentSecurityPolicy(c -> c.policyDirectives("default-src 'none'; frame-ancestors 'none'")))
            // La auditoría va primero para registrar también los accesos rechazados
            .addFilterAt(new AuditoriaFilter(), SecurityWebFiltersOrder.FIRST)
            .addFilterAfter(AuditoriaFilter::identificar, SecurityWebFiltersOrder.AUTHENTICATION)
            .addFilterAfter(new RateLimitFilter(limiteGeneral, limiteLogin), SecurityWebFiltersOrder.CORS)
            // RBAC: las reglas se revisan de arriba hacia abajo
            .authorizeExchange(auth -> auth
                .pathMatchers(HttpMethod.GET, "/").permitAll()
                .pathMatchers(HttpMethod.POST, "/api/auth/login").permitAll()
                // Catálogo público: el inventario se puede ver sin iniciar sesión
                .pathMatchers(HttpMethod.GET, "/api/productos", "/api/productos/*").permitAll()
                // CLIENTE solo consulta; el servicio Factura le devuelve únicamente sus facturas
                .pathMatchers(HttpMethod.GET, "/api/auth/perfil", "/api/facturas", "/api/facturas/**")
                    .hasAnyRole(ADMIN, USUARIO, CLIENTE)
                .pathMatchers(HttpMethod.GET, "/api/**").hasAnyRole(ADMIN, USUARIO)
                // El carrito de la tienda: solo una cuenta CLIENTE compra, y la factura sale a su nombre
                .pathMatchers(HttpMethod.POST, "/api/facturas/compras").hasRole(CLIENTE)
                .pathMatchers(HttpMethod.POST, "/api/facturas", "/api/facturas/*/detalle").hasAnyRole(ADMIN, USUARIO)
                .pathMatchers(HttpMethod.PATCH, "/api/facturas/*/detalle/*").hasAnyRole(ADMIN, USUARIO)
                .pathMatchers("/api/**").hasRole(ADMIN)
                .anyExchange().authenticated())
            .exceptionHandling(e -> e
                .authenticationEntryPoint(sinSesion)
                .accessDeniedHandler(sinPermiso))
            .oauth2ResourceServer(o -> o
                .authenticationEntryPoint(sinSesion)
                .accessDeniedHandler(sinPermiso)
                .jwt(j -> j.jwtAuthenticationConverter(convertidorRoles())))
            .build();
    }

    // Convierte "rol": "ADMINISTRADOR" en ROLE_ADMINISTRADOR
    private ReactiveJwtAuthenticationConverterAdapter convertidorRoles() {
        JwtGrantedAuthoritiesConverter roles = new JwtGrantedAuthoritiesConverter();
        roles.setAuthoritiesClaimName("rol");
        roles.setAuthorityPrefix("ROLE_");
        JwtAuthenticationConverter convertidor = new JwtAuthenticationConverter();
        convertidor.setJwtGrantedAuthoritiesConverter(roles);
        return new ReactiveJwtAuthenticationConverterAdapter(convertidor);
    }

    // Solo el frontend puede llamar a la API desde un navegador
    @Bean
    UrlBasedCorsConfigurationSource corsSource(@Value("${app.cors.allowed-origin}") String origen) {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(List.of(origen));
        config.setAllowedMethods(List.of("GET", "POST", "PATCH", "DELETE"));
        config.setAllowedHeaders(List.of("Authorization", "Content-Type"));
        config.setExposedHeaders(List.of("Retry-After"));
        config.setMaxAge(3600L);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }
}
