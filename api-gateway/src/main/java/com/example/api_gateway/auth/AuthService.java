package com.example.api_gateway.auth;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

import com.example.api_gateway.security.JwtConfig;

@Service
public class AuthService {

    private record Cuenta(String hash, String rol) {
    }

    private final Map<String, Cuenta> cuentas;
    private final PasswordEncoder encoder;
    private final JwtEncoder jwtEncoder;
    private final Duration duracion;

    // Las contraseñas no están en el código: solo llega su hash BCrypt por variables de entorno
    public AuthService(PasswordEncoder encoder, JwtEncoder jwtEncoder,
            @Value("${app.users.admin-hash}") String hashAdmin,
            @Value("${app.users.usuario-hash}") String hashUsuario,
            @Value("${app.jwt.minutes}") long minutos) {
        this.encoder = encoder;
        this.jwtEncoder = jwtEncoder;
        this.duracion = Duration.ofMinutes(minutos);
        this.cuentas = Map.of(
            "admin", new Cuenta(hashAdmin, "ADMINISTRADOR"),
            "usuario", new Cuenta(hashUsuario, "USUARIO"));
    }

    public Optional<Map<String, Object>> login(String usuario, String contrasena) {
        Cuenta cuenta = cuentas.get(usuario);
        // Compara siempre un hash para que el tiempo no revele si el usuario existe
        String hash = cuenta != null ? cuenta.hash() : cuentas.get("usuario").hash();
        boolean coincide = encoder.matches(contrasena, hash);
        if (cuenta == null || !coincide) {
            return Optional.empty();
        }

        Instant ahora = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
            .issuer(JwtConfig.EMISOR)
            .audience(List.of(JwtConfig.AUDIENCIA))
            .subject(usuario)
            .issuedAt(ahora)
            .expiresAt(ahora.plus(duracion))
            .claim("rol", cuenta.rol())
            .build();
        JwsHeader header = JwsHeader.with(SignatureAlgorithm.RS256).build();
        String token = jwtEncoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();

        return Optional.of(Map.of(
            "token", token,
            "tipo", "Bearer",
            "expira_en", duracion.toSeconds(),
            "usuario", usuario,
            "rol", cuenta.rol()));
    }
}
