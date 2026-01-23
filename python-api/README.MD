# Prueba Técnica — Fase 2 (AI Service / FastAPI + Groq)

## Objetivo
Implementar el microservicio **AI Service** que recibe un ticket y devuelve **solo la clasificación** (**category** y **sentiment**) cumpliendo un **contrato estricto** con **enums inmutables**.

**Decisión de arquitectura (Contrato Final):**
- El AI Service **NO** escribe en Supabase.
- La persistencia (`processed=true`, `category`, `sentiment`, etc.) se realiza en la siguiente fase mediante **n8n**.

---

## Entregables
- `python-api/` (microservicio FastAPI + clasificación + tests)
- `python-api/Dockerfile` (multi-stage: `dev` y `prod`)
- `python-api/pytest.ini`
- `python-api/.env.example`

---

## Contrato del endpoint

### Endpoint
- `POST /process-ticket`

### Request (mínimo)
```json
{
  "ticket_id": "uuid-string",
  "description": "texto del ticket"
}
```

Opcionales:
- `language` (default `es`)
- `context` (string)

### Response (mínimo)
```json
{
  "ticket_id": "uuid-string",
  "category": "TECHNICAL|BILLING|SALES|OTHER",
  "sentiment": "POSITIVE|NEUTRAL|NEGATIVE"
}
```

Opcionales:
- `confidence` (0..1) — si no se puede estimar, se **omite**
- `model`
- `processing_version`
- `notes` — máximo 200 caracteres, sin datos sensibles

### Errores esperados
- `422` cuando el body no cumple el schema (ej.: falta `ticket_id`)
- `500` ante errores internos inesperados (LLM, parseo, etc.)

---

## Variables de entorno

### `.env.example`
```env
ENVIRONMENT=dev
PROCESSING_VERSION=v1
DEFAULT_LANGUAGE=es

GROQ_API_KEY=your_groq_key_here
GROQ_MODEL=llama-3.1-8b-instant
```

**Regla:** el `.env` real no se versiona.

---

## Ejecución con Docker

### Imagen DEV (incluye tests y dependencias de desarrollo)
Build:
```bash
docker build -t ai-ticket-service:dev --target dev .
```

Tests (requiere `.env` con `GROQ_API_KEY` para integración):
```bash
docker run --rm --env-file .env ai-ticket-service:dev pytest
```

### Imagen PROD (liviana, sin tests)
Build:
```bash
docker build -t ai-ticket-service:prod --target prod .
```

Run:
```bash
docker run --rm -p 8000:8000 --env-file .env ai-ticket-service:prod
```

---

## Documentación automática (Swagger / OpenAPI)
Con el contenedor corriendo:
- Swagger UI: `http://localhost:8000/docs`
- OpenAPI JSON: `http://localhost:8000/openapi.json`

---

## Validación manual recomendada
Ejecutar `POST /process-ticket` con casos representativos:

1) Técnico
```json
{
  "ticket_id": "11111111-1111-1111-1111-111111111111",
  "description": "No puedo iniciar sesión, me sale error 500 al entrar."
}
```

2) Facturación
```json
{
  "ticket_id": "22222222-2222-2222-2222-222222222222",
  "description": "Me cobraron dos veces este mes y necesito un reembolso."
}
```

3) Ventas
```json
{
  "ticket_id": "33333333-3333-3333-3333-333333333333",
  "description": "¿Tienen plan empresarial? ¿Cuánto cuesta y qué incluye?"
}
```

4) Input “raro” (robustez)
```json
{
  "ticket_id": "44444444-4444-4444-4444-444444444444",
  "description": "💥💥💥 AAAAAA \n\n cobro raro, no entiendo nada, ayuda!!!"
}
```

**Criterios de aceptación (Fase 2):**
- `category` y `sentiment` siempre pertenecen a los enums definidos.
- El servicio devuelve JSON válido sin texto adicional.
- La API no realiza updates en Supabase.

---

## Tests (pytest)

### Configuración
`pytest.ini` registra markers y habilita `--strict-markers`.

Markers:
- `contract`: pruebas de contrato (sin depender de API key)
- `integration`: pruebas de integración (llaman al LLM, requieren `GROQ_API_KEY`)

### Ejecución (desde `python-api/`)
Todo:
```bash
pytest
```

Solo contrato:
```bash
pytest -m contract
```

Solo integración:
```bash
pytest -m integration
```

---

## Estructura (resumen)
- `app/api/routes.py`: endpoint `/process-ticket`
- `app/services/ticket_classifier.py`: orquestación de clasificación
- `app/llm/*`: cliente, prompts, parser
- `app/domain/*`: enums + schemas (contrato)
- `tests/*`: contract + integration

---

## Seguridad
- No versionar `.env`.
- `notes` no debe incluir datos sensibles (emails, teléfonos, direcciones, documentos, cuentas, tarjetas).