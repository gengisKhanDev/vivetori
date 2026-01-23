# =========================
# Base
# =========================
FROM python:3.11-slim AS base
WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

COPY pyproject.toml /app/pyproject.toml
COPY app /app/app

# =========================
# Dev (con tests)
# =========================
FROM base AS dev
COPY tests /app/tests
COPY pytest.ini /app/pytest.ini
RUN pip install -U pip && pip install ".[dev]"

EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]

# =========================
# Prod (sin tests, sin dev deps)
# =========================
FROM base AS prod
RUN pip install -U pip && pip install .

EXPOSE 8000
# En prod normalmente quieres workers (multi-core)
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "2"]
