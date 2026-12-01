const {
  RULES_VERSION,
  CHECK_WEIGHTS,
  RISK_BANDS,
  SIX_MONTHS_SECONDS,
  ONE_YEAR_SECONDS
} = require('./rules/rules.config');

const RISK_ORDER = ['low', 'moderate', 'high', 'critical'];

function maxRisk(a, b) {
  return RISK_ORDER.indexOf(a) >= RISK_ORDER.indexOf(b) ? a : b;
}

function scoreCSP(csp) {
  if (!csp || !csp.present) return 0;
  if (csp.reportOnly && !csp.enforced) return 0.3;
  if (csp.hasUnsafeInline || csp.hasUnsafeEval || csp.hasWildcard) return 0.3;
  if (!csp.hasObjectSrc || !csp.hasBaseUri || !csp.hasFrameAncestors) return 0.6;
  if (csp.hasDefaultSrc && !csp.hasUnsafeInline && !csp.hasUnsafeEval && !csp.hasWildcard) {
    return 1.0;
  }
  return 0.6;
}

function scoreHSTS(hsts, isHttps) {
  if (!isHttps || !hsts || !hsts.present || hsts.malformed || !hsts.validOverHttps) return 0;
  if (hsts.maxAge < SIX_MONTHS_SECONDS) return 0.4;
  if (hsts.maxAge < ONE_YEAR_SECONDS) return 0.7;
  if (hsts.includeSubDomains) return 1.0;
  return 0.85;
}

function scoreHttpsRedirect(httpsRedirectInfo) {
  if (!httpsRedirectInfo) return 0;
  if (httpsRedirectInfo.status === 'permanent') return 1.0;
  if (httpsRedirectInfo.status === 'temporary') return 0.5;
  if (httpsRedirectInfo.isHttps && httpsRedirectInfo.status === 'https_direct') return 1.0;
  return 0;
}

function scoreXFO(xfo) {
  if (!xfo) return 0;
  if (xfo.coveredByCsp && !xfo.conflictingDuplicates) return 1.0;
  if (!xfo.present) return 0;
  if (xfo.obsoleteAllowFrom) return 0.5;
  if (xfo.valid) return 1.0;
  return 0;
}

function scoreXCTO(xcto) {
  if (!xcto || !xcto.present) return 0;
  return xcto.isNoSniff ? 1.0 : 0;
}

function scoreReferrer(referrer) {
  if (!referrer || !referrer.present) return 0;
  if (referrer.tier === 'strict') return 1.0;
  if (referrer.tier === 'moderate') return 0.7;
  return 0;
}

function scorePermissions(permissions) {
  if (!permissions || !permissions.present) return 0;
  if (permissions.sensitiveRestrictedCount >= 3 || permissions.restrictedFeatures.length >= 4) {
    return 1.0;
  }
  if (permissions.restrictedFeatures.length >= 1) return 0.5;
  return 0.5;
}

function scoreCOOP(coop, applicable = true) {
  if (!applicable) return null;
  if (!coop || !coop.present) return 0;
  return coop.isSafe ? 1.0 : 0;
}

function scoreCORP(corp, applicable = true) {
  if (!applicable) return null;
  if (!corp || !corp.present) return 0;
  return corp.isSafe ? 1.0 : 0;
}

function classifyRiskIndex(riskIndex) {
  for (const band of RISK_BANDS) {
    if (riskIndex >= band.minRisk && riskIndex <= band.maxRisk) {
      return band.name;
    }
  }
  return 'critical';
}

function computeRBSA(parsed, context = {}) {
  const {
    isHttps = true,
    httpsRedirectInfo = { status: isHttps ? 'https_direct' : 'none', isHttps },
    applicability = {},
    hasLoginForm = false
  } = context;

  const coopApplicable = applicability.coop !== false;
  const corpApplicable = applicability.corp !== false;

  const headerScores = {
    csp: scoreCSP(parsed.csp),
    hsts: scoreHSTS(parsed.hsts, isHttps),
    httpsRedirect: scoreHttpsRedirect(httpsRedirectInfo),
    xfo: scoreXFO(parsed.xfo),
    xcto: scoreXCTO(parsed.xcto),
    referrer: scoreReferrer(parsed.referrer),
    permissions: scorePermissions(parsed.permissions),
    coop: scoreCOOP(parsed.coop, coopApplicable),
    corp: scoreCORP(parsed.corp, corpApplicable)
  };

  let weightedSum = 0;
  let totalWeight = 0;

  for (const [key, weight] of Object.entries(CHECK_WEIGHTS)) {
    const q = headerScores[key];
    if (q === null || q === undefined) continue; // N/A control excluded from denominator
    weightedSum += weight * q;
    totalWeight += weight;
  }

  const score = totalWeight > 0 ? Math.round((100 * weightedSum) / totalWeight) : 0;
  const riskIndex = 100 - score;
  let riskClass = classifyRiskIndex(riskIndex);

  const overrideReasons = [];
  if (!isHttps) {
    riskClass = maxRisk(riskClass, 'high');
    overrideReasons.push('Site served over unencrypted HTTP without HTTPS.');
  }
  if (hasLoginForm && headerScores.csp === 0 && headerScores.hsts === 0) {
    riskClass = maxRisk(riskClass, 'high');
    overrideReasons.push('Both CSP and HSTS are missing on a page with a login form.');
  }

  return {
    rulesVersion: RULES_VERSION,
    headerScores,
    score,
    riskIndex,
    riskClass,
    overrideReasons,
    classProbs: buildRbsaProbs(riskClass)
  };
}

function buildRbsaProbs(riskClass) {
  const base = { low: 0.05, moderate: 0.05, high: 0.05, critical: 0.05 };
  base[riskClass] = 0.85;
  return base;
}

module.exports = {
  computeRBSA,
  classifyRiskIndex,
  scoreCSP,
  scoreHSTS,
  scoreHttpsRedirect,
  scoreXFO,
  scoreXCTO,
  scoreReferrer,
  scorePermissions,
  scoreCOOP,
  scoreCORP
};
