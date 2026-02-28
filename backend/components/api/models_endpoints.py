from fastapi import APIRouter, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
import joblib
import numpy as np
import pandas as pd

router = APIRouter()

model = joblib.load("models/hypertension_model.joblib")
model2 = joblib.load("models/ischemia_model.joblib")
model3 = joblib.load("models/myocardial_infarction_model.joblib")
model4 = joblib.load("models/stroke_model.joblib")
FEATURE_NAMES = joblib.load("models/stroke_feature_names.joblib")
THRESHOLD = 0.25  
def prepare_input(df_raw: pd.DataFrame) -> pd.DataFrame:
    if "bmi" in df_raw.columns:
        df_raw["bmi"] = pd.to_numeric(df_raw["bmi"], errors="coerce")
        df_raw["bmi"] = df_raw["bmi"].fillna(0.0)
    X = pd.get_dummies(df_raw, drop_first=True)
    for col in FEATURE_NAMES:
        if col not in X.columns:
            X[col] = 0
    X = X[FEATURE_NAMES]
    return X
class hypertension_request(BaseModel):
    male: int
    age: int
    currentSmoker: int
    cigsPerDay: int
    BPMeds: int
    diabetes: int
    totChol: int
    sysBP: int
    diaBP: int
    BMI: float
    heartRate: int
    glucose: int
class ischemia_request(BaseModel):
    age: int
    sex: int
    cp: int
    trestbps: int
    chol: int
    fbs: int
    restecg: int
    thalach: int
    exang: int
    oldpeak: float
    slope: int
    ca: int
    thal: int
class myocardial_infarction_request(BaseModel):
    age: int
    sex: int
    cp: int
    trestbps: int
    chol: int
    fbs: int
    restecg: int
    thalach: int
    exang: int
    oldpeak: float
    slope: int
    ca: int
    thal: int
class StrokeRequest(BaseModel):
    gender: str
    age: int
    hypertension: int
    heart_disease: int
    ever_married: str
    work_type: str
    Residence_type: str
    avg_glucose_level: float
    bmi: float
    smoking_status: str



@router.post("/hypertension/predict")
async def predict_hypertension(request: hypertension_request):
    data = {
        "male": [request.male],
        "age": [request.age],
        "currentSmoker": [request.currentSmoker],
        "cigsPerDay": [request.cigsPerDay],
        "BPMeds": [request.BPMeds],
        "diabetes": [request.diabetes],
        "totChol": [request.totChol],
        "sysBP": [request.sysBP],
        "diaBP": [request.diaBP],
        "BMI": [request.BMI],
        "heartRate": [request.heartRate],
        "glucose": [request.glucose]
    }
    df = pd.DataFrame(data)
    prediction = model.predict(df)
    proba = model.predict_proba(df) 

    return {
        "prediction": int(prediction[0]),
        "probability_no": float(proba[0][0]),
        "probability_yes": float(proba[0][1])
        }

@router.post("/ischemia/predict")
async def predict_ischemia(request: ischemia_request):
    data = {
      'age': [request.age],
      'sex': [request.sex],
      'cp': [request.cp],
      'trestbps': [request.trestbps],
      'chol': [request.chol],
      'fbs': [request.fbs],
      'restecg': [request.restecg],
      'thalach': [request.thalach],
      'exang': [request.exang],
      'oldpeak': [request.oldpeak],
      'slope': [request.slope],
      'ca': [request.ca],
      'thal': [request.thal]
    }
    df = pd.DataFrame(data)
    prediction = model2.predict(df)
    proba = model2.predict_proba(df) 

    return {
        "prediction": int(prediction[0]),
        "probability_no": float(proba[0][0]),
        "probability_yes": float(proba[0][1])
        }
@router.post("/myocardial_infarction/predict")
async def predict_myocardial_infarction(request: myocardial_infarction_request):
    data = {
      'age': [request.age],
      'sex': [request.sex],
      'cp': [request.cp],
      'trestbps': [request.trestbps],
      'chol': [request.chol],
      'fbs': [request.fbs],
      'restecg': [request.restecg],
      'thalach': [request.thalach],
      'exang': [request.exang],
      'oldpeak': [request.oldpeak],
      'slope': [request.slope],
      'ca': [request.ca],
      'thal': [request.thal]
    }
    df = pd.DataFrame(data)
    prediction = model2.predict(df)
    proba = model2.predict_proba(df) 

    return {
        "prediction": int(prediction[0]),
        "probability_no": float(proba[0][0]),
        "probability_yes": float(proba[0][1])
        }
@router.post("/stroke_disease/predict")
async def predict_stroke(request: StrokeRequest):
    data = {
        "gender": [request.gender],  
        "age": [request.age],
        "hypertension": [request.hypertension],
        "heart_disease": [request.heart_disease],
        "ever_married": [request.ever_married],  
        "work_type": [request.work_type],        
        "Residence_type": [request.Residence_type], 
        "avg_glucose_level": [request.avg_glucose_level],
        "bmi": [request.bmi],
        "smoking_status": [request.smoking_status],  
    }
    df_raw = pd.DataFrame(data)
    X_input = prepare_input(df_raw)
    proba_yes = float(model4.predict_proba(X_input)[0][1])
    pred = int(proba_yes > THRESHOLD)
    return {
        "prediction": pred,
        "probability_no": float(1.0 - proba_yes),
        "probability_yes": proba_yes
    }