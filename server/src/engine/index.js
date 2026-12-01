const { normalizeHeaders } = require('./parsers/normalize');
const { parseCSP } = require('./parsers/csp');
const { parseHSTS } = require('./parsers/hsts');
const { parseXFO } = require('./parsers/xfo');
const { parseXCTO } = require('./parsers/xcto');
const { parseReferrerPolicy } = require('./parsers/referrer');
const { parsePermissionsPolicy } = require('./parsers/permissions');
const { parseCOOP } = require('./parsers/coop');
const { parseCORP } = require('./parsers/corp');
const { computeRBSA } = require('./scoring');
const { generateFindings } = require('./remediation');
const { extractFeatures } = require('./features');

const SCANNER_VERSION = '1.2.0';

/**
 * Pure analysis engine: parses normalized headers, runs RBSA scoring, generates findings & ML features.
 */
function analyzeHeaders(rawHeaders, context = {}) {
  const { isHttps = true } = context;
  const { headers, duplicates } = normalizeHeaders(rawHeaders);

  const csp = parseCSP(headers);
  const hsts = parseHSTS(headers, { isHttps });
  const xfo = parseXFO(headers, csp);
  const xcto = parseXCTO(headers);
  const referrer = parseReferrerPolicy(headers);
  const permissions = parsePermissionsPolicy(headers);
  const coop = parseCOOP(headers);
  const corp = parseCORP(headers);

  const parsed = {
    csp,
    hsts,
    xfo,
    xcto,
    referrer,
    permissions,
    coop,
    corp,
    duplicates
  };

  const rbsa = computeRBSA(parsed, context);
  const findings = generateFindings(parsed, rbsa.headerScores, context);
  const features = extractFeatures(parsed, context);

  return {
    scannerVersion: SCANNER_VERSION,
    rulesVersion: rbsa.rulesVersion,
    headersRaw: headers,
    parsed,
    headerScores: rbsa.headerScores,
    score: rbsa.score,
    riskIndex: rbsa.riskIndex,
    riskClass: rbsa.riskClass,
    overrideReasons: rbsa.overrideReasons,
    rbsaPrediction: {
      modelName: 'rbsa',
      modelVersion: rbsa.rulesVersion,
      classProbs: rbsa.classProbs,
      predictedClass: rbsa.riskClass,
      explanation: rbsa.overrideReasons.length
        ? rbsa.overrideReasons.join(' ')
        : `Weighted RBSA score ${rbsa.score}/100 (Risk Index ${rbsa.riskIndex})`
    },
    findings,
    features
  };
}

module.exports = {
  SCANNER_VERSION,
  analyzeHeaders
};
