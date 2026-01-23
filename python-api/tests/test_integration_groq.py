# tests/test_integration_groq.py
import os
import pytest
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)

HAS_GROQ_KEY = bool(os.getenv("GROQ_API_KEY"))
GROQ_MODEL = os.getenv("GROQ_MODEL", "llama-3.1-8b-instant")

# Marca TODO el archivo como "integration" y sáltalo si no hay API key
pytestmark = [
    pytest.mark.integration,
    pytest.mark.skipif(
        not HAS_GROQ_KEY,
        reason="GROQ_API_KEY no configurada (tests de integración)",
    ),
]

def test_process_ticket_uses_groq_and_returns_valid_enums():
    res = client.post(
        "/process-ticket",
        json={
            "ticket_id": "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
            "description": "Me cobraron dos veces este mes y necesito un reembolso.",
        },
    )
    assert res.status_code == 200
    data = res.json()

    # contrato mínimo
    assert data["ticket_id"] == "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"
    assert data["category"] in ("TECHNICAL", "BILLING", "SALES", "OTHER")
    assert data["sentiment"] in ("POSITIVE", "NEGATIVE", "NEUTRAL")

    # confirmar LLM real
    assert data.get("model") == GROQ_MODEL

def test_weird_input_still_valid_and_not_break_contract():
    res = client.post(
        "/process-ticket",
        json={
            "ticket_id": "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb",
            "description": "💥💥💥 AAAAAA \n\n cobro raro, no entiendo nada, ayuda!!!",
        },
    )
    assert res.status_code == 200
    data = res.json()

    assert data["category"] in ("TECHNICAL", "BILLING", "SALES", "OTHER")
    assert data["sentiment"] in ("POSITIVE", "NEGATIVE", "NEUTRAL")
    assert data.get("model") == GROQ_MODEL

    # confidence opcional: si viene, validar rango
    conf = data.get("confidence")
    if conf is not None:
        assert 0.0 <= float(conf) <= 1.0
