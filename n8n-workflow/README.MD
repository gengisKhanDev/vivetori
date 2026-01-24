# Prueba Técnica — Fase 3 (Workflow n8n)

## Objetivo
Implementar el workflow en **n8n (Cloud)** que:

1) Recibe un ticket por **Webhook**
2) Llama al microservicio **AI Service (FastAPI)** para obtener **`category`** y **`sentiment`**
3) Valida el resultado con **guardrails (regex/enums)**
4) Actualiza el registro en **Supabase** (`processed=true`, `category`, `sentiment`)
5) Si el `sentiment` es **NEGATIVE**, genera un “log/email” **simulado** (`notified=true`, `notification_*`)
6) Responde al cliente con un **summary JSON**

---

## Entregables
- **`n8n-workflow.json`** (export del workflow)
- **`README.md`** (este documento)

---

## Endpoints del workflow

### Webhook (nodo 01)
- Método: `POST`
- Path: `/tickets/ingest`

URLs (n8n Cloud):
- **Test URL:** `https://grankhandev.app.n8n.cloud/webhook-test/tickets/ingest`
- **Production URL:** `https://grankhandev.app.n8n.cloud/webhook/tickets/ingest`

---

## Contrato del Webhook

### Request (mínimo)
```json
{
  "ticket_id": "uuid-string",
  "description": "texto del ticket"
}
```

### Response (summary)
Incluye siempre:
- `ticket_id` (string)
- `processed` (boolean)
- `category` (string)
- `sentiment` (string)
- `notified` (boolean)
- `notification_type` (string | null)
- `notification_message` (string | null)
- `error_code` (string | null)
- `error_message` (string | null)

Ejemplo (caso NEGATIVE):
```json
{
  "ticket_id": "925ff198-2619-46f1-aef2-5b9464c27cb6",
  "processed": true,
  "category": "TECHNICAL",
  "sentiment": "NEGATIVE",
  "notified": true,
  "notification_type": "SIMULATED_EMAIL",
  "notification_message": "Ticket NEGATIVE -> alert simulated",
  "error_code": null,
  "error_message": null
}
```

Ejemplo (guardrails fail):
```json
{
  "ticket_id": "925ff198-2619-46f1-aef2-5b9464c27cb6",
  "processed": false,
  "category": "OTRA_COSA",
  "sentiment": "MAL",
  "notified": false,
  "notification_type": null,
  "notification_message": null,
  "error_code": "INVALID_ENUMS",
  "error_message": "AI returned category/sentiment outside allowed enums"
}
```

---

## Flujo del workflow (nodos)

### 01 — Webhook: Ingest Ticket
Entrada del flujo. Configurado en modo **response node** (la respuesta la emite el nodo 08).

### 02 — Edit Fields: Normalize Input
Normaliza el payload para que el resto del workflow trabaje con campos simples:
- `ticket_id = $json.body.ticket_id`
- `description = $json.body.description`
- `source = $json.body.source || "webhook"`
- `requested_at = $json.body.requested_at`

### 03 — HTTP Request: Classify Ticket (API)
Llama al AI Service:
- Method: `POST`
- URL: `https://python-api-fuw3.onrender.com/process-ticket`
- Body (JSON):
  - `ticket_id = {{$json.ticket_id}}`
  - `description = {{$json.description}}`

### 04 — IF: Guardrails (Enums OK?)
Valida que la IA retorne valores válidos (regex):
- `category` debe cumplir: `^(TECHNICAL|BILLING|SALES|OTHER)$`
- `sentiment` debe cumplir: `^(POSITIVE|NEUTRAL|NEGATIVE)$`

- **true →** continua a Supabase Update (nodo 05)
- **false →** crea un error “contract” (nodo 04b) y responde (nodo 08)

### 04b — Edit Fields: Guardrails Fail
Construye un output consistente cuando falla el contrato:
- `processed = false`
- `notified = false`
- `error_code = "INVALID_ENUMS"`
- `error_message = "AI returned category/sentiment outside allowed enums"`
- preserva `category` / `sentiment` recibidos del AI Service (para diagnóstico)

### 05 — Supabase: Update Ticket
Actualiza el registro del ticket:
- Operation: `update`
- Table: `tickets`
- Match: `id eq (ticket_id)`
- Fields:
  - `processed = true`
  - `category = {{$json.category}}`
  - `sentiment = {{$json.sentiment}}`

### 06 — IF: sentiment == NEGATIVE
Condición:
- `sentiment == "NEGATIVE"`

- **true →** genera “log/email” (nodo 07) y responde (nodo 08)
- **false →** responde directo (nodo 08)

### 07 — Edit Fields: Log/Email (Simulado)
Agrega campos de notificación cuando el ticket es NEGATIVE:
- `notified = true`
- `notification_type = "SIMULATED_EMAIL"`
- `notification_message = "Ticket NEGATIVE -> alert simulated"`

### 08 — Respond to Webhook: Summary
Responde el JSON final al cliente. Incluye `error_code/error_message` para soportar el caso de guardrails fail.

---

## Configuración requerida en n8n

### Credenciales
- **Supabase**: credencial configurada en n8n (con permisos para `update` en `tickets`).

### Importar / Exportar workflow
- Import: n8n → **Import workflow** → seleccionar `n8n-workflow.json`
- Export: n8n → **Download / Export workflow** → versionar como `n8n-workflow.json`

---

## Pruebas manuales (curl)

### 1) Técnico (NEGATIVE)
```bash
curl --max-time 90 -i -sS -X POST "https://grankhandev.app.n8n.cloud/webhook/tickets/ingest" \
  -H "Content-Type: application/json" \
  -d '{"ticket_id":"925ff198-2619-46f1-aef2-5b9464c27cb6","description":"No puedo iniciar sesión, me sale error al entrar."}'
```

### 2) Facturación (ejemplo)
```bash
curl --max-time 90 -i -sS -X POST "https://grankhandev.app.n8n.cloud/webhook/tickets/ingest" \
  -H "Content-Type: application/json" \
  -d '{"ticket_id":"773ce615-16bb-459b-af1f-f2df421ab749","description":"Necesito la factura con NIT para contabilidad, ¿cómo la descargo?"}'
```

### 3) Cancelación / inconformidad (ejemplo)
```bash
curl --max-time 90 -i -sS -X POST "https://grankhandev.app.n8n.cloud/webhook/tickets/ingest" \
  -H "Content-Type: application/json" \
  -d '{"ticket_id":"ba5f07b4-3812-40a6-912f-141d6e545bc6","description":"Quiero cancelar mi suscripción, estoy inconforme con el servicio."}'
```

---

## Observabilidad
- Revisa **Executions** (n8n Cloud) para ver:
  - request/response del webhook
  - request al AI Service
  - resultado del IF de guardrails
  - resultado del update en Supabase

---