const RULES_VERSION = 'rbsa-1.0.0';

const CHECK_WEIGHTS = {
  csp: 25,
  hsts: 20,
  httpsRedirect: 13,
  xfo: 8,
  xcto: 8,
  referrer: 8,
  permissions: 8,
  coop: 5,
  corp: 5
};

const HEADER_LABELS = {
  csp: 'Content-Security-Policy',
  hsts: 'Strict-Transport-Security',
  httpsRedirect: 'HTTP to HTTPS Redirect',
  xfo: 'X-Frame-Options / frame-ancestors',
  xcto: 'X-Content-Type-Options',
  referrer: 'Referrer-Policy',
  permissions: 'Permissions-Policy',
  coop: 'Cross-Origin-Opener-Policy',
  corp: 'Cross-Origin-Resource-Policy'
};

const RISK_BANDS = [
  { name: 'low', minRisk: 0, maxRisk: 24 },
  { name: 'moderate', minRisk: 25, maxRisk: 49 },
  { name: 'high', minRisk: 50, maxRisk: 74 },
  { name: 'critical', minRisk: 75, maxRisk: 100 }
];

const SIX_MONTHS_SECONDS = 15552000; // 180 days
const ONE_YEAR_SECONDS = 31536000; // 365 days

module.exports = {
  RULES_VERSION,
  CHECK_WEIGHTS,
  HEADER_LABELS,
  RISK_BANDS,
  SIX_MONTHS_SECONDS,
  ONE_YEAR_SECONDS
};
