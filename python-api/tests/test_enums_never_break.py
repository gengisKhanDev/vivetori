import pytest
from fastapi.testclient import TestClient

from app.main import app

pytestmark = pytest.mark.contract

client = TestClient(app)

def test_never_break_enums_even_with_weird_input():
    res = client.post("/process-ticket", json={
        "ticket_id": "22222222-2222-2222-2222-222222222222",
        "description": "💥💥💥 AAAAAA \n\n cobro raro, no entiendo nada, ayuda!!!"
    })

    assert res.status_code == 200
    data = res.json()

    assert data["ticket_id"] == "22222222-2222-2222-2222-222222222222"
    assert data["category"] in ("TECHNICAL", "BILLING", "SALES", "OTHER")
    assert data["sentiment"] in ("POSITIVE", "NEGATIVE", "NEUTRAL")
