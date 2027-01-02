package com.lumiwall.backend.util;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.Keys;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import jakarta.annotation.PostConstruct;
import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

/**
 * 生成、解析 JWT。token 里只放用户 id、用户名、角色，不放密码。
 */
@Slf4j
@Component
public class JwtUtil {

    private static final String DEFAULT_DEV_SECRET = "lumiwall-local-dev-secret-key-change-me-2026";

    @Value("${lumiwall.jwt.secret}")
    private String secret;

    @Value("${lumiwall.jwt.expire-seconds:604800}")
    private long expireSeconds;

    @PostConstruct
    public void checkSecret() {
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException("lumiwall.jwt.secret 长度必须至少 32 字节");
        }
        if (DEFAULT_DEV_SECRET.equals(secret)) {
            log.warn("当前使用默认开发 JWT 密钥，正式部署前请设置环境变量 LUMIWALL_JWT_SECRET");
        }
    }

    private SecretKey signingKey() {
        return Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
    }

    public String generate(Long userId, String username, String role) {
        Date now = new Date();
        Date expiration = new Date(now.getTime() + expireSeconds * 1000L);
        return Jwts.builder()
                .setSubject(String.valueOf(userId))
                .claim("username", username)
                .claim("role", role)
                .setIssuedAt(now)
                .setExpiration(expiration)
                .signWith(signingKey(), SignatureAlgorithm.HS256)
                .compact();
    }

    public Claims parse(String token) {
        return Jwts.parserBuilder()
                .setSigningKey(signingKey())
                .build()
                .parseClaimsJws(token)
                .getBody();
    }
}
