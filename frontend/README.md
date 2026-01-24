# Prueba Técnica — Fase 4 (Frontend / Dashboard)

## Objetivo
Implementar el **Dashboard web** para operación y validación end-to-end del sistema de tickets:

- Visualizar tickets almacenados en **Supabase** (lectura).
- Actualización en tiempo real (Realtime) ante **INSERT/UPDATE**.
- Disparar procesamiento vía **Webhook de n8n** para clasificar y marcar tickets como `processed=true`.

## Decisión de arquitectura (Contrato Final)
- El Dashboard **NO** clasifica tickets.
- El Dashboard **NO** escribe `category/sentiment/processed` directamente en Supabase.
- El Dashboard **dispara n8n** (Webhook) con `{ ticket_id, description }`.
- **n8n** orquesta el flujo: llama el **AI Service** (FastAPI) y realiza el **UPDATE** en Supabase.

---

## Entregables
- `frontend/` (Vite + React + TypeScript + Tailwind)
- UI de tickets con filtros y conteos
- Integración:
  - Supabase (lectura + Realtime)
  - n8n Webhook (procesamiento bajo demanda)

---

## Funcionalidades
- Listado de tickets (últimos 100 por `created_at desc`).
- Contadores: **Pendientes** vs **Procesados**.
- Filtros:
  - Búsqueda por texto (description)
  - Estado: `ALL | PENDING | PROCESSED`
  - Categoría: `ALL | TECHNICAL | BILLING | SALES | OTHER`
  - Sentiment: `ALL | POSITIVE | NEUTRAL | NEGATIVE`
- Realtime:
  - INSERT: entra un ticket nuevo sin recargar.
  - UPDATE: refleja cambios (processed/category/sentiment) sin recargar.
- Acción por ticket:
  - Botón **Procesar** (solo cuando `processed=false`).
  - Estado por ticket: “Procesando…” + manejo de error por ticket.
  - Fallback de lectura (refetch) tras disparar n8n para robustez de demo.

---

## Contrato del Webhook (n8n)

### Endpoint
- `POST ${VITE_N8N_WEBHOOK_URL}`

### Request
```json
{
  "ticket_id": "uuid-string",
  "description": "texto del ticket"
}
```

### Response
- Se acepta `application/json` o respuesta vacía.
- La actualización final visible en el Dashboard depende del **UPDATE** en Supabase ejecutado por n8n.

---

## Variables de entorno

### `.env.local` (local)
Crear en `frontend/.env.local`:

```env
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<publishable_key>

VITE_N8N_WEBHOOK_URL=https://<tu-n8n>/webhook/tickets/ingest
VITE_N8N_WEBHOOK_TOKEN=
```

**Reglas**
- El `.env.local` real no se versiona.
- El frontend utiliza **publishable/anon key** (clave pública de cliente). No usar `service_role` en frontend.

---

## Ejecución local

Desde `frontend/`:

Instalar dependencias:
```bash
npm install
```

Desarrollo:
```bash
npm run dev
```

Build:
```bash
npm run build
```

Preview local del build:
```bash
npm run preview
```

---

## Despliegue (Netlify)

### Configuración recomendada (monorepo)
- **Base directory:** `frontend/`
- **Build command:** `npm run build`
- **Publish directory:** `dist`

### Variables de entorno (Netlify)
Configurar en el sitio (Builds / Production):
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `VITE_N8N_WEBHOOK_URL`
- `VITE_N8N_WEBHOOK_TOKEN` (opcional)

**Nota operativa**
- Las variables `VITE_*` se inyectan en build. Cambios de env vars requieren **redeploy**.

---

## Estructura del proyecto (resumen)
```
src/
  lib/
    supabaseClient.ts
  features/
    tickets/
      TicketsPage.tsx
      useTickets.ts
      n8n.ts
      types.ts
      components/
        Badge.tsx
```

---

## Criterios de aceptación (Fase 4)
- El Dashboard lista tickets desde Supabase y muestra estado.
- Los filtros funcionan sin recarga.
- Realtime refleja INSERT/UPDATE.
- El botón **Procesar** dispara n8n con el contrato mínimo.
- Tras procesamiento, el ticket aparece como `processed=true` y se muestran `category` y `sentiment`.

---

## Errores esperados y troubleshooting

### `Invalid supabaseUrl: Must be a valid HTTP or HTTPS URL`
- `VITE_SUPABASE_URL` vacío o sin `https://`.

### El botón “Procesar” no produce cambios
- Verificar que `VITE_N8N_WEBHOOK_URL` esté definido.
- Verificar en Network que el `POST` al webhook se emite y recibe respuesta.
- Verificar que n8n ejecuta el UPDATE en Supabase.
- Si Realtime no refleja el UPDATE, el fallback (refetch) debe recuperar el estado actualizado.

### `Unexpected end of JSON input`
- Respuesta vacía del webhook.
- El helper `n8n.ts` tolera respuesta vacía y no falla por parseo.

---

## Seguridad
- No versionar `.env.local`.
- No exponer `service_role`.
- Un token en `VITE_N8N_WEBHOOK_TOKEN` **no es secreto** en frontend (se entrega al navegador). Para secretos reales, usar un proxy server-side.