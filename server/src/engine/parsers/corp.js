/**
 * Parses Cross-Origin-Resource-Policy header.
 */
function parseCORP(headers = {}) {
  const raw = headers['cross-origin-resource-policy'] || null;
  if (!raw) {
    return {
      present: false,
      raw: null,
      value: null,
      isSafe: false
    };
  }

  const value = String(raw).trim().toLowerCase();
  const isSafe = value === 'same-origin' || value === 'same-site';

  return {
    present: true,
    raw,
    value,
    isSafe
  };
}

module.exports = { parseCORP };
