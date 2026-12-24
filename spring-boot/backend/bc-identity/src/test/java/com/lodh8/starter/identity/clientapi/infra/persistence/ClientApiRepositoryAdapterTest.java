package com.lodh8.starter.identity.clientapi.infra.persistence;

import com.lodh8.starter.identity.clientapi.domain.ClientApiAcesso;
import com.lodh8.starter.identity.clientapi.infra.mapper.ClientApiAcessoMapper;
import com.lodh8.starter.shared.exceptions.NotFoundException;
import com.lodh8.starter.shared.models.enums.TipoAcesso;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mapstruct.factory.Mappers;
import org.mockito.ArgumentCaptor;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ClientApiRepositoryAdapterTest {

    private ClientApiEntityRepository repository;

    private ClientApiRepositoryAdapter adapter;

    @BeforeEach
    void setUp() {
        repository = mock(ClientApiEntityRepository.class);
        adapter = new ClientApiRepositoryAdapter(repository, Mappers.getMapper(ClientApiAcessoMapper.class));
    }

    private static ClientApiEntity entity(String relacionadoId) {
        return ClientApiEntity.builder()
                .id(UUID.randomUUID())
                .idClient("client-uuid")
                .clientId("client-x")
                .idServiceAccount("sa-1")
                .tipo(TipoAcesso.CLIENTE_SISTEMA)
                .idRelacionado(relacionadoId)
                .build();
    }

    @Test
    void findByServiceAccountId_mapeiaEntidade() {
        var entity = entity("tenant-1");
        when(repository.findByIdServiceAccount("sa-1")).thenReturn(Optional.of(entity));

        var result = adapter.findByServiceAccountId("sa-1").orElseThrow();

        assertEquals(entity.getId(), result.id());
        assertEquals("client-uuid", result.idClient());
        assertEquals("client-x", result.clientId());
        assertEquals("sa-1", result.serviceAccountId());
        assertEquals(TipoAcesso.CLIENTE_SISTEMA, result.tipo());
        assertEquals("tenant-1", result.relacionadoId());
    }

    @Test
    void finds_comChaveVazia_naoConsultam() {
        assertTrue(adapter.findByServiceAccountId(" ").isEmpty());
        assertTrue(adapter.findByIdClient(null).isEmpty());
        verifyNoInteractions(repository);
    }

    @Test
    void findByIdClient_inexistente_retornaVazio() {
        when(repository.findByIdClient("client-uuid")).thenReturn(Optional.empty());

        assertTrue(adapter.findByIdClient("client-uuid").isEmpty());
    }

    @Test
    void register_salvaSemIdERetornaPersistido() {
        when(repository.save(any())).thenAnswer(inv -> {
            ClientApiEntity e = inv.getArgument(0);
            e.setId(UUID.randomUUID());
            return e;
        });

        var result = adapter.register(
                new ClientApiAcesso(null, "client-uuid", "client-x", "sa-1", TipoAcesso.CLIENTE_SISTEMA, null)
        );

        var captor = ArgumentCaptor.forClass(ClientApiEntity.class);
        verify(repository).save(captor.capture());
        assertEquals("sa-1", captor.getValue().getIdServiceAccount());
        assertEquals(TipoAcesso.CLIENTE_SISTEMA, captor.getValue().getTipo());
        assertNotNull(result.id());
    }

    @Test
    void updateRelacionadoId_normalizaBrancoParaNull() {
        var entity = entity("tenant-1");
        when(repository.findByIdClient("client-uuid")).thenReturn(Optional.of(entity));

        adapter.updateRelacionadoId("client-uuid", "  ");

        assertNull(entity.getIdRelacionado());
        verify(repository).save(entity);
    }

    @Test
    void updateRelacionadoId_inexistente_lancaNotFound() {
        when(repository.findByIdClient("client-uuid")).thenReturn(Optional.empty());

        assertThrows(NotFoundException.class, () -> adapter.updateRelacionadoId("client-uuid", "tenant-2"));
        verify(repository, never()).save(any());
    }

    @Test
    void deleteByIdClient_delegaAoRepositorio() {
        adapter.deleteByIdClient("client-uuid");

        verify(repository).deleteByIdClient("client-uuid");
    }
}
