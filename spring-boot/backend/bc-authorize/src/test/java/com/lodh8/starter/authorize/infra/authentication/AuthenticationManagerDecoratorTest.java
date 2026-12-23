package com.lodh8.starter.authorize.infra.authentication;

import com.lodh8.starter.authorize.domain.OAuthUser;
import com.lodh8.starter.identity.domain.attributes.KeycloakAttributes;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.OidcUserInfo;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.server.resource.authentication.BearerTokenAuthenticationToken;

import java.time.Instant;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthenticationManagerDecoratorTest {

    private static final String RESOURCE_CLIENT = "starter";

    @Mock
    private KeycloakAttributes attributes;

    @Mock
    private JwtDecoder jwtDecoder;

    @InjectMocks
    private AuthenticationManagerDecorator authManager;

    private Jwt mockJwt;
    private OidcUser mockOidcUser;

    @BeforeEach
    void setUp() {
        Map<String, Object> claims = Map.of(
                "sub", "test-sub",
                "typ", "Bearer",
                "azp", "webapp",
                "iss", "http://localhost/realms/test-realm",
                "realm_access", Map.of("roles", List.of("grupos")),
                "resource_access", Map.of(
                        RESOURCE_CLIENT, Map.of("roles", List.of("usuarios")),
                        "outro-client", Map.of("roles", List.of("configuracao"))
                ),
                "application", Map.of("type", "CL", "relacionadoId", "tenant-x")
        );
        mockJwt = new Jwt("mock-token", Instant.now(), Instant.now().plusSeconds(60), Map.of("alg", "none"), claims);
        var mockIdToken = new OidcIdToken("mock-id-token", Instant.now(), Instant.now().plusSeconds(60), claims);
        mockOidcUser = new DefaultOidcUser(Collections.emptyList(), mockIdToken);
    }

    private static Set<String> authorities(Authentication authentication) {
        Set<String> result = new HashSet<>();
        for (GrantedAuthority authority : authentication.getAuthorities()) {
            result.add(authority.getAuthority());
        }
        return result;
    }

    @Test
    void authenticate_withBearerToken_usaSoClientRolesDoResourceClient() {
        when(jwtDecoder.decode(anyString())).thenReturn(mockJwt);
        when(attributes.getResourceClientId()).thenReturn(RESOURCE_CLIENT);

        Authentication result = authManager.authenticate(new BearerTokenAuthenticationToken("mock-token"));

        assertInstanceOf(BearerTokenAuthenticationTokenDecorator.class, result);
        OAuthUser user = ((BearerTokenAuthenticationTokenDecorator) result).getUser();
        assertEquals("test-sub", user.userId());
        assertEquals(Set.of("usuarios"), Set.copyOf(user.roles()));
        assertEquals(Set.of("usuarios"), authorities(result));
        assertFalse(user.interno());
    }

    @Test
    void authenticate_withOAuth2Token_shouldDecorateToken() {
        when(jwtDecoder.decode(anyString())).thenReturn(mockJwt);
        when(attributes.getResourceClientId()).thenReturn(RESOURCE_CLIENT);

        var oauthToken = new OAuth2AuthenticationToken(mockOidcUser, Collections.emptyList(), "test-reg-id");
        Authentication result = authManager.authenticate(oauthToken);

        assertInstanceOf(OAuth2AuthenticationTokenDecorator.class, result);
        OAuthUser user = ((OAuth2AuthenticationTokenDecorator) result).getUser();
        assertEquals("test-sub", user.userId());
        assertEquals(Set.of("usuarios"), Set.copyOf(user.roles()));
    }

    @Test
    void authenticate_withOtherTokenType_shouldReturnOriginal() {
        Authentication originalAuth = new TestingAuthenticationToken("user", "pass");
        assertSame(originalAuth, authManager.authenticate(originalAuth));
    }

    @Test
    void authenticate_withBearerAndJwtException_shouldReturnOriginal() {
        when(jwtDecoder.decode(anyString())).thenThrow(new JwtException("decoding error"));
        var bearerToken = new BearerTokenAuthenticationToken("invalid-token");
        assertSame(bearerToken, authManager.authenticate(bearerToken));
    }

    @Test
    void authenticate_withOAuth2AndJwtException_shouldReturnOriginal() {
        when(jwtDecoder.decode(anyString())).thenThrow(new JwtException("decoding error"));
        var oauthToken = new OAuth2AuthenticationToken(mockOidcUser, Collections.emptyList(), "test-reg-id");
        assertSame(oauthToken, authManager.authenticate(oauthToken));
    }

    @Test
    void roles_ignoraRealmRolesERolesDeOutrosClientsComMesmoNome() {
        var userInfo = new OidcUserInfo(Map.of(
                "realm_access", Map.of("roles", List.of("admin")),
                "resource_access", Map.of("outro-client", Map.of("roles", List.of("admin", "usuarios")))
        ));

        assertTrue(authManager.roles(userInfo, RESOURCE_CLIENT).isEmpty());
    }

    @Test
    void roles_leResourceAccessDoClientConfigurado() {
        var userInfo = new OidcUserInfo(Map.of(
                "resource_access", Map.of(
                        "custom-client", Map.of("roles", List.of("grupos", "notificacao")),
                        RESOURCE_CLIENT, Map.of("roles", List.of("usuarios"))
                )
        ));

        assertEquals(Set.of("grupos", "notificacao"), Set.copyOf(authManager.roles(userInfo, "custom-client")));
    }

    @Test
    void roles_claimAusenteOuMalformado_retornaVazio() {
        assertTrue(authManager.roles(new OidcUserInfo(Map.of("sub", "x")), RESOURCE_CLIENT).isEmpty());
        assertTrue(authManager.roles(new OidcUserInfo(Map.of("resource_access", "x")), RESOURCE_CLIENT).isEmpty());
        assertTrue(authManager.roles(
                new OidcUserInfo(Map.of("resource_access", Map.of(RESOURCE_CLIENT, Map.of("roles", "admin")))),
                RESOURCE_CLIENT
        ).isEmpty());
        assertTrue(authManager.roles(new OidcUserInfo(Map.of("sub", "x")), null).isEmpty());
    }

    @Test
    void oauthUser_naoLeTipoNemTenantDoToken() {
        when(jwtDecoder.decode("test-token")).thenReturn(mockJwt);
        when(attributes.getResourceClientId()).thenReturn(RESOURCE_CLIENT);

        OAuthUser result = authManager.oauthUser("test-token", null);

        assertEquals("test-sub", result.userId());
        assertEquals("Bearer", result.tokenType());
        assertEquals("test-token", result.accessToken());
        assertEquals("test-realm", result.realm());
        assertEquals("webapp", result.clientId());
        assertEquals(Set.of("usuarios"), Set.copyOf(result.roles()));
        assertFalse(result.interno());
    }

    @Test
    void authenticate_withLogoutUri_andBearerToken_shouldDecorateToken() {
        when(jwtDecoder.decode(anyString())).thenReturn(mockJwt);
        when(attributes.getResourceClientId()).thenReturn(RESOURCE_CLIENT);

        Authentication result = authManager.authenticate(new BearerTokenAuthenticationToken("mock-token"), "http://logout.com");

        assertInstanceOf(BearerTokenAuthenticationTokenDecorator.class, result);
        assertEquals(Set.of("usuarios"), authorities(result));
    }

    @Test
    void authenticate_withLogoutUri_andOAuth2Token_shouldDecorateToken() {
        when(jwtDecoder.decode(anyString())).thenReturn(mockJwt);
        when(attributes.getResourceClientId()).thenReturn(RESOURCE_CLIENT);

        var oauthToken = new OAuth2AuthenticationToken(mockOidcUser, Collections.emptyList(), "test-reg-id");
        Authentication result = authManager.authenticate(oauthToken, "http://logout.com");

        assertInstanceOf(OAuth2AuthenticationTokenDecorator.class, result);
        assertEquals("test-sub", ((OAuth2AuthenticationTokenDecorator) result).getUser().userId());
    }

    @Test
    void authenticate_withLogoutUri_andOtherTokenType_shouldReturnOriginal() {
        Authentication originalAuth = new TestingAuthenticationToken("user", "pass");
        assertSame(originalAuth, authManager.authenticate(originalAuth, "http://logout.com"));
    }

    @Test
    void authenticate_withLogoutUri_andBearerAndJwtException_shouldReturnOriginal() {
        when(jwtDecoder.decode(anyString())).thenThrow(new JwtException("decoding error"));
        var bearerToken = new BearerTokenAuthenticationToken("invalid-token");
        assertSame(bearerToken, authManager.authenticate(bearerToken, "http://logout.com"));
    }

    @Test
    void authenticate_withLogoutUri_andOAuth2AndJwtException_shouldReturnOriginal() {
        when(jwtDecoder.decode(anyString())).thenThrow(new JwtException("decoding error"));
        var oauthToken = new OAuth2AuthenticationToken(mockOidcUser, Collections.emptyList(), "test-reg-id");
        assertSame(oauthToken, authManager.authenticate(oauthToken, "http://logout.com"));
    }
}
