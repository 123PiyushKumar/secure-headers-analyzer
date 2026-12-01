import os
import joblib
from fastapi import FastAPI, HTTPException

from .pipeline import MODEL_BUNDLE_PATH, predict_from_bundle, train_and_evaluate
from .schemas import FEATURE_SCHEMA_VERSION, PredictRequest, TrainRequest

app = FastAPI(title="HeaderGuard H-HSHAF ML Service", version="1.0.0")


@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "headerguard-ml",
        "featureSchemaVersion": FEATURE_SCHEMA_VERSION,
        "trained": os.path.exists(MODEL_BUNDLE_PATH),
    }


@app.post("/train")
def train(req: TrainRequest):
    try:
        return train_and_evaluate(req.dataset, req.params or {})
    except ValueError as err:
        raise HTTPException(status_code=400, detail=str(err)) from err


@app.post("/predict")
def predict(req: PredictRequest):
    try:
        result = predict_from_bundle(req.features)
        if result is None:
            return {"predictions": [], "message": "Models not trained yet"}
        return result
    except ValueError as err:
        raise HTTPException(status_code=400, detail=str(err)) from err


@app.get("/models/compare")
def compare_models():
    if not os.path.exists(MODEL_BUNDLE_PATH):
        return {"runs": [], "splitHash": None}
    bundle = joblib.load(MODEL_BUNDLE_PATH)
    return {
        "runs": bundle.get("runs", []),
        "splitHash": bundle.get("splitHash"),
    }
