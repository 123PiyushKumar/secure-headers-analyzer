from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field

FEATURE_SCHEMA_VERSION = "features-1.0.0"

CLASSES = ["low", "moderate", "high", "critical"]

FEATURE_COLUMNS = [
    "isHttps",
    "hasPermanentHttpsRedirect",
    "hasTemporaryHttpsRedirect",
    "redirectCount",
    "hasLoginForm",
    "consistency",
    "cspPresent",
    "cspEnforced",
    "cspReportOnlyOnly",
    "cspDirectiveCount",
    "cspHasDefaultSrc",
    "cspHasObjectSrc",
    "cspHasBaseUri",
    "cspHasFrameAncestors",
    "cspHasUnsafeInline",
    "cspHasUnsafeEval",
    "cspHasWildcard",
    "cspHasNonceOrHash",
    "hstsPresent",
    "hstsValidOverHttps",
    "hstsMaxAge",
    "hstsIncludeSubDomains",
    "hstsPreload",
    "xfoPresent",
    "xfoValid",
    "xfoObsoleteAllowFrom",
    "xctoNoSniff",
    "referrerPresent",
    "referrerStrict",
    "referrerModerate",
    "referrerUnsafe",
    "permissionsPresent",
    "permissionsRestrictedCount",
    "permissionsSensitiveCount",
    "coopSafe",
    "corpSafe",
]


class PredictRequest(BaseModel):
    features: Dict[str, Any]


class TrainSample(BaseModel):
    originId: str
    features: Dict[str, Any]
    label: str


class TrainRequest(BaseModel):
    dataset: List[TrainSample]
    params: Optional[Dict[str, Any]] = Field(default_factory=dict)
