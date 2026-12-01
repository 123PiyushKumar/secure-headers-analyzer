# HeaderGuard Blind Labeling Guideline

To prevent circularity ("ML only learns the rules"), human labelers **must not** see RBSA scores, risk indices, or rule-engine findings during annotation.

## What Labelers See
- Target category (if known) and protocol (`https` / `http`)
- Raw normalized HTTP response headers and redirect status
- Multi-page consistency summary (when available)

## Risk Class Definitions
- **Low:** Strong defense-in-depth (`CSP` without unsafe directives, `HSTS` >= 1 year with `includeSubDomains`, `nosniff`, clickjacking protection, safe `Referrer-Policy`).
- **Moderate:** HTTPS + HSTS enforced, partial header coverage or minor weaknesses (e.g., missing `Permissions-Policy`, weak `Referrer-Policy`, or `CSP` missing `object-src`/`base-uri`).
- **High:** Major gaps leaving XSS, clickjacking, or downgrade exposure (e.g., missing `CSP` or `CSP` with `'unsafe-inline'`/`'unsafe-eval'`/`*`, missing `HSTS`, or missing HTTP->HTTPS redirect).
- **Critical:** Served over unencrypted HTTP or severe absence of foundational security headers across sensitive/login surfaces.

## Quality Protocol
1. Double-label at least a subset of scans independently.
2. Measure inter-rater agreement using **Cohen's kappa ($\kappa$)**.
3. Adjudicate disagreements in a review pass (`adjudicated = true`) before freezing the origin-grouped 70/15/15 train/val/test split.
