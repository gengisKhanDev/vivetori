# Prueba Técnica — Sistema de Tickets con IA (Supabase + n8n + FastAPI + Dashboard)

## Resumen
Implementación end-to-end de un sistema de tickets con clasificación automática:

- **Supabase (Postgres + Realtime + RLS)**: almacenamiento de tickets y eventos en tiempo real.
- **AI Service (FastAPI + Groq)**: clasifica tickets bajo **contrato estricto** (solo `category` y `sentiment`).
- **n8n (Workflow)**: orquestación: recibe el ticket, llama al AI Service, actualiza Supabase y simula notificación.
- **Dashboard (Vite + React)**: visualización en tiempo real y disparo del procesamiento vía Webhook de n8n.

Cada subcarpeta contiene su propio `README.md` con detalles de ejecución y configuración.

---

## URLs de despliegue
- **Frontend (Dashboard):** https://vivetori-frontend.netlify.app/
- **Backend (AI Service / FastAPI):** https://python-api-fuw3.onrender.com/

---

## Arquitectura y flujo
1) Se crea un ticket en Supabase con `processed=false` (y `category/sentiment` pueden ser `null`).
2) El Dashboard lista tickets y escucha **Realtime** (INSERT/UPDATE).
3) El Dashboard dispara el Webhook de n8n con `{ ticket_id, description }`.
4) n8n llama al AI Service (`POST /process-ticket`), recibe `category/sentiment` bajo contrato estricto.
5) n8n actualiza el registro en Supabase (`processed=true`, `category`, `sentiment`) y emite notificación simulada.
6) El Dashboard refleja el cambio por **Realtime** (y aplica refetch como fallback de demo).

---

## Estructura del repositorio
```
/
  supabase/       # SQL/DDL, políticas y configuración de base de datos (Fase 1)
  python-api/     # AI Service FastAPI + Groq + tests + Docker (Fase 2)
  n8n/            # Workflow de orquestación (Fase 3)
  frontend/       # Dashboard Vite + React + Supabase Realtime + Webhook n8n (Fase 4)
```

---

## Fases (entregables)
### Fase 1 — Supabase
- Modelo `tickets` + constraints/enums + RLS.
- Realtime habilitado para cambios relevantes.
- `README.md` dentro de `supabase/`.

### Fase 2 — AI Service (FastAPI + Groq)
- Endpoint `POST /process-ticket` que devuelve **solo** `{ ticket_id, category, sentiment }` (y opcionales).
- Enums inmutables y validación de contrato.
- `README.md` dentro de `python-api/`.

### Fase 3 — n8n Workflow
- Webhook de entrada `{ ticket_id, description }`.
- Llamada al AI Service.
- Update en Supabase (`processed/category/sentiment`) y notificación simulada.
- `README.md` dentro de `n8n/`.

### Fase 4 — Frontend (Dashboard)
- Listado de tickets + filtros + contadores.
- Realtime (INSERT/UPDATE).
- Botón “Procesar” que dispara el Webhook de n8n.
- `README.md` dentro de `frontend/`.

---

## Prompt de clasificación (AI Service)

### SYSTEM_PROMPT
```text
Eres un clasificador de tickets.
Tu tarea es devolver SOLO un objeto JSON válido (sin markdown, sin backticks, sin texto adicional).

FORMATO (muy importante):
- Responde con JSON estricto: comillas dobles, sin trailing commas, sin comentarios.
- NO incluyas bloques ``` ni etiquetas de código.

ENUMS (obligatorio):
- category debe ser EXACTAMENTE uno de: TECHNICAL, BILLING, SALES, OTHER
- sentiment debe ser EXACTAMENTE uno de: POSITIVE, NEUTRAL, NEGATIVE

REGLAS DE FALLBACK (anti-alucinación):
- Si la categoría no es clara → category = OTHER
- Si el sentimiento no es claro → sentiment = NEUTRAL

CAMPOS:
- confidence: SI lo incluyes, debe ser número entre 0 y 1. Si no puedes estimarlo, OMÍTelo (no null).
- notes: opcional, máx 200 caracteres, resumen breve. No datos sensibles.
  * Prohibido: emails, teléfonos, direcciones, documentos, cuentas, tarjetas.
  * No copies texto literal si puede contener datos sensibles; resume sin PII.

OBJETIVO:
- Mantener SIEMPRE el contrato (enums correctos) por encima de cualquier otra cosa.
```

### USER_PROMPT_TEMPLATE
```text
Clasifica este ticket.

ticket_id: {ticket_id}
language: {language}
context: {context}

description:
{description}

Devuelve SOLO JSON con estas claves:
- ticket_id (string UUID)
- category (TECHNICAL|BILLING|SALES|OTHER)
- sentiment (POSITIVE|NEUTRAL|NEGATIVE)
- confidence (opcional, 0..1; si no puedes estimar, omitir)
- notes (opcional, <=200 chars, sin PII)

Ejemplo de formato (solo como guía de estructura):
{"ticket_id":"...","category":"OTHER","sentiment":"NEUTRAL","confidence":0.55,"notes":"Resumen breve sin datos sensibles"}
```

---

## Contratos principales

### 1) AI Service
- `POST /process-ticket`
- Request mínimo:
```json
{ "ticket_id": "uuid-string", "description": "texto del ticket" }
```
- Response mínimo:
```json
{ "ticket_id": "uuid-string", "category": "TECHNICAL|BILLING|SALES|OTHER", "sentiment": "POSITIVE|NEUTRAL|NEGATIVE" }
```

### 2) Webhook n8n
- `POST /webhook/tickets/ingest`
- Request:
```json
{ "ticket_id": "uuid-string", "description": "texto del ticket" }
```

---

## Ejecución local (guía rápida)
1) Revisar `README.md` de cada subcarpeta:
- `supabase/README.md`
- `python-api/README.md`
- `n8n/README.md`
- `frontend/README.md`

2) Frontend:
- Variables `VITE_*` se exponen al cliente en Vite; solo las prefijadas con `VITE_` quedan disponibles en `import.meta.env`. citeturn0search4
- Supabase `createClient` usa `publishable-or-anon-key` para operaciones cliente. citeturn0search6turn0search17

3) Netlify (monorepo):
- Configurar **Base directory** y **Publish directory** (ej. `base=frontend`, `publish=dist`). citeturn0search1turn0search16

---

## Seguridad
- No versionar `.env` / `.env.local`.
- No exponer `service_role` en frontend.
- Un token configurado en variables `VITE_*` no es secreto (se entrega al navegador). Para secretos reales, usar un proxy server-side.

---

## Evidencias de compatibilidad (notas)
- Vite: solo variables con prefijo `VITE_` se exponen al código del cliente. citeturn0search4
- Supabase JS: `createClient(url, "publishable-or-anon-key")`. citeturn0search6
- Netlify Vite: build `npm run build` y publish `dist`. citeturn0search16
- n8n: control de respuesta del Webhook con `Respond to Webhook` o “When Last Node Finishes”. citeturn0search3
