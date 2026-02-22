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
class stroke_request(BaseModel):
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
