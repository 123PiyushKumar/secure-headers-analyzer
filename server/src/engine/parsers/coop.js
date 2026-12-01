/**
 * Parses Cross-Origin-Opener-Policy header.
 */
function parseCOOP(headers = {}) {
  const raw = headers['cross-origin-opener-policy'] || null;
  if (!raw) {
    return {
      present: false,
      raw: null,
      value: null,
      isSafe: false
    };
  }

  const value = String(raw).split(';')[0].trim().toLowerCase();
  const isSafe = value === 'same-origin' || value === 'same-origin-allow-popups';

  return {
    present: true,
    raw,
    value,
    isSafe
  };
}

module.exports = { parseCOOP };
