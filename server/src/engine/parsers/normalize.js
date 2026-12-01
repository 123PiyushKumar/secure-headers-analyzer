/**
 * Normalizes raw HTTP headers (from Fetch/Undici/Node or user samples)
 * into lowercase keys with string values and tracks duplicates.
 */
function normalizeHeaders(rawHeaders = {}) {
  const normalized = {};
  const duplicates = {};

  if (!rawHeaders || typeof rawHeaders !== 'object') {
    return { headers: normalized, duplicates };
  }

  for (const [rawKey, rawVal] of Object.entries(rawHeaders)) {
    if (!rawKey) continue;
    const key = String(rawKey).trim().toLowerCase();
    const values = Array.isArray(rawVal)
      ? rawVal.map((v) => String(v).trim()).filter(Boolean)
      : [String(rawVal ?? '').trim()].filter(Boolean);

    if (values.length === 0) continue;

    if (normalized[key]) {
      duplicates[key] = duplicates[key] || [normalized[key]];
      duplicates[key].push(...values);
      normalized[key] = `${normalized[key]}, ${values.join(', ')}`;
    } else if (values.length > 1) {
      duplicates[key] = values;
      normalized[key] = values.join(', ');
    } else {
      normalized[key] = values[0];
    }
  }

  return { headers: normalized, duplicates };
}

module.exports = { normalizeHeaders };
