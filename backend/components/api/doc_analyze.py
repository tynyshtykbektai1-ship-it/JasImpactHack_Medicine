from fastapi import APIRouter, HTTPException, UploadFile, File
from dotenv import load_dotenv
import os
import json

from google import genai
from google.genai import types
from google.genai import errors as genai_errors

load_dotenv()

API_KEY = os.getenv("API_KEY")
if not API_KEY:
    raise RuntimeError("API_KEY not found in .env")

client = genai.Client(api_key=API_KEY)

docrouter = APIRouter(prefix="/doc", tags=["documents"])

MAX_BYTES = 10 * 1024 * 1024  # 10MB

PROMPT = """
You are a medical assistant that explains medical documents for ordinary patients in simple Russian.

SAFETY RULES:
- Do NOT make a medical diagnosis.
- Do NOT prescribe medications or dosages.
- If the document indicates emergency symptoms (severe chest pain, stroke signs, severe shortness of breath, fainting),
  advise urgent medical care.

TASK:
Analyze the document (PDF/photo/text) and extract key information in a structured way.

OUTPUT:
Return ONLY valid JSON (no markdown, no extra text) in this exact format:

{
  "short_summary": "1-2 simple sentences in Russian",
  "key_findings": ["3-6 key medical findings from the document"],
  "important_dates": ["any dates found in the document (if any)"],
  "possible_risks": ["cardiovascular / diabetes / obesity risks if present"],
  "recommended_next_steps": ["safe general next steps (doctor visit, repeat tests, lifestyle)"],
  "confidence": "high|medium|low"
}

If no clear risks are found, say the patient appears stable.
If text quality is poor or data is missing, set confidence to low.
"""

def _extract_json(text: str) -> dict:
    """
    Gemini sometimes returns extra text. This tries to extract the first JSON object safely.
    """
    text = (text or "").strip()
    start = text.find("{")
    end = text.rfind("}")
    if start == -1 or end == -1 or end <= start:
        raise ValueError("No JSON object found in model output")
    obj_str = text[start:end + 1]
    return json.loads(obj_str)

def _validate_schema(obj: dict) -> dict:
    required = {"short_summary", "key_findings", "important_dates", "possible_risks", "recommended_next_steps", "confidence"}
    if not isinstance(obj, dict) or not required.issubset(obj.keys()):
        raise ValueError(f"JSON missing keys. Required: {sorted(list(required))}")

    for k in ["key_findings", "important_dates", "possible_risks", "recommended_next_steps"]:
        if not isinstance(obj.get(k), list):
            raise ValueError(f"Field '{k}' must be a list")

    if obj.get("confidence") not in ["high", "medium", "low"]:
        obj["confidence"] = "medium"

    # Урезаем слишком длинные ответы (на всякий)
    obj["key_findings"] = obj["key_findings"][:8]
    obj["important_dates"] = obj["important_dates"][:10]
    obj["possible_risks"] = obj["possible_risks"][:8]
    obj["recommended_next_steps"] = obj["recommended_next_steps"][:8]

    return obj

@docrouter.post("/analyzedocuments")
async def analyze_document(file: UploadFile = File(...)):
    try:
        raw = await file.read()
        if len(raw) > MAX_BYTES:
            raise HTTPException(status_code=413, detail="File too large (max 10MB).")

        mime = file.content_type or "application/octet-stream"

        # Передаём файл в Gemini как bytes + mime_type (это важно для pdf/картинок)
        file_part = types.Part.from_bytes(data=raw, mime_type=mime)

        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=[file_part, PROMPT],
        )

        text = getattr(response, "text", "") or ""
        data = _extract_json(text)
        data = _validate_schema(data)

        return {
            "filename": file.filename,
            "mime_type": mime,
            "analysis": data
        }

    except genai_errors.ClientError as e:
        raise HTTPException(status_code=500, detail=f"Gemini API error: {e}")
    except json.JSONDecodeError:
        raise HTTPException(status_code=500, detail="Model returned invalid JSON. Try again.")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analyze failed: {str(e)}")