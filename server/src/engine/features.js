const FEATURE_SCHEMA_VERSION = 'features-1.0.0';

/**
 * Extracts a deterministic numeric/boolean feature vector for Phase 3 ML models (RF, XGBoost, ABNN).
 * Strictly derived from raw headers and connection metadata without leaking RBSA rule scores.
 */
function extractFeatures(parsed, context = {}) {
  const {
    isHttps = true,
    httpsRedirectInfo = {},
    redirectCount = 0,
    consistency = 1.0,
    hasLoginForm = false
  } = context;

  return {
    schemaVersion: FEATURE_SCHEMA_VERSION,
    isHttps: isHttps ? 1 : 0,
    hasPermanentHttpsRedirect: httpsRedirectInfo.status === 'permanent' ? 1 : 0,
    hasTemporaryHttpsRedirect: httpsRedirectInfo.status === 'temporary' ? 1 : 0,
    redirectCount,
    hasLoginForm: hasLoginForm ? 1 : 0,
    consistency: Number(consistency ?? 1.0),

    // CSP raw structural features
    cspPresent: parsed.csp.present ? 1 : 0,
    cspEnforced: parsed.csp.enforced ? 1 : 0,
    cspReportOnlyOnly: parsed.csp.reportOnly ? 1 : 0,
    cspDirectiveCount: parsed.csp.directiveCount || 0,
    cspHasDefaultSrc: parsed.csp.hasDefaultSrc ? 1 : 0,
    cspHasObjectSrc: parsed.csp.hasObjectSrc ? 1 : 0,
    cspHasBaseUri: parsed.csp.hasBaseUri ? 1 : 0,
    cspHasFrameAncestors: parsed.csp.hasFrameAncestors ? 1 : 0,
    cspHasUnsafeInline: parsed.csp.hasUnsafeInline ? 1 : 0,
    cspHasUnsafeEval: parsed.csp.hasUnsafeEval ? 1 : 0,
    cspHasWildcard: parsed.csp.hasWildcard ? 1 : 0,
    cspHasNonceOrHash: parsed.csp.hasNonceOrHash ? 1 : 0,

    // HSTS features
    hstsPresent: parsed.hsts.present ? 1 : 0,
    hstsValidOverHttps: parsed.hsts.validOverHttps ? 1 : 0,
    hstsMaxAge: parsed.hsts.maxAge || 0,
    hstsIncludeSubDomains: parsed.hsts.includeSubDomains ? 1 : 0,
    hstsPreload: parsed.hsts.preload ? 1 : 0,

    // Clickjacking / Content-Type / Referrer / Permissions / Cross-Origin
    xfoPresent: parsed.xfo.present ? 1 : 0,
    xfoValid: parsed.xfo.valid ? 1 : 0,
    xfoObsoleteAllowFrom: parsed.xfo.obsoleteAllowFrom ? 1 : 0,
    xctoNoSniff: parsed.xcto.isNoSniff ? 1 : 0,
    referrerPresent: parsed.referrer.present ? 1 : 0,
    referrerStrict: parsed.referrer.tier === 'strict' ? 1 : 0,
    referrerModerate: parsed.referrer.tier === 'moderate' ? 1 : 0,
    referrerUnsafe: parsed.referrer.tier === 'unsafe' ? 1 : 0,
    permissionsPresent: parsed.permissions.present ? 1 : 0,
    permissionsRestrictedCount: parsed.permissions.restrictedFeatures?.length || 0,
    permissionsSensitiveCount: parsed.permissions.sensitiveRestrictedCount || 0,
    coopSafe: parsed.coop.isSafe ? 1 : 0,
    corpSafe: parsed.corp.isSafe ? 1 : 0
  };
}

module.exports = {
  FEATURE_SCHEMA_VERSION,
  extractFeatures
};
