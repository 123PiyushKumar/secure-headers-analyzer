/**
 * Parses X-Frame-Options header and cross-checks CSP frame-ancestors.
 */
function parseXFO(headers = {}, cspParsed = null) {
  const raw = headers['x-frame-options'] || null;
  const hasCspFrameAncestors = Boolean(cspParsed && cspParsed.enforced && cspParsed.hasFrameAncestors);

  if (!raw) {
    return {
      present: false,
      raw: null,
      directive: null,
      valid: false,
      obsoleteAllowFrom: false,
      conflictingDuplicates: false,
      coveredByCsp: hasCspFrameAncestors,
      frameAncestors: cspParsed?.frameAncestors || null
    };
  }

  const parts = String(raw)
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);

  const upperParts = parts.map((p) => p.toUpperCase());
  const uniqueUpper = [...new Set(upperParts)];
  const conflictingDuplicates = uniqueUpper.length > 1;

  const first = upperParts[0] || '';
  const isDeny = first === 'DENY';
  const isSameOrigin = first === 'SAMEORIGIN';
  const isAllowFrom = first.startsWith('ALLOW-FROM ');

  return {
    present: true,
    raw,
    directive: first,
    valid: (isDeny || isSameOrigin) && !conflictingDuplicates,
    obsoleteAllowFrom: isAllowFrom,
    conflictingDuplicates,
    coveredByCsp: hasCspFrameAncestors,
    frameAncestors: cspParsed?.frameAncestors || null
  };
}

module.exports = { parseXFO };
