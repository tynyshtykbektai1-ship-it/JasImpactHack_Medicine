from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
import joblib
import numpy as np
import pandas as pd
from components.api.models_endpoints import router
from components.api.plan_analyze_endpoint import planrouter
from components.api.plan import planrouter
from components.models_script.model_arrhythmias import arrhythmiasrouter
from components.api.ai_chatbot import chatrouter
from components.api.doc_analyze import docrouter
app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.router.include_router(router)

app.router.include_router(planrouter)
app.router.include_router(arrhythmiasrouter)
app.router.include_router(chatrouter)
app.router.include_router(planrouter)
app.router.include_router(docrouter)
@router.get("/")
async def root():
    return {"message": "Welcome to the API"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, port=8000)