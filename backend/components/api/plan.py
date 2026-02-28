from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Optional, Dict, Any, List
from supabase import create_client
import os
from .plan_analyze_endpoint import generate_plan as llm_hybrid_generate_plan
from dotenv import load_dotenv

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")
supabase = create_client(SUPABASE_URL, SUPABASE_KEY)
planrouter = APIRouter()
ARR_MAP = {
    0: "N",  # Normal
    1: "S",  # Supraventricular ectopic beat
    2: "V",  # Ventricular ectopic beat
    3: "F",  # Fusion beat
    4: "Q"   # Unknown/Unclassifiable
}
class RiskInput(BaseModel):
    user_id: int
    age: int
    myocardial_prob: float = Field(..., ge=0, le=1)       # миокард инфаркт
    ischemia_prob: float = Field(..., ge=0, le=1)         # ишемия
    hypertension_prob: float = Field(..., ge=0, le=1)     # гипертония
    stroke_prob: float = Field(..., ge=0, le=1)           # инсульт
    metabolic_prob: Optional[float] = Field(0.0, ge=0, le=1)
    arrhythmia_class: Optional[int] = Field(None, ge=0, le=4)
    arrhythmia_confidence: Optional[float] = Field(None, ge=0, le=1)
    bmi: Optional[float] = None
    cholesterol: Optional[float] = None
def risk_level(p: float) -> str:
    if p >= 0.70:
        return "high"
    if p >= 0.50:
        return "medium"
    return "low"
def add_unique(plan_list: List[Any], items: List[Any]) -> None:
    for x in items:
        if x not in plan_list:
            plan_list.append(x)
def generate_plan(r: RiskInput) -> Dict[str, Any]:
    return llm_hybrid_generate_plan(r)
@planrouter.post("/submit")
def submit(risk: RiskInput):
    supabase.table("risk_profiles").insert(risk.dict()).execute()
    plan = generate_plan(risk)
    supabase.table("plans").insert({
        "user_id": risk.user_id,
        "plan_json": plan,
        "status": "pending"
    }).execute()
    return {"message": "План создан и отправлен врачу"}
@planrouter.get("/doctor/plan/{user_id}")
def doctor_view(user_id: int):
    res = supabase.table("plans") \
        .select("*") \
        .eq("user_id", user_id) \
        .order("id", desc=True) \
        .limit(1) \
        .execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="План не найден")
    return res.data[0]
@planrouter.post("/doctor/approve/{user_id}")
def approve_latest_for_user(user_id: int):
    """Подтверждение последнего плана по user_id.

    Фронтэнд передаёт user_id, мы находим последний план этого пользователя
    и проставляем ему статус "approved".
    """
    res = supabase.table("plans") \
        .select("id") \
        .eq("user_id", user_id) \
        .order("id", desc=True) \
        .limit(1) \
        .execute()

    if not res.data:
        raise HTTPException(status_code=404, detail="План не найден")

    plan_id = res.data[0]["id"]

    upd = supabase.table("plans") \
        .update({"status": "approved"}) \
        .eq("id", plan_id) \
        .execute()

    if not upd.data:
        raise HTTPException(status_code=500, detail="Не удалось обновить план")

    return {"message": "План подтвержден", "plan_id": plan_id}
@planrouter.get("/user/plan/{user_id}")
def user_plan(user_id: int):
    res = supabase.table("plans") \
        .select("*") \
        .eq("user_id", user_id) \
        .order("id", desc=True) \
        .limit(1) \
        .execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="План не найден")
    plan_row = res.data[0]
    if plan_row.get("status") != "approved":
        return {"message": "План на проверке у врача"}
    return plan_row.get("plan_json")