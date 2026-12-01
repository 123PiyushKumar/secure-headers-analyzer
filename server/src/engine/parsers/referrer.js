const STRICT_POLICIES = new Set([
  'strict-origin-when-cross-origin',
  'same-origin',
  'no-referrer',
  'strict-origin'
]);

const MODERATE_POLICIES = new Set(['origin', 'origin-when-cross-origin']);
const UNSAFE_POLICIES = new Set(['unsafe-url', 'no-referrer-when-downgrade']);
const ALL_KNOWN = new Set([...STRICT_POLICIES, ...MODERATE_POLICIES, ...UNSAFE_POLICIES]);

/**
 * Parses Referrer-Policy header.
 * Per spec, when multiple comma-separated tokens exist, the last recognized token wins.
 */
function parseReferrerPolicy(headers = {}) {
  const raw = headers['referrer-policy'] || null;
  if (!raw) {
    return {
      present: false,
      raw: null,
      effectivePolicy: null,
      tier: 'missing'
    };
  }

  const tokens = String(raw)
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);

  let effectivePolicy = null;
  for (const token of tokens) {
    if (ALL_KNOWN.has(token)) {
      effectivePolicy = token;
    }
  }

  let tier = 'invalid';
  if (effectivePolicy) {
    if (STRICT_POLICIES.has(effectivePolicy)) tier = 'strict';
    else if (MODERATE_POLICIES.has(effectivePolicy)) tier = 'moderate';
    else if (UNSAFE_POLICIES.has(effectivePolicy)) tier = 'unsafe';
  }

  return {
    present: true,
    raw,
    effectivePolicy,
    tier
  };
}

module.exports = { parseReferrerPolicy };
