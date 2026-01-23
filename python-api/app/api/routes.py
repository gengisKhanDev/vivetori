from fastapi import APIRouter, HTTPException
from app.domain.schemas import ProcessTicketRequest, ProcessTicketResponse
from app.services.ticket_classifier import classify_ticket

router = APIRouter()

@router.post("/process-ticket", response_model=ProcessTicketResponse)
def process_ticket(payload: ProcessTicketRequest):
    # 400: request inválido (semántico)
    if not payload.ticket_id or not payload.description:
        raise HTTPException(status_code=400, detail="ticket_id y description son requeridos")

    # Clasificar (la función ya aplica fallback seguro)
    return classify_ticket(payload)
