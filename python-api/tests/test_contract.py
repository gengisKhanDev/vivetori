import pytest
from fastapi.testclient import TestClient

from app.main import app

pytestmark = pytest.mark.contract

client = TestClient(app)

def test_process_ticket_minimal_contract():
    res = client.post("/process-ticket", json={
        "ticket_id": "11111111-1111-1111-1111-111111111111",
        "description": "No puedo iniciar sesión, me sale error 500 al entrar."
    })

    assert res.status_code == 200
    data = res.json()

    assert data["ticket_id"] == "11111111-1111-1111-1111-111111111111"
    assert data["category"] in ("TECHNICAL", "BILLING", "SALES", "OTHER")
    assert data["sentiment"] in ("POSITIVE", "NEGATIVE", "NEUTRAL")
