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

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import reactor.core.publisher.Mono;

@Tag(name = "Autenticación", description = "Inicio de sesión y datos de la cuenta del token")
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    public record LoginRequest(
        @Schema(example = "admin@facturacion.local", maxLength = 120) String correo,
        @Schema(example = "tu-contraseña", format = "password", maxLength = 72) String contrasena) {
    }

    // Ejemplos que muestra Swagger UI (no son datos reales)
    private static final String TOKEN = """
        {"token": "eyJhbGciOiJSUzI1NiJ9...", "tipo": "Bearer", "expira_en": 1800,
         "usuario": "admin@facturacion.local", "nombre": "Administrador", "codigo": 1, "rol": "ADMINISTRADOR"}""";
    private static final String ERROR_401 = """
        {"status": 401, "error": "Correo o contraseña incorrectos"}""";

    private static final Logger log = LoggerFactory.getLogger(AuthController.class);
    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @Operation(summary = "Iniciar sesión",
        description = "Valida el correo y la contraseña con el servicio Cliente y devuelve un JWT firmado con RS256 "
            + "que dura 30 minutos. Es público, pero tiene un límite de 5 intentos por minuto para cada IP.")
    @ApiResponse(responseCode = "200", description = "Credenciales correctas",
        content = @Content(examples = @ExampleObject(TOKEN)))
    @ApiResponse(responseCode = "400", description = "Falta el correo o la contraseña, o son demasiado largos")
    @ApiResponse(responseCode = "401", description = "Correo o contraseña incorrectos",
        content = @Content(examples = @ExampleObject(ERROR_401)))
    @ApiResponse(responseCode = "429", description = "Demasiados intentos; la cabecera Retry-After indica cuánto esperar")
    @ApiResponse(responseCode = "503", description = "El servicio Cliente no responde")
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

    @Operation(summary = "Ver la cuenta del token",
        description = "Devuelve el correo, el rol y el código guardados en el token. Sirve para comprobar el token.",
        security = @SecurityRequirement(name = "bearerAuth"))
    @ApiResponse(responseCode = "200", description = "Datos de la cuenta",
        content = @Content(examples = @ExampleObject("""
            {"usuario": "admin@facturacion.local", "rol": "ADMINISTRADOR", "codigo": 1}""")))
    @ApiResponse(responseCode = "401", description = "Falta el token o no es válido")
    @GetMapping("/perfil")
    public Map<String, Object> perfil(@AuthenticationPrincipal Jwt jwt) {
        return Map.of("usuario", jwt.getSubject(), "rol", jwt.getClaimAsString("rol"),
            "codigo", jwt.getClaims().getOrDefault("codigo", 0));
    }

    private static ResponseEntity<Map<String, Object>> respuesta(HttpStatus status, String mensaje) {
        return ResponseEntity.status(status).body(Map.of("status", status.value(), "error", mensaje));
    }
}
