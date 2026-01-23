from app.domain.schemas import ProcessTicketRequest, ProcessTicketResponse
from app.domain.enums import Category, Sentiment
from app.core.config import settings
from app.llm.client import get_llm
from app.llm.prompts import SYSTEM_PROMPT, USER_PROMPT_TEMPLATE
from app.llm.parser import extract_json


def _safe_fallback(ticket_id: str, reason: str) -> ProcessTicketResponse:
    return ProcessTicketResponse(
        ticket_id=ticket_id,
        category=Category.OTHER,
        sentiment=Sentiment.NEUTRAL,
        confidence=0.0,
        model="fallback",
        processing_version=settings.processing_version,
        notes=f"fallback: {reason}"[:200],
    )


def classify_ticket(req: ProcessTicketRequest) -> ProcessTicketResponse:
    try:
        llm = get_llm()
        if llm is None:
            return _safe_fallback(req.ticket_id, reason="OPENAI_API_KEY no configurada")

        language = (req.language or settings.default_language).strip()
        context = (req.context or "").strip()

        user_prompt = USER_PROMPT_TEMPLATE.format(
            ticket_id=req.ticket_id,
            language=language,
            context=context if context else "N/A",
            description=req.description.strip(),
        )

        resp = llm.invoke(
            [
                ("system", SYSTEM_PROMPT),
                ("user", user_prompt),
            ]
        )
        raw = resp.content if hasattr(resp, "content") else str(resp)

        data = extract_json(raw)
        data["ticket_id"] = req.ticket_id

        if "category" in data and isinstance(data["category"], str):
            data["category"] = data["category"].strip().upper()
        if "sentiment" in data and isinstance(data["sentiment"], str):
            data["sentiment"] = data["sentiment"].strip().upper()

        return ProcessTicketResponse(
            ticket_id=data["ticket_id"],
            category=Category(data["category"]),
            sentiment=Sentiment(data["sentiment"]),
            confidence=(
                float(data["confidence"])
                if "confidence" in data and data["confidence"] is not None
                else None
            ),
            model=settings.groq_model,
            processing_version=settings.processing_version,
            notes=(data.get("notes") or None),
        )

    except Exception as e:
        return _safe_fallback(req.ticket_id, reason=str(e))
