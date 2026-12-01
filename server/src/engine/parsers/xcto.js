/**
 * Parses X-Content-Type-Options header.
 */
function parseXCTO(headers = {}) {
  const raw = headers['x-content-type-options'] || null;
  if (!raw) {
    return {
      present: false,
      raw: null,
      value: null,
      isNoSniff: false
    };
  }

  const tokens = String(raw)
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);

  const isNoSniff = tokens.length > 0 && tokens.every((t) => t === 'nosniff');

  return {
    present: true,
    raw,
    value: tokens[0] || null,
    isNoSniff
  };
}

module.exports = { parseXCTO };
