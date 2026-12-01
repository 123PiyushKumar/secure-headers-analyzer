# HeaderGuard Rules Catalog (RBSA v1.0.0)

The Rule-Based Security Analyzer (RBSA) evaluates 9 HTTP security controls. Each applicable check receives a quality score `q in [0, 1]`.

## Scoring Formula

- `S = 100 * sum(w_i * q_i) / sum(w_i)` (across applicable checks)
- `R = 100 - S` (Risk Index)

### Risk Bands

| Risk Index `R` | Risk Class |
|---|---|
| `0 - 24` | `low` |
| `25 - 49` | `moderate` |
| `50 - 74` | `high` |
| `75 - 100` | `critical` |

*Note: Starting weights and thresholds reflect the initial H-HSHAF specification and require empirical validation against labeled origins.*

## Evaluated Controls

| Check | Weight | Quality `q` Rubric |
|---|---|---|
| `Content-Security-Policy` (`csp`) | 25 | `0` missing; `0.3` report-only, `unsafe-inline`, `unsafe-eval`, or wildcard `*`; `0.6` enforced but missing `object-src` / `base-uri` / `frame-ancestors`; `1.0` strict (`default-src`, no `unsafe-*`, nonce/hash or complete hardening) |
| `Strict-Transport-Security` (`hsts`) | 20 | `0` missing or sent over HTTP; `0.4` `max-age < 6 months`; `0.7` `max-age` 6–12 months; `0.85` `max-age >= 1 year` without `includeSubDomains`; `1.0` `max-age >= 1 year` + `includeSubDomains` (bonus `preload` flag recorded) |
| `HTTP -> HTTPS Redirect` (`httpsRedirect`) | 13 | `0` no HTTPS or no redirect; `0.5` temporary redirect (`302`/`307`); `1.0` permanent redirect (`301`/`308`) to HTTPS or direct HTTPS with permanent redirect |
| `X-Frame-Options / frame-ancestors` (`xfo`) | 8 | `0` missing; `0.5` obsolete `ALLOW-FROM`; `1.0` `DENY`, `SAMEORIGIN`, or CSP `frame-ancestors` |
| `X-Content-Type-Options` (`xcto`) | 8 | `0` missing or invalid; `1.0` `nosniff` |
| `Referrer-Policy` (`referrer`) | 8 | `0` missing, `unsafe-url`, or `no-referrer-when-downgrade`; `0.7` `origin` / `origin-when-cross-origin`; `1.0` `strict-origin-when-cross-origin`, `same-origin`, `strict-origin`, `no-referrer` |
| `Permissions-Policy` (`permissions`) | 8 | `0` missing; `0.5` present with limited restrictions; `1.0` restricts sensitive APIs (`camera`, `microphone`, `geolocation`, etc.) |
| `Cross-Origin-Opener-Policy` (`coop`) | 5 | `0` missing; `1.0` `same-origin` (or `same-origin-allow-popups` where applicable); supports `N/A` |
| `Cross-Origin-Resource-Policy` (`corp`) | 5 | `0` missing; `1.0` `same-origin` or `same-site`; supports `N/A` |

## Critical Overrides

1. **HTTP-only site:** Final URL served over `http://` without HTTPS upgrades forces risk class to at least `high`.
2. **Missing CSP + HSTS on login pages:** When both `csp` and `hsts` have `q === 0` and the target is marked/detected as having a login form, risk class is forced to at least `high`.


## Deep CSP Diagnostics (Scanner 1.1.0)

In addition to the RBSA CSP quality score, the scanner now returns directive-level advisory diagnostics for enforced and report-only policies. Diagnostics include:

- Missing `default-src`, script fallback, `object-src`, `base-uri`, or `frame-ancestors`.
- Effective `unsafe-inline` and `unsafe-eval` allowances. A nonce/hash in the same effective source list is considered when determining whether `unsafe-inline` is effective under CSP3 behavior.
- Universal wildcard (`*`), scheme-wide sources (`https:`, `http:`, `data:`, `blob:`, `ws:`, `wss:`), and wildcard subdomain sources.
- Duplicate, unknown, and empty directives.
- Report-only policies that do not enforce restrictions, plus optional mixed-content upgrade guidance.

These diagnostics are returned in `parsed.csp.issues` with severity, evidence, and remediation guidance. They are advisory and do not change the RBSA v1.0.0 score formula or weights. Legacy `hasUnsafeInline` and `hasWildcard` fields remain stable for scoring/model compatibility; `hasEffectiveUnsafeInline` exposes the CSP3-aware result, and `hasUniversalWildcard` distinguishes a literal `*` source.

The analyzer is static: it cannot determine whether every allowed origin is operationally required, nor can it guarantee that a proposed restrictive policy will preserve application behavior. Validate changes in a staging environment before deployment.


## Deep HSTS Diagnostics (Scanner 1.2.0)

In addition to the existing RBSA HSTS quality score, the scanner now returns directive-level diagnostics in `parsed.hsts`. The analyzer checks:

- Whether the header was delivered over HTTPS (HSTS received over HTTP is ignored by browsers).
- `max-age` presence, numeric syntax, zero/disabled state, and six-month / one-year duration bands.
- `includeSubDomains` and `preload` directive presence and syntax.
- Duplicate directives, malformed directives, and unrecognized extension directives.
- Header-level preload readiness: HTTPS delivery, `max-age` of at least one year, `includeSubDomains`, and the `preload` token.

The existing HSTS fields (`present`, `raw`, `validOverHttps`, `maxAge`, `includeSubDomains`, `preload`, and `malformed`) remain available. The existing RBSA scoring formula, weights, and ML feature schema are unchanged. Additional diagnostics are advisory and do not alter the HSTS score.

Preload readiness is deliberately described as a header-only assessment. It does not verify certificate validity, HTTPS support for every subdomain, redirect behavior, or actual inclusion in a browser preload list. Enabling `includeSubDomains` can affect every subdomain, so deployment owners should validate subdomain readiness before applying it.
