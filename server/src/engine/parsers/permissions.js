const SENSITIVE_FEATURES = ['camera', 'microphone', 'geolocation'];

/**
 * Parses Permissions-Policy (or legacy Feature-Policy) header.
 */
function parsePermissionsPolicy(headers = {}) {
  const raw = headers['permissions-policy'] || headers['feature-policy'] || null;
  if (!raw) {
    return {
      present: false,
      raw: null,
      directives: {},
      restrictedFeatures: [],
      sensitiveRestrictedCount: 0,
      isLegacyFeaturePolicy: false
    };
  }

  const isLegacyFeaturePolicy = !headers['permissions-policy'] && Boolean(headers['feature-policy']);
  const directives = {};
  const restrictedFeatures = [];

  const parts = String(raw)
    .split(isLegacyFeaturePolicy ? ';' : ',')
    .map((p) => p.trim())
    .filter(Boolean);

  for (const part of parts) {
    if (isLegacyFeaturePolicy) {
      const [feat, ...rest] = part.split(/\s+/);
      if (!feat) continue;
      const key = feat.toLowerCase();
      const val = rest.join(' ');
      directives[key] = val;
      if (val.includes("'none'") || val.includes("'self'")) {
        restrictedFeatures.push(key);
      }
    } else {
      const eqIdx = part.indexOf('=');
      if (eqIdx === -1) continue;
      const key = part.slice(0, eqIdx).trim().toLowerCase();
      const val = part.slice(eqIdx + 1).trim();
      directives[key] = val;
      if (val === '()' || val === '(self)' || val.includes('()')) {
        restrictedFeatures.push(key);
      }
    }
  }

  const sensitiveRestrictedCount = SENSITIVE_FEATURES.filter((f) =>
    restrictedFeatures.includes(f)
  ).length;

  return {
    present: true,
    raw,
    directives,
    restrictedFeatures,
    sensitiveRestrictedCount,
    isLegacyFeaturePolicy
  };
}

module.exports = { parsePermissionsPolicy };
