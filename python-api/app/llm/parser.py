import json
import re


def extract_json(text: str) -> dict:
    """
    Intenta extraer el primer bloque JSON del texto.
    """
    text = text.strip()
    try:
        return json.loads(text)
    except Exception:
        pass

    # Si vino con basura alrededor, intenta capturar {...}
    match = re.search(r"\{.*\}", text, re.DOTALL)
    if not match:
        raise ValueError("No JSON found in model output")

    return json.loads(match.group(0))
