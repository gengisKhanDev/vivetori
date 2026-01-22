# Prueba Técnica — Fase 1 (Supabase)

## Objetivo
Configurar en Supabase (Cloud) la base de datos mínima para `tickets` y asegurar lectura pública controlada con RLS.

## Entregable
- `supabase/setup.sql`

## Qué incluye `setup.sql`
- Crea la tabla `public.tickets` con:
  - `id` (UUID PK, default auto-generado)
  - `created_at` (timestamp con default `now()`)
  - `description` (text, requerido)
  - `category` (text, nullable)
  - `sentiment` (text, nullable)
  - `processed` (boolean, default `false`)
- Activa **Row Level Security (RLS)** en `tickets`
- Crea policy para permitir **SELECT** a `anon` y `authenticated`
- No permite INSERT/UPDATE/DELETE desde clientes públicos (no hay policies para eso)

## Cómo aplicar (Supabase Cloud)
1. Crear un proyecto en Supabase.
2. Ir a **SQL Editor** → ejecutar el contenido de `supabase/setup.sql`.
3. Verificar la tabla en **Table Editor**.

## Validación (REST API con Publishable Key)
> Nota: en Supabase `sb_publishable_...`.

### Lectura (debe funcionar)
```bash
PROJECT_URL="https://<proyecto>.supabase.co"
PUBLISHABLE_KEY="sb_publishable_XXXXXXXX"

curl -sS "$PROJECT_URL/rest/v1/tickets?select=*" \
  -H "apikey: $PUBLISHABLE_KEY" \
  -H "Authorization: Bearer $PUBLISHABLE_KEY"
```

### Escritura (debe fallar por RLS)
```bash
curl -sS -X POST "$PROJECT_URL/rest/v1/tickets" \
  -H "apikey: $PUBLISHABLE_KEY" \
  -H "Authorization: Bearer $PUBLISHABLE_KEY" \
  -H "Content-Type: application/json" \
  -d '{"description":"Prueba insert desde publishable"}'
```

**Esperado:** error tipo `new row violates row-level security policy`.