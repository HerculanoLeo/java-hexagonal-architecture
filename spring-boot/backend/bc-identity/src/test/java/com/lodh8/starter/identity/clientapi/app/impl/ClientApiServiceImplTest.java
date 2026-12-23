package com.lodh8.starter.identity.clientapi.app.impl;

import com.lodh8.starter.identity.clientapi.app.port.ClientApiProviderPort;
import com.lodh8.starter.identity.clientapi.app.port.ClientApiRepositoryPort;
import com.lodh8.starter.identity.clientapi.domain.ClientApi;
import com.lodh8.starter.identity.clientapi.domain.ClientApiAcesso;
import com.lodh8.starter.identity.clientapi.domain.ClientApiRegister;
import com.lodh8.starter.identity.clientapi.domain.ClientApiUpdate;
import com.lodh8.starter.identity.clientapi.domain.events.ClientApiAcessoAlteradoEvent;
import com.lodh8.starter.identity.clientapi.domain.events.ClientApiAtivadoEvent;
import com.lodh8.starter.identity.clientapi.domain.events.ClientApiCriadoEvent;
import com.lodh8.starter.identity.clientapi.domain.events.ClientApiInativadoEvent;
import com.lodh8.starter.identity.clientapi.domain.events.ClientApiSecretRecriadaEvent;
import com.lodh8.starter.shared.events.app.EventPublisherPort;
import com.lodh8.starter.shared.exceptions.ConflictException;
import com.lodh8.starter.shared.exceptions.NotFoundException;
import com.lodh8.starter.shared.models.enums.TipoAcesso;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.mockito.InOrder;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.*;

class ClientApiServiceImplTest {

    private static final String ID = "client-uuid";
    private static final String SA = "sa-user-id";

    private ClientApiProviderPort clientApiProvider;
    private ClientApiRepositoryPort clientApiRepository;
    private EventPublisherPort events;
    private ClientApiServiceImpl service;

    @BeforeEach
    void setUp() {
        clientApiProvider = mock(ClientApiProviderPort.class);
        clientApiRepository = mock(ClientApiRepositoryPort.class);
        events = mock(EventPublisherPort.class);
        service = new ClientApiServiceImpl(clientApiProvider, clientApiRepository, events);
    }

    private static ClientApi keycloakClient() {
        return new ClientApi(ID, "client-x", "Client X", SA, null, null, true);
    }

    private static ClientApiAcesso acesso(String relacionadoId) {
        return new ClientApiAcesso(UUID.randomUUID(), ID, "client-x", SA, TipoAcesso.CLIENTE_SISTEMA, relacionadoId);
    }

    @Test
    void findById_mesclaDadosDoKeycloakComTabela() {
        when(clientApiProvider.findById(ID)).thenReturn(Optional.of(keycloakClient()));
        when(clientApiRepository.findByIdClient(ID)).thenReturn(Optional.of(acesso("tenant-1")));

        var result = service.findById(ID).orElseThrow();

        assertEquals(TipoAcesso.CLIENTE_SISTEMA, result.tipo());
        assertEquals("tenant-1", result.relacionadoId());
        assertEquals(SA, result.serviceAccountId());
    }

    @Test
    void findById_semRegistroNaTabela_retornaSemTipo() {
        when(clientApiProvider.findById(ID)).thenReturn(Optional.of(keycloakClient()));
        when(clientApiRepository.findByIdClient(ID)).thenReturn(Optional.empty());

        var result = service.findById(ID).orElseThrow();

        assertNull(result.tipo());
        assertNull(result.relacionadoId());
    }

    @Test
    void findById_inexistenteNoKeycloak_retornaVazio() {
        when(clientApiProvider.findById(ID)).thenReturn(Optional.empty());

        assertTrue(service.findById(ID).isEmpty());
        verifyNoInteractions(clientApiRepository);
    }

    @Test
    void findAcessoByServiceAccountId_delegaAoRepositorio() {
        var acesso = acesso(null);
        when(clientApiRepository.findByServiceAccountId(SA)).thenReturn(Optional.of(acesso));

        assertSame(acesso, service.findAcessoByServiceAccountId(SA).orElseThrow());
    }

    @Test
    void register_whenClientIdExists_shouldThrowConflictException() {
        var register = new ClientApiRegister("existing-id", "Nome", TipoAcesso.CLIENTE_SISTEMA, true);
        when(clientApiProvider.existsByClientId("existing-id")).thenReturn(true);

        assertThrows(ConflictException.class, () -> service.register(register));

        verify(clientApiProvider, never()).register(any());
        verifyNoInteractions(clientApiRepository, events);
    }

    @Test
    void register_criaNoKeycloakPersisteTipoEPublica() {
        var register = new ClientApiRegister("client-x", "Client X", TipoAcesso.CLIENTE_SISTEMA, true);
        when(clientApiProvider.existsByClientId("client-x")).thenReturn(false);
        when(clientApiProvider.register(register)).thenReturn(keycloakClient());
        when(clientApiRepository.register(any())).thenAnswer(inv -> inv.getArgument(0));

        var result = service.register(register);

        var acessoCaptor = ArgumentCaptor.forClass(ClientApiAcesso.class);
        verify(clientApiRepository).register(acessoCaptor.capture());
        assertEquals(ID, acessoCaptor.getValue().idClient());
        assertEquals(SA, acessoCaptor.getValue().serviceAccountId());
        assertEquals(TipoAcesso.CLIENTE_SISTEMA, acessoCaptor.getValue().tipo());
        assertNull(acessoCaptor.getValue().relacionadoId());

        assertEquals(TipoAcesso.CLIENTE_SISTEMA, result.tipo());
        var eventCaptor = ArgumentCaptor.forClass(ClientApiCriadoEvent.class);
        verify(events).publishEvent(eventCaptor.capture());
        assertEquals(result, eventCaptor.getValue().clientApi());
    }

    @Test
    void register_falhaAoPersistir_compensaRemovendoDoKeycloak() {
        var register = new ClientApiRegister("client-x", "Client X", TipoAcesso.CLIENTE_SISTEMA, true);
        when(clientApiProvider.existsByClientId("client-x")).thenReturn(false);
        when(clientApiProvider.register(register)).thenReturn(keycloakClient());
        when(clientApiRepository.register(any())).thenThrow(new IllegalStateException("db"));

        assertThrows(IllegalStateException.class, () -> service.register(register));

        verify(clientApiProvider).delete(ID);
        verifyNoInteractions(events);
    }

    @Test
    void update_shouldCallProviderUpdate() {
        ClientApiUpdate update = mock(ClientApiUpdate.class);

        service.update(ID, update);

        verify(clientApiProvider).update(ID, update);
    }

    @Test
    void updateRelacionadoId_gravaSoNaTabelaEPublicaAcessoAlterado() {
        when(clientApiRepository.findByIdClient(ID)).thenReturn(Optional.of(acesso(null)));

        service.updateRelacionadoId(ID, "tenant-2");

        verify(clientApiRepository).updateRelacionadoId(ID, "tenant-2");
        verify(events).publishEvent(new ClientApiAcessoAlteradoEvent(ID, SA));
        verify(clientApiProvider, never()).update(any(), any());
    }

    @Test
    void updateRelacionadoId_semRegistro_lancaNotFound() {
        when(clientApiRepository.findByIdClient(ID)).thenReturn(Optional.empty());

        assertThrows(NotFoundException.class, () -> service.updateRelacionadoId(ID, "tenant-2"));

        verify(clientApiRepository, never()).updateRelacionadoId(any(), any());
        verifyNoInteractions(events);
    }

    @Test
    void ativar_shouldCallProviderAndPublishEvent() {
        service.ativar(ID);

        verify(clientApiProvider).ativar(ID);
        var eventCaptor = ArgumentCaptor.forClass(ClientApiAtivadoEvent.class);
        verify(events).publishEvent(eventCaptor.capture());
        assertEquals(ID, eventCaptor.getValue().id());
    }

    @Test
    void inativar_publicaInativadoEAcessoAlterado() {
        when(clientApiRepository.findByIdClient(ID)).thenReturn(Optional.of(acesso(null)));

        service.inativar(ID);

        verify(clientApiProvider).inativar(ID);
        verify(events).publishEvent(new ClientApiInativadoEvent(ID));
        verify(events).publishEvent(new ClientApiAcessoAlteradoEvent(ID, SA));
    }

    @Test
    void delete_removeTabelaEKeycloakEPublicaAcessoAlterado() {
        when(clientApiRepository.findByIdClient(ID)).thenReturn(Optional.of(acesso(null)));

        service.delete(ID);

        InOrder order = inOrder(clientApiRepository, clientApiProvider);
        order.verify(clientApiRepository).deleteByIdClient(ID);
        order.verify(clientApiProvider).delete(ID);
        verify(events).publishEvent(new ClientApiAcessoAlteradoEvent(ID, SA));
    }

    @Test
    void delete_semRegistroNaTabela_naoPublica() {
        when(clientApiRepository.findByIdClient(ID)).thenReturn(Optional.empty());

        service.delete(ID);

        verify(clientApiProvider).delete(ID);
        verifyNoInteractions(events);
    }

    @Test
    void regenerateSecret_shouldCallProviderAndPublishEvent() {
        service.regenerateSecret(ID);

        verify(clientApiProvider).regenerateSecret(ID);
        var eventCaptor = ArgumentCaptor.forClass(ClientApiSecretRecriadaEvent.class);
        verify(events).publishEvent(eventCaptor.capture());
        assertEquals(ID, eventCaptor.getValue().id());
    }
}
