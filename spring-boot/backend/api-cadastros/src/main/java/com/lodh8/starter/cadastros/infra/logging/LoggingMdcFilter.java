package com.lodh8.starter.cadastros.infra.logging;

import com.lodh8.starter.shared.utils.LogMdc;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Optional;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Associa cada request a um {@code uid} de log (reaproveita {@code X-Request-Id} válido ou gera UUID)
 * e, se autenticado, ao {@code usuario} (preferred_username/azp/sub).
 * Registrado apenas na SecurityFilterChain (após BearerToken), sem {@code @Component}.
 */
public class LoggingMdcFilter extends OncePerRequestFilter {

    public static final String REQUEST_ID_HEADER = "X-Request-Id";
    private static final Pattern REQUEST_ID_PATTERN = Pattern.compile("^[\\w.:-]{1,128}$");

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String uid = resolveUid(request);
        LogMdc.putUid(uid);
        response.setHeader(REQUEST_ID_HEADER, uid);
        resolveUsuario().ifPresent(LogMdc::putUsuario);
        try {
            filterChain.doFilter(request, response);
        } finally {
            LogMdc.clear();
        }
    }

    private String resolveUid(HttpServletRequest request) {
        String header = request.getHeader(REQUEST_ID_HEADER);
        if (header != null) {
            String trimmed = header.trim();
            if (REQUEST_ID_PATTERN.matcher(trimmed).matches()) {
                return trimmed;
            }
        }
        return UUID.randomUUID().toString();
    }

    private Optional<String> resolveUsuario() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (!(authentication instanceof JwtAuthenticationToken jwtAuth)) {
            return Optional.empty();
        }
        Jwt jwt = jwtAuth.getToken();
        String preferred = jwt.getClaimAsString("preferred_username");
        if (preferred != null && !preferred.isBlank()) {
            return Optional.of(preferred);
        }
        String azp = jwt.getClaimAsString("azp");
        if (azp != null && !azp.isBlank()) {
            return Optional.of(azp);
        }
        if (jwt.getSubject() != null && !jwt.getSubject().isBlank()) {
            return Optional.of(jwt.getSubject());
        }
        return Optional.empty();
    }
}
