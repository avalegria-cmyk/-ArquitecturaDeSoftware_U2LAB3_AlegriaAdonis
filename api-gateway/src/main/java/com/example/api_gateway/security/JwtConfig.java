package com.example.api_gateway.security;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.interfaces.RSAPrivateKey;
import java.security.interfaces.RSAPublicKey;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.converter.RsaKeyConverters;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.JwtClaimValidator;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.security.oauth2.jwt.NimbusReactiveJwtDecoder;
import org.springframework.security.oauth2.jwt.ReactiveJwtDecoder;

import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jose.jwk.source.ImmutableJWKSet;

@Configuration
public class JwtConfig {

    public static final String EMISOR = "api-gateway";
    public static final String AUDIENCIA = "microservicios";

    private final RSAPublicKey publicKey;
    private final RSAPrivateKey privateKey;

    public JwtConfig(@Value("${app.jwt.public-key-file}") Path publicFile,
            @Value("${app.jwt.private-key-file}") Path privateFile) throws IOException {
        try (InputStream publica = Files.newInputStream(publicFile);
                InputStream privada = Files.newInputStream(privateFile)) {
            this.publicKey = RsaKeyConverters.x509().convert(publica);
            this.privateKey = RsaKeyConverters.pkcs8().convert(privada);
        }
    }

    // Solo el gateway tiene la clave privada, por eso solo él crea tokens
    @Bean
    JwtEncoder jwtEncoder() {
        RSAKey clave = new RSAKey.Builder(publicKey).privateKey(privateKey).build();
        return new NimbusJwtEncoder(new ImmutableJWKSet<>(new JWKSet(clave)));
    }

    // Verifica firma, fecha de expiración, emisor y audiencia
    @Bean
    ReactiveJwtDecoder jwtDecoder() {
        NimbusReactiveJwtDecoder decoder = NimbusReactiveJwtDecoder.withPublicKey(publicKey)
            .signatureAlgorithm(SignatureAlgorithm.RS256)
            .build();
        decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(
            JwtValidators.createDefaultWithIssuer(EMISOR),
            new JwtClaimValidator<List<String>>("aud", aud -> aud != null && aud.contains(AUDIENCIA)),
            new JwtClaimValidator<Object>("exp", exp -> exp != null)));
        return decoder;
    }
}
