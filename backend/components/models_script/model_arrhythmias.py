#dataset for model: https://www.kaggle.com/datasets/erhmrai/ecg-image-data

from ultralytics import YOLO
from fastapi import UploadFile, File, APIRouter
from PIL import Image
from pathlib import Path
import io

arrhythmiasrouter = APIRouter()

base_dir = Path(__file__).resolve().parents[2]
model_path = base_dir / "models" / "best.pt"
model = YOLO(str(model_path))

@arrhythmiasrouter.post('/models/arrhythmias')
async def predict_arrhythmias(file: UploadFile = File(...)):
    image_bytes = await file.read()
    image = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    results = model(image)
    probs = results[0].probs
    class_id = int(probs.top1)
    confidence = float(probs.top1conf)
    print(results[0].names[class_id], confidence)
    return {
        "class": results[0].names[class_id],
        "confidence": round(confidence, 2)
    }
