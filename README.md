# HeaderGuard: HTTP Security Header Analyzer (H-HSHAF)

HeaderGuard is a full-stack MERN + Python ML platform implementing the **H-HSHAF** (Hybrid HTTP Security Header Analysis Framework). Users submit a URL (with explicit authorization confirmation); HeaderGuard safely fetches HTTP response headers via an SSRF-guarded BullMQ worker, evaluates 9 security controls using a weighted Rule-Based Security Analyzer (RBSA), performs deep CSP and HSTS diagnostics (including CSP source-policy weaknesses, HSTS duration and directive validation, duplicate directives, and header-level preload readiness), computes a 0–100 security score and risk classification (`low`, `moderate`, `high`, `critical`), generates ranked findings with raw evidence, and provides copy-paste server remediation snippets for Nginx, Apache, IIS, and Express (Helmet) alongside PDF/JSON report exports.

It also includes researcher workflows for batch CSV scanning, site-wide multi-page consistency checks, blind double-labeling with Cohen's kappa agreement reporting, anonymized dataset export, and a FastAPI ML service supporting Random Forest, XGBoost, PyTorch Attention-Based Neural Network (ABNN), hybrid fusion, and SHAP explanations.

> **Disclaimer:** A security header score evaluates HTTP response header posture only and is **not** a complete web application security assessment or penetration test.

## Architecture

- `client/` — React 18, Vite, React Router, Tailwind CSS, TanStack React Query, Axios, Recharts
- `server/` — Node 20, Express, Mongoose, JWT + bcrypt, Zod, Helmet, BullMQ + Redis, PDFKit, SSRF-guarded scanner, pure JS analysis engine, Jest + Supertest
- `ml-service/` — Python 3.11, FastAPI, scikit-learn (Random Forest), XGBoost, PyTorch (ABNN), Hybrid Fusion, SHAP, MLflow
- `docs/` — Rules catalog, labeling guideline, and responsible scanning ethics policy

## Quick Start (Docker Compose)

```bash
cp .env.example .env
docker compose up --build
```

Services:
- Frontend: `http://localhost:5173`
- API: `http://localhost:5000/api/health`
- ML Service: `http://localhost:8000/health`

## Local Development (Without Docker)

1. Start MongoDB (`27017`) and Redis (`6379`).
2. Server & Worker:
   ```bash
   cd server
   npm install
   npm test
   npm run dev        # API on :5000
   npm run worker     # BullMQ scanner worker
   ```
3. Frontend:
   ```bash
   cd client
   npm install
   npm run dev        # Vite on :5173
   ```
4. ML Service:
   ```bash
   cd ml-service
   python -m venv .venv
   # activate .venv
   pip install -r requirements.txt
   uvicorn app.main:app --reload --port 8000
   ```
