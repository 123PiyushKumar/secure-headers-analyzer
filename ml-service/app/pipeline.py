import hashlib
import os
import time
from typing import Any, Dict, List, Tuple

import joblib
import numpy as np
import shap
import torch

try:
    import mlflow
except ImportError:
    mlflow = None
from sklearn.calibration import CalibratedClassifierCV
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)
from sklearn.model_selection import GroupShuffleSplit
from sklearn.preprocessing import StandardScaler
from xgboost import XGBClassifier

from .abnn import AttentionHeaderNet, predict_abnn_proba, train_abnn
from .schemas import CLASSES, FEATURE_COLUMNS, FEATURE_SCHEMA_VERSION, TrainSample

ARTIFACTS_DIR = os.environ.get("ML_ARTIFACTS_DIR", "/app/artifacts")
MODEL_BUNDLE_PATH = os.path.join(ARTIFACTS_DIR, "bundle.joblib")
ABNN_PATH = os.path.join(ARTIFACTS_DIR, "abnn.pt")

LABEL_TO_IDX = {c: i for i, c in enumerate(CLASSES)}
IDX_TO_LABEL = {i: c for i, c in enumerate(CLASSES)}


def vectorize_sample(features: Dict[str, Any]) -> np.ndarray:
    schema_ver = features.get("schemaVersion", FEATURE_SCHEMA_VERSION)
    if schema_ver != FEATURE_SCHEMA_VERSION:
        raise ValueError(f"Unsupported feature schemaVersion: {schema_ver}")
    return np.array([float(features.get(col, 0.0) or 0.0) for col in FEATURE_COLUMNS], dtype=np.float32)


def origin_grouped_split(
    samples: List[TrainSample], random_state: int = 42
) -> Tuple[List[TrainSample], List[TrainSample], List[TrainSample], str]:
    """Splits samples 70/15/15 grouped strictly by originId so no origin leaks across train/val/test."""
    groups = np.array([s.originId for s in samples])
    unique_origins = len(set(groups))
    if unique_origins < 5:
        raise ValueError("Need at least 5 distinct origins for origin-grouped 70/15/15 split")

    gss1 = GroupShuffleSplit(n_splits=1, test_size=0.30, random_state=random_state)
    train_idx, temp_idx = next(gss1.split(samples, groups=groups))

    temp_samples = [samples[i] for i in temp_idx]
    temp_groups = np.array([s.originId for s in temp_samples])

    gss2 = GroupShuffleSplit(n_splits=1, test_size=0.50, random_state=random_state)
    val_rel, test_rel = next(gss2.split(temp_samples, groups=temp_groups))

    train = [samples[i] for i in train_idx]
    val = [temp_samples[i] for i in val_rel]
    test = [temp_samples[i] for i in test_rel]

    split_sig = "|".join(sorted({s.originId for s in test}))
    split_hash = hashlib.sha256(split_sig.encode("utf-8")).hexdigest()[:12]
    return train, val, test, split_hash


def compute_metrics(y_true: np.ndarray, probs: np.ndarray, latency_ms: float) -> Dict[str, Any]:
    y_pred = np.argmax(probs, axis=1)
    cm = confusion_matrix(y_true, y_pred, labels=[0, 1, 2, 3])

    # Macro FPR and FNR across classes
    fprs, fnrs = [], []
    total = cm.sum()
    for i in range(4):
        tp = cm[i, i]
        fp = cm[:, i].sum() - tp
        fn = cm[i, :].sum() - tp
        tn = total - (tp + fp + fn)
        fprs.append(fp / (fp + tn) if (fp + tn) > 0 else 0.0)
        fnrs.append(fn / (fn + tp) if (fn + tp) > 0 else 0.0)

    # Expected Calibration Error (ECE)
    confidences = np.max(probs, axis=1)
    correct = (y_pred == y_true).astype(float)
    ece = float(np.abs(confidences.mean() - correct.mean())) if len(y_true) > 0 else 0.0

    return {
        "accuracy": float(accuracy_score(y_true, y_pred)),
        "precision": float(precision_score(y_true, y_pred, average="macro", zero_division=0)),
        "recall": float(recall_score(y_true, y_pred, average="macro", zero_division=0)),
        "f1": float(f1_score(y_true, y_pred, average="macro", zero_division=0)),
        "fpr": float(np.mean(fprs)),
        "fnr": float(np.mean(fnrs)),
        "confusion": cm.tolist(),
        "calibration": {"ece": round(ece, 4)},
        "latencyMs": round(latency_ms, 3),
    }


def apply_critical_overrides(features: Dict[str, Any], probs: np.ndarray) -> Tuple[str, np.ndarray]:
    pred_idx = int(np.argmax(probs))
    pred_class = IDX_TO_LABEL[pred_idx]
    is_https = bool(features.get("isHttps", 1))
    has_login = bool(features.get("hasLoginForm", 0))
    csp_present = bool(features.get("cspPresent", 0))
    hsts_present = bool(features.get("hstsPresent", 0))

    if (not is_https or (has_login and not csp_present and not hsts_present)) and pred_idx < 2:
        pred_class = "high"
    return pred_class, probs


def train_and_evaluate(samples: List[TrainSample], params: Dict[str, Any]):
    if len(samples) < 20:
        raise ValueError("At least 20 labeled samples are required to train and evaluate models")

    train_s, val_s, test_s, split_hash = origin_grouped_split(samples)

    X_train = np.vstack([vectorize_sample(s.features) for s in train_s])
    y_train = np.array([LABEL_TO_IDX[s.label] for s in train_s], dtype=np.int64)
    X_val = np.vstack([vectorize_sample(s.features) for s in val_s])
    y_val = np.array([LABEL_TO_IDX[s.label] for s in val_s], dtype=np.int64)
    X_test = np.vstack([vectorize_sample(s.features) for s in test_s])
    y_test = np.array([LABEL_TO_IDX[s.label] for s in test_s], dtype=np.int64)

    scaler = StandardScaler()
    X_train_sc = scaler.fit_transform(X_train)
    X_val_sc = scaler.transform(X_val)
    X_test_sc = scaler.transform(X_test)

    # 1. Random Forest
    rf_base = RandomForestClassifier(
        n_estimators=int(params.get("rf_estimators", 150)),
        random_state=42,
        class_weight="balanced",
    )
    rf_model = CalibratedClassifierCV(rf_base, cv=min(3, max(2, len(np.unique(y_train)))), method="sigmoid") if len(y_train) >= 12 else rf_base
    rf_model.fit(X_train, y_train)

    # 2. XGBoost
    xgb_model = XGBClassifier(
        n_estimators=int(params.get("xgb_estimators", 120)),
        max_depth=4,
        learning_rate=0.08,
        num_class=4,
        objective="multi:softprob",
        eval_metric="mlogloss",
        random_state=42,
    )
    xgb_model.fit(X_train, y_train)

    # 3. PyTorch ABNN
    abnn_model = train_abnn(X_train_sc, y_train, epochs=int(params.get("abnn_epochs", 35)))

    # Validation tuning for hybrid fusion weights (w_rf, w_xgb, w_abnn)
    p_rf_val = align_probs(rf_model.predict_proba(X_val), rf_model.classes_)
    p_xgb_val = align_probs(xgb_model.predict_proba(X_val), xgb_model.classes_)
    p_abnn_val, _ = predict_abnn_proba(abnn_model, X_val_sc)

    best_weights = (0.35, 0.40, 0.25)
    best_val_f1 = -1.0
    for w_rf in (0.2, 0.35, 0.5):
        for w_xgb in (0.2, 0.35, 0.5):
            w_abnn = round(1.0 - w_rf - w_xgb, 2)
            if w_abnn <= 0:
                continue
            blend = w_rf * p_rf_val + w_xgb * p_xgb_val + w_abnn * p_abnn_val
            f1 = f1_score(y_val, np.argmax(blend, axis=1), average="macro", zero_division=0)
            if f1 > best_val_f1:
                best_val_f1 = f1
                best_weights = (w_rf, w_xgb, w_abnn)

    # Test evaluation
    t0 = time.perf_counter()
    p_rf_test = align_probs(rf_model.predict_proba(X_test), rf_model.classes_)
    rf_lat = (time.perf_counter() - t0) * 1000 / max(1, len(X_test))

    t0 = time.perf_counter()
    p_xgb_test = align_probs(xgb_model.predict_proba(X_test), xgb_model.classes_)
    xgb_lat = (time.perf_counter() - t0) * 1000 / max(1, len(X_test))

    t0 = time.perf_counter()
    p_abnn_test, _ = predict_abnn_proba(abnn_model, X_test_sc)
    abnn_lat = (time.perf_counter() - t0) * 1000 / max(1, len(X_test))

    w_rf, w_xgb, w_abnn = best_weights
    p_hybrid_test = w_rf * p_rf_test + w_xgb * p_xgb_test + w_abnn * p_abnn_test
    hybrid_lat = rf_lat + xgb_lat + abnn_lat

    runs = [
        {"name": "rf", "version": "rf-1.0.0", "params": {"n_estimators": 150}, "metrics": compute_metrics(y_test, p_rf_test, rf_lat)},
        {"name": "xgb", "version": "xgb-1.0.0", "params": {"max_depth": 4}, "metrics": compute_metrics(y_test, p_xgb_test, xgb_lat)},
        {"name": "abnn", "version": "abnn-1.0.0", "params": {"epochs": 35}, "metrics": compute_metrics(y_test, p_abnn_test, abnn_lat)},
        {"name": "hybrid", "version": "hybrid-1.0.0", "params": {"weights": best_weights}, "metrics": compute_metrics(y_test, p_hybrid_test, hybrid_lat)},
    ]

    os.makedirs(ARTIFACTS_DIR, exist_ok=True)
    explainer = shap.TreeExplainer(xgb_model)
    joblib.dump(
        {
            "rf": rf_model,
            "xgb": xgb_model,
            "scaler": scaler,
            "weights": best_weights,
            "explainer": explainer,
            "runs": runs,
            "splitHash": split_hash,
        },
        MODEL_BUNDLE_PATH,
    )
    torch.save(abnn_model.state_dict(), ABNN_PATH)

    if mlflow is not None:
        try:
            mlflow.set_experiment("headerguard-hhshaf")
            for r in runs:
                with mlflow.start_run(run_name=f"{r['name']}-{split_hash}"):
                    mlflow.log_params(r["params"])
                    mlflow.log_metrics({
                        "accuracy": r["metrics"]["accuracy"],
                        "f1": r["metrics"]["f1"],
                        "fpr": r["metrics"]["fpr"],
                        "fnr": r["metrics"]["fnr"],
                    })
        except Exception:
            pass

    return {
        "sampleCount": len(samples),
        "splitSizes": {"train": len(train_s), "val": len(val_s), "test": len(test_s)},
        "splitHash": split_hash,
        "runs": runs,
    }


def align_probs(probs: np.ndarray, classes: np.ndarray) -> np.ndarray:
    aligned = np.zeros((probs.shape[0], 4), dtype=np.float32)
    for col_idx, cls in enumerate(classes):
        aligned[:, int(cls)] = probs[:, col_idx]
    return aligned


def predict_from_bundle(features: Dict[str, Any]):
    if not os.path.exists(MODEL_BUNDLE_PATH) or not os.path.exists(ABNN_PATH):
        return None

    bundle = joblib.load(MODEL_BUNDLE_PATH)
    X = vectorize_sample(features).reshape(1, -1)
    X_sc = bundle["scaler"].transform(X)

    p_rf = align_probs(bundle["rf"].predict_proba(X), bundle["rf"].classes_)[0]
    p_xgb = align_probs(bundle["xgb"].predict_proba(X), bundle["xgb"].classes_)[0]

    abnn_model = AttentionHeaderNet(len(FEATURE_COLUMNS), num_classes=4)
    abnn_model.load_state_dict(torch.load(ABNN_PATH, map_location="cpu", weights_only=True))
    p_abnn, attn_weights = predict_abnn_proba(abnn_model, X_sc)
    p_abnn = p_abnn[0]

    w_rf, w_xgb, w_abnn = bundle["weights"]
    p_hybrid = w_rf * p_rf + w_xgb * p_xgb + w_abnn * p_abnn

    top_shap = []
    try:
        shap_vals = bundle["explainer"].shap_values(X)
        pred_cls = int(np.argmax(p_xgb))
        if isinstance(shap_vals, list):
            sv = shap_vals[pred_cls][0]
        elif shap_vals.ndim == 3:
            sv = shap_vals[0, :, pred_cls]
        else:
            sv = shap_vals[0]
        top_idx = np.argsort(np.abs(sv))[::-1][:5]
        top_shap = [{"feature": FEATURE_COLUMNS[i], "impact": round(float(sv[i]), 4)} for i in top_idx]
    except Exception:
        pass

    def format_pred(name: str, ver: str, probs: np.ndarray, explanation=None):
        cls, final_p = apply_critical_overrides(features, probs)
        return {
            "modelName": name,
            "modelVersion": ver,
            "classProbs": {CLASSES[i]: round(float(final_p[i]), 4) for i in range(4)},
            "predictedClass": cls,
            "explanation": explanation,
        }

    top_attn = np.argsort(attn_weights[0])[::-1][:3]
    attn_notes = [{"feature": FEATURE_COLUMNS[i], "weight": round(float(attn_weights[0][i]), 4)} for i in top_attn]

    return {
        "predictions": [
            format_pred("rf", "rf-1.0.0", p_rf),
            format_pred("xgb", "xgb-1.0.0", p_xgb, {"topShap": top_shap}),
            format_pred("abnn", "abnn-1.0.0", p_abnn, {"topAttention": attn_notes}),
            format_pred("hybrid", "hybrid-1.0.0", p_hybrid, {"weights": bundle["weights"], "topShap": top_shap}),
        ]
    }
