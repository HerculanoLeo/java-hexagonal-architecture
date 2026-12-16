# Grafana — starter

Dashboards em formato **clássico** (`schemaVersion` 39) para Grafana OSS. Datasources: UIDs `prometheus`, `loki`, `tempo`.

**Ficheiros:** `dashboards/otel-app-dashboard.json`, `dashboards/otel-infra-dashboard.json`.

## Importar

1. Grafana → **Dashboards → New → Import** → upload do JSON (ou colar).
2. Datasources já referenciam os UIDs acima — cria-os no Grafana se ainda não existirem.
3. Variáveis: `namespace=starter`, escolhe `application` / `environment` (vêm de `container_uptime_seconds`).

## Sinais

| Necessidade | Fonte | Dashboard |
|---|---|---|
| Online / uptime | Docker `container_uptime_seconds` | Infra |
| CPU / mem container | Docker stats | Infra |
| HTTP / JVM / Hikari | Micrometer OTLP | App + Infra |
| Logs (+ filtro UID) | Loki via OTel | App |
| Traces | Tempo | App |

## Collector

`dependencias/opentelemetry/config-otlp.yaml` — export via `OTLP_EXPORT_ENDPOINT` + `OTEL_INSTANCE_ID` / `OTEL_API_KEY`.
