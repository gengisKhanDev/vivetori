from pydantic import BaseModel, Field
from .enums import Category, Sentiment

class ProcessTicketRequest(BaseModel):
    ticket_id: str = Field(..., description="UUID del ticket (string)")
    description: str = Field(..., min_length=1, description="Texto del ticket")
    language: str | None = Field(default=None, description="Opcional: es/en")
    context: str | None = Field(default=None, description="Opcional: info extra (ej cliente premium)")

class ProcessTicketResponse(BaseModel):
    ticket_id: str
    category: Category
    sentiment: Sentiment

    confidence: float | None = Field(default=None, ge=0.0, le=1.0)
    model: str | None = None
    processing_version: str | None = "v1"
    notes: str | None = Field(default=None, max_length=200)
