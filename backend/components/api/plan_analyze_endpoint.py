from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Optional, Dict, Any, List
from supabase import create_client
import os
import json
from dotenv import load_dotenv
from groq import Groq
load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")
supabase = create_client(SUPABASE_URL, SUPABASE_KEY)
planrouter = APIRouter()
llm = Groq(api_key=os.getenv("GROQ_API_KEY"))
ARR_MAP = {
    0: "N",
    1: "S",
    2: "V",
    3: "F",
    4: "Q"
}
class RiskInput(BaseModel):
    user_id: int
    age: int
    myocardial_prob: float = Field(..., ge=0, le=1)
    ischemia_prob: float = Field(..., ge=0, le=1)
    hypertension_prob: float = Field(..., ge=0, le=1)
    stroke_prob: float = Field(..., ge=0, le=1)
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
def generate_plan_rules(r: RiskInput) -> Dict[str, Any]:
    arr_label = ARR_MAP.get(r.arrhythmia_class, None) if r.arrhythmia_class is not None else None
    plan: Dict[str, Any] = {
        "summary": {
            "hypertension": {"prob": r.hypertension_prob, "level": risk_level(r.hypertension_prob)},
            "stroke": {"prob": r.stroke_prob, "level": risk_level(r.stroke_prob)},
            "myocardial": {"prob": r.myocardial_prob, "level": risk_level(r.myocardial_prob)},
            "ischemia": {"prob": r.ischemia_prob, "level": risk_level(r.ischemia_prob)},
            "metabolic": {"prob": float(r.metabolic_prob or 0.0), "level": risk_level(float(r.metabolic_prob or 0.0))},
            "arrhythmia": {"class_id": r.arrhythmia_class, "class_label": arr_label, "confidence": r.arrhythmia_confidence}
        },
        "diet": [],
        "training": [],
        "sleep": ["7–8 часов сна", "Стабильный режим сна (ложиться/вставать примерно в одно и то же время)"],
        "medications_to_discuss": [],
        "doctor_visits": [],
        "tests": [],
        "notes": [],
        "safety": [
            "План носит рекомендательный характер и предназначен для проверки врачом.",
            "При боли в груди, одышке, потере сознания, слабости одной стороны тела или нарушении речи — срочно вызвать скорую."
        ],
        "rule_triggers": []  
    }
    add_unique(plan["training"], ["150 минут умеренной активности в неделю (например, ходьба)", "Разминка 5–10 минут перед нагрузкой"])
    add_unique(plan["diet"], ["Ограничить соль и ультра-обработанные продукты", "Больше овощей/фруктов, цельнозерновые, рыба 1–2 раза в неделю", "Минимум сладких напитков"])
    if r.cholesterol is not None and r.cholesterol >= 240:
        plan["rule_triggers"].append("cholesterol_high")
        add_unique(plan["diet"], ["Снизить насыщенные жиры (жареное, колбасы), убрать трансжиры", "Добавить клетчатку (овсянка, бобовые, овощи)"])
        add_unique(plan["tests"], ["Липидный профиль (ЛПНП/ЛПВП/ТГ)"])
        add_unique(plan["medications_to_discuss"], [{"name": "Статины", "note": "Обсудить с врачом при высоком ЛПНП/общем холестерине"}])
        add_unique(plan["doctor_visits"], [{"specialist": "терапевт/кардиолог", "frequency": "каждые 3–6 месяцев"}])
        add_unique(plan["notes"], ["Высокий холестерин"])
    if r.bmi is not None and r.bmi >= 30:
        plan["rule_triggers"].append("bmi_high")
        add_unique(plan["diet"], ["Дефицит калорий 300–500 ккал/день (под контролем специалиста)"])
        add_unique(plan["training"], ["Кардио 3 раза в неделю + 2 лёгких силовых тренировки"])
        add_unique(plan["doctor_visits"], [{"specialist": "диетолог", "frequency": "1 раз в месяц"}])
        add_unique(plan["notes"], ["Ожирение повышает сердечно-сосудистые риски"])
    if r.hypertension_prob >= 0.50:
        plan["rule_triggers"].append("hypertension_risk")
        add_unique(plan["diet"], ["Соль < 5 г/сутки (DASH-подход)"])
        add_unique(plan["training"], ["Ежедневная ходьба 30 минут"])
        add_unique(plan["tests"], ["Домашний мониторинг АД 7 дней (утро/вечер)"])
        add_unique(plan["doctor_visits"], [{"specialist": "кардиолог", "frequency": "1 раз в 1–3 месяца"}])
        add_unique(plan["medications_to_discuss"], [{"name": "Антигипертензивная терапия", "note": "Подбор препарата/дозы только врачом"}])
        add_unique(plan["notes"], ["Повышенный риск гипертонии"])
    if r.stroke_prob >= 0.50:
        plan["rule_triggers"].append("stroke_risk")
        add_unique(plan["diet"], ["Контроль соли и сахара, отказ от курения, ограничить алкоголь", "Контроль давления ежедневно при плохом самочувствии"])
        add_unique(plan["tests"], ["Скрининг факторов риска инсульта (АД, липиды, глюкоза)"])
        add_unique(plan["doctor_visits"], [{"specialist": "невролог", "frequency": "по направлению, в ближайшие 2–4 недели"}])
        add_unique(plan["notes"], ["Повышенный риск инсульта: при симптомах — срочно в скорую"])
    if r.ischemia_prob >= 0.50:
        plan["rule_triggers"].append("ischemia_risk")
        add_unique(plan["training"], ["Нагрузки только умеренные, без «через силу», до консультации"])
        add_unique(plan["tests"], ["ЭКГ", "ЭхоКГ", "При необходимости — стресс-тест (по решению врача)"])
        add_unique(plan["doctor_visits"], [{"specialist": "кардиолог", "frequency": "в ближайшие 2–4 недели"}])
        add_unique(plan["medications_to_discuss"], [{"name": "Антиагреганты/антиангинальные", "note": "Обсудить только с врачом при подтверждении ишемии"}])
        add_unique(plan["notes"], ["Риск ишемии: важно исключить ИБС/стенокардию"])
    if r.myocardial_prob >= 0.50:
        plan["rule_triggers"].append("myocardial_risk")
        add_unique(plan["training"], ["Избегать интенсивных нагрузок до консультации врача"])
        add_unique(plan["tests"], ["ЭКГ", "ЭхоКГ", "Кардиомаркеры (если есть симптомы)"])
        add_unique(plan["doctor_visits"], [{"specialist": "кардиолог", "frequency": "как можно скорее (1–7 дней)"}])
        add_unique(plan["notes"], ["Риск поражения миокарда: при боли в груди/одышке — срочно в скорую"])
    if r.arrhythmia_class is not None:
        plan["rule_triggers"].append("arrhythmia_detected")
        label = ARR_MAP.get(r.arrhythmia_class, "Unknown")
        add_unique(plan["tests"], ["ЭКГ", "Холтер 24–48 часов (по показаниям)"])
        add_unique(plan["doctor_visits"], [{"specialist": "кардиолог/аритмолог", "frequency": "в ближайшие 2–4 недели"}])
        add_unique(plan["notes"], [f"Класс аритмии по модели: {label}"])
        if label == "V":
            add_unique(plan["tests"], ["Электролиты (K/Mg)", "ТТГ (щитовидка)"])
    return plan
PLAN_SCHEMA_KEYS = {
    "summary", "diet", "training", "sleep", "medications_to_discuss",
    "doctor_visits", "tests", "notes", "safety"
}
SYSTEM_PLAN_PROMPT = """
You are a careful medical assistant that generates a patient plan for review by a doctor.

LANGUAGE:
- All free-text content (diet, training, sleep, notes, safety, doctor_visits.frequency, medications_to_discuss.name/note, tests items) MUST be written in Russian language.
- The "level" field values in summary MUST stay in English: "low", "medium", "high".

DETAIL LEVEL:
- Give конкретные, детализированные рекомендации по образу жизни: сколько минут и раз в неделю ходить, примеры упражнений, примеры продуктов, которые стоит ограничить или добавить, примерную частоту измерения давления и других показателей.
- В блоке medications_to_discuss можно упоминать КЛАССЫ и типы препаратов (например, "ингибиторы АПФ", "бета-блокаторы", "статины"), но всегда в формулировке "обсудить с врачом".

CRITICAL RULES:
- Do NOT diagnose.
- Do NOT prescribe конкретные препараты с дозировками и схемами приёма.
- Any medication-related advice MUST be phrased as "обсудить с врачом" and never as direct self-start treatment.
- If high-risk signals exist, advise urgent care when appropriate.
- Output MUST be VALID JSON ONLY. No markdown, no comments, no extra text.
- Output MUST match the exact template keys and types.

Template (strict):
{
  "summary": {
    "hypertension": {"prob": number, "level": "low|medium|high"},
    "stroke": {"prob": number, "level": "low|medium|high"},
    "myocardial": {"prob": number, "level": "low|medium|high"},
    "ischemia": {"prob": number, "level": "low|medium|high"},
    "metabolic": {"prob": number, "level": "low|medium|high"},
    "arrhythmia": {"class_id": number|null, "class_label": string|null, "confidence": number|null}
  },
  "diet": [string],
  "training": [string],
  "sleep": [string],
  "medications_to_discuss": [{"name": string, "note": string}],
  "doctor_visits": [{"specialist": string, "frequency": string}],
  "tests": [string],
  "notes": [string],
  "safety": [string]
}

All arrays must be present (can be empty).
Return only JSON.
"""
def llm_generate_plan(r: RiskInput) -> Dict[str, Any]:
    arr_label = ARR_MAP.get(r.arrhythmia_class, None) if r.arrhythmia_class is not None else None
    user_payload = {
        "age": r.age,
        "hypertension_prob": r.hypertension_prob,
        "stroke_prob": r.stroke_prob,
        "myocardial_prob": r.myocardial_prob,
        "ischemia_prob": r.ischemia_prob,
        "metabolic_prob": float(r.metabolic_prob or 0.0),
        "arrhythmia": {
            "class_id": r.arrhythmia_class,
            "class_label": arr_label,
            "confidence": r.arrhythmia_confidence
        },
        "bmi": r.bmi,
        "cholesterol": r.cholesterol
    }
    completion = llm.chat.completions.create(
        model="llama-3.1-8b-instant",
        messages=[
            {"role": "system", "content": SYSTEM_PLAN_PROMPT},
            {"role": "user", "content": json.dumps(user_payload, ensure_ascii=False)}
        ],
        temperature=0.8,
        max_tokens=700
    )

    raw = completion.choices[0].message.content.strip()

    # Parse JSON
    plan = json.loads(raw)
    if not isinstance(plan, dict):
        raise ValueError("Plan is not an object")

    # LLM иногда может "галлюцинировать" значения в summary.
    # Принудительно фиксируем блок аритмии по фактическим входным данным.
    if isinstance(plan.get("summary"), dict):
        plan["summary"]["arrhythmia"] = {
            "class_id": r.arrhythmia_class,
            "class_label": arr_label,
            "confidence": r.arrhythmia_confidence,
        }

    missing = PLAN_SCHEMA_KEYS - set(plan.keys())
    if missing:
        raise ValueError(f"Missing keys: {missing}")

    for k in ["diet", "training", "sleep", "tests", "notes", "safety"]:
        if not isinstance(plan[k], list):
            raise ValueError(f"{k} must be a list")
    if not isinstance(plan["medications_to_discuss"], list):
        raise ValueError("medications_to_discuss must be a list")
    if not isinstance(plan["doctor_visits"], list):
        raise ValueError("doctor_visits must be a list")
    return plan


def generate_plan(r: RiskInput) -> Dict[str, Any]:
    """Гибридная генерация плана.

    - Пытаемся сгенерировать план через LLM (Groq).
    - При любой ошибке (ключ, сеть, формат JSON) логируем её в консоль и
      используем стабильный rule-based план.
    - В результат добавляем поле generation_mode: "llm" или "rules",
      чтобы на фронте/в Supabase было видно, какой режим реально сработал.
    """
    try:
        plan = llm_generate_plan(r)
        plan["generation_mode"] = "llm"
        return plan
    except Exception as e:
 
        print("[plan_analyze_endpoint] LLM failed, fallback to rules:", repr(e))
        plan = generate_plan_rules(r)
        plan["generation_mode"] = "rules"
        return plan
@planrouter.post("/submit")
def submit(risk: RiskInput):
    supabase.table("risk_profiles").insert(risk.dict()).execute()
    plan = generate_plan(risk)
    supabase.table("plans").insert({
        "user_id": risk.user_id,
        "plan_json": plan,
        "status": "pending"
    }).execute()
    return {
        "message": "План создан и отправлен врачу",
        "used_llm": plan.get("generation_mode") == "llm"
    }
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
    return {
        "message": "План подтвержден",
        "plan_id": plan_id
    }


@planrouter.post("/doctor/reject/{user_id}")
def reject_latest_for_user(user_id: int):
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
        .update({"status": "rejected"}) \
        .eq("id", plan_id) \
        .execute()
    if not upd.data:
        raise HTTPException(status_code=500, detail="Не удалось обновить план")
    return {
        "message": "План отклонен",
        "plan_id": plan_id
    }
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
    plan_row: Dict[str, Any] = res.data[0]
    if plan_row.get("status") != "approved":
        return {
            "message": "План на проверке у врача",
            "status": plan_row.get("status")
        }
    return plan_row.get("plan_json")