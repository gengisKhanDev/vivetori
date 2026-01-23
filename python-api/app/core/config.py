from pydantic import BaseModel
from dotenv import load_dotenv
import os

load_dotenv()

class Settings(BaseModel):
    app_name: str = "AI Ticket Service"
    environment: str = os.getenv("ENVIRONMENT", "dev")

    # Groq
    groq_api_key: str | None = os.getenv("GROQ_API_KEY")
    groq_model: str = os.getenv("GROQ_MODEL", "llama-3.1-8b-instant")

    # comportamiento
    default_language: str = os.getenv("DEFAULT_LANGUAGE", "es")
    processing_version: str = os.getenv("PROCESSING_VERSION", "v1")

settings = Settings()
