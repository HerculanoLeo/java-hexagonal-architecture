package com.lodh8.starter.authorize.infra.authentication;

import com.lodh8.starter.authorize.domain.OAuthUser;
import com.lodh8.starter.identity.domain.attributes.KeycloakAttributes;
import lombok.RequiredArgsConstructor;
import lombok.SneakyThrows;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.oidc.OidcUserInfo;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.server.resource.authentication.BearerTokenAuthenticationToken;
import org.springframework.stereotype.Component;

import java.util.Collection;
import java.util.Collections;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

@Slf4j
@Component("authenticationManagerDecorator")
@RequiredArgsConstructor
public class AuthenticationManagerDecorator implements AuthenticationManager {

    protected static final String RESOURCE_ACCESS_CLAIM = "resource_access";

    protected static final String ROLES_CLAIM = "roles";

    private final KeycloakAttributes attributes;

    private final JwtDecoder jwtDecoder;

    @Override
    public Authentication authenticate(Authentication authentication) throws AuthenticationException {
        if (authentication instanceof BearerTokenAuthenticationToken bearer) {
            try {
                return authenticate(bearer, bearer.getToken(), null);
            } catch (JwtException ex) {
                log.debug(ex.getMessage(), ex);
            }
        }

        if (authentication instanceof OAuth2AuthenticationToken oauth && oauth.getPrincipal() instanceof OidcUser user) {
            try {
                return authenticate(oauth, user.getIdToken().getTokenValue(), null);
            } catch (JwtException ex) {
                log.debug(ex.getMessage(), ex);
            }
        }

        return authentication;
    }

    public Authentication authenticate(Authentication authentication, String logoutRedirectUri) throws AuthenticationException {
        if (authentication instanceof BearerTokenAuthenticationToken bearer) {
            try {
                return authenticate(bearer, bearer.getToken(), logoutRedirectUri);
            } catch (JwtException ex) {
                log.debug(ex.getMessage(), ex);
            }
        }

        if (authentication instanceof OAuth2AuthenticationToken oauth && oauth.getPrincipal() instanceof OidcUser user) {
            try {
                return authenticate(oauth, user.getIdToken().getTokenValue(), logoutRedirectUri);
            } catch (JwtException ex) {
                log.debug(ex.getMessage(), ex);
            }
        }

        return authentication;
    }

    private BearerTokenAuthenticationToken authenticate(
            BearerTokenAuthenticationToken authentication, String token, String logoutRedirectUri
    ) throws JwtException {
        var user = oauthUser(token, logoutRedirectUri);

        return new BearerTokenAuthenticationTokenDecorator(
                authentication,
                user,
                user.roles().stream().map(SimpleGrantedAuthority::new).toList()
        );
    }

    private OAuth2AuthenticationToken authenticate(
            OAuth2AuthenticationToken authentication, String token, String logoutRedirectUri
    ) throws JwtException {
        var user = oauthUser(token, logoutRedirectUri);
        return new OAuth2AuthenticationTokenDecorator(
                authentication,
                user,
                user.roles().stream().map(SimpleGrantedAuthority::new).toList()
        );
    }

    protected String tokenType(Jwt jwt) {
        return (String) jwt.getClaims().get("typ");
    }

    protected String clientId(Jwt jwt) {
        return (String) jwt.getClaims().get("azp");
    }

    @SneakyThrows
    protected OidcUserInfo getUserInfo(Jwt jwt) {
        return new OidcUserInfo(jwt.getClaims());
    }

    protected String realm(Jwt jwt) {
        String issuer = (String) jwt.getClaims().get("iss");
        String[] split = issuer.split("/");
        return split[split.length - 1];
    }

    /**
     * Permissões = somente {@code resource_access.<resource-client-id>.roles}. Roles de outros clients
     * (mesmo com nome igual) e realm roles são ignoradas.
     */
    protected Collection<String> roles(OidcUserInfo userInfo, String resourceClientId) {
        if (resourceClientId == null
                || !(userInfo.getClaims().get(RESOURCE_ACCESS_CLAIM) instanceof Map<?, ?> resourceAccess)
                || !(resourceAccess.get(resourceClientId) instanceof Map<?, ?> client)
                || !(client.get(ROLES_CLAIM) instanceof Collection<?> roles)) {
            return Collections.emptySet();
        }
        Set<String> result = new HashSet<>();
        for (Object role : roles) {
            if (role != null) {
                result.add(role.toString());
            }
        }
        return result;
    }

    protected OAuthUser oauthUser(String token, String logoutRedirectUri) {
        var jwt = jwtDecoder.decode(token);

        var userInfo = this.getUserInfo(jwt);
        var roles = roles(userInfo, attributes.getResourceClientId());

        return new OAuthUser(
                userInfo.getSubject(),
                tokenType(jwt),
                token,
                realm(jwt),
                clientId(jwt),
                roles,
                false
        );
    }

}

