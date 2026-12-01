from app.pipeline import origin_grouped_split, train_and_evaluate, predict_from_bundle
from app.schemas import FEATURE_SCHEMA_VERSION, TrainSample


def make_dummy_dataset(n_origins=24):
    classes = ["low", "moderate", "high", "critical"]
    samples = []
    for i in range(n_origins):
        cls = classes[i % 4]
        is_https = 0 if cls == "critical" else 1
        csp_present = 1 if cls in ("low", "moderate") else 0
        hsts_present = 1 if cls in ("low", "moderate") else 0
        samples.append(
            TrainSample(
                originId=f"origin-{i}",
                label=cls,
                features={
                    "schemaVersion": FEATURE_SCHEMA_VERSION,
                    "isHttps": is_https,
                    "hasPermanentHttpsRedirect": is_https,
                    "cspPresent": csp_present,
                    "cspEnforced": csp_present,
                    "cspHasDefaultSrc": 1 if cls == "low" else 0,
                    "cspHasObjectSrc": 1 if cls == "low" else 0,
                    "cspHasBaseUri": 1 if cls == "low" else 0,
                    "cspHasFrameAncestors": 1 if cls == "low" else 0,
                    "hstsPresent": hsts_present,
                    "hstsValidOverHttps": hsts_present,
                    "hstsMaxAge": 31536000 if cls == "low" else 0,
                    "xctoNoSniff": 1 if cls == "low" else 0,
                },
            )
        )
    return samples


def test_origin_grouped_split_has_zero_overlap():
    samples = make_dummy_dataset(30)
    train, val, test, split_hash = origin_grouped_split(samples)
    train_origins = {s.originId for s in train}
    val_origins = {s.originId for s in val}
    test_origins = {s.originId for s in test}

    assert len(train_origins & val_origins) == 0
    assert len(train_origins & test_origins) == 0
    assert len(val_origins & test_origins) == 0
    assert len(split_hash) == 12


def test_train_and_predict_pipeline(tmp_path, monkeypatch):
    import app.pipeline as pl

    monkeypatch.setattr(pl, "ARTIFACTS_DIR", str(tmp_path))
    monkeypatch.setattr(pl, "MODEL_BUNDLE_PATH", str(tmp_path / "bundle.joblib"))
    monkeypatch.setattr(pl, "ABNN_PATH", str(tmp_path / "abnn.pt"))

    samples = make_dummy_dataset(28)
    result = train_and_evaluate(samples, {"abnn_epochs": 5, "rf_estimators": 20, "xgb_estimators": 20})
    assert len(result["runs"]) == 4

    pred = predict_from_bundle(samples[0].features)
    assert pred is not None
    assert len(pred["predictions"]) == 4
    for p in pred["predictions"]:
        assert p["predictedClass"] in ("low", "moderate", "high", "critical")
