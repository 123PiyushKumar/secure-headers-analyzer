/**
 * Deep, deterministic analyzer for Strict-Transport-Security (HSTS).
 *
 * The parser preserves the legacy fields consumed by RBSA and ML while adding
 * directive diagnostics and a header-only preload readiness assessment. It
 * cannot verify certificate validity, all subdomains, or preload-list status.
 */

const SIX_MONTHS_SECONDS = 15552000;
const ONE_YEAR_SECONDS = 31536000;

const ISSUE_META = {
  HSTS_SENT_OVER_HTTP: {
    severity: 'high',
    title: 'HSTS was received over HTTP and will be ignored',
    recommendation: 'Serve the site over HTTPS and send Strict-Transport-Security on HTTPS responses. Browsers ignore HSTS received over insecure HTTP connections.'
  },
  HSTS_MISSING_MAX_AGE: {
    severity: 'high',
    title: 'The max-age directive is missing or invalid',
    recommendation: 'Add a valid max-age directive expressed as a non-negative number of seconds.'
  },
  HSTS_ZERO_MAX_AGE: {
    severity: 'high',
    title: 'max-age=0 disables the stored HSTS policy',
    recommendation: 'If HSTS is intended to remain active, use a positive max-age. Use max-age=0 only when deliberately removing an existing policy.'
  },
  HSTS_SHORT_MAX_AGE: {
    severity: 'medium',
    title: 'HSTS max-age is shorter than six months',
    recommendation: 'Consider increasing max-age to at least 15552000 seconds (180 days), after confirming HTTPS is reliable.'
  },
  HSTS_MAX_AGE_UNDER_ONE_YEAR: {
    severity: 'low',
    title: 'HSTS max-age is shorter than one year',
    recommendation: 'For stronger persistence, consider max-age=31536000 (one year) or longer after validating the deployment.'
  },
  HSTS_INCLUDE_SUBDOMAINS_MISSING: {
    severity: 'medium',
    title: 'includeSubDomains is not configured',
    recommendation: 'Consider includeSubDomains only after confirming every relevant subdomain supports HTTPS. This setting affects all subdomains of the host.'
  },
  HSTS_DUPLICATE_DIRECTIVE: {
    severity: 'medium',
    title: 'An HSTS directive is repeated',
    recommendation: 'Remove duplicate directives and keep one unambiguous value for each HSTS directive.'
  },
  HSTS_UNKNOWN_DIRECTIVE: {
    severity: 'info',
    title: 'An unrecognized HSTS extension directive was found',
    recommendation: 'Check the directive spelling. Browsers ignore HSTS directives they do not recognize.'
  },
  HSTS_INVALID_DIRECTIVE: {
    severity: 'medium',
    title: 'An HSTS directive has an invalid value or syntax',
    recommendation: 'Use max-age=<seconds>, includeSubDomains, and preload as standalone directives. Remove malformed or unsupported syntax.'
  },
  HSTS_PRELOAD_REQUIREMENTS_UNMET: {
    severity: 'medium',
    title: 'The preload directive is present but header requirements are not met',
    recommendation: 'For header-level preload readiness, use HTTPS, max-age of at least 31536000 seconds, and includeSubDomains. Also verify certificate validity, HTTPS availability for every subdomain, and redirect behavior before requesting preload-list inclusion.'
  }
};

function addIssue(issues, code, details = {}) {
  const meta = ISSUE_META[code];
  if (!meta) return;
  issues.push({ code, severity: meta.severity, title: meta.title, recommendation: meta.recommendation, ...details });
}

function emptyResult(isHttps) {
  return {
    present: false,
    raw: null,
    validOverHttps: false,
    sentOverHttpOnly: false,
    ignoredOnHttp: false,
    maxAge: null,
    maxAgeDays: null,
    maxAgeCategory: 'missing',
    includeSubDomains: false,
    preload: false,
    malformed: false,
    directives: {},
    duplicateDirectives: [],
    unknownDirectives: [],
    invalidDirectives: [],
    issues: [],
    issueSummary: { total: 0, high: 0, medium: 0, low: 0, info: 0 },
    preloadReadiness: {
      status: 'not-applicable',
      headerRequirementsMet: false,
      requirements: { servedOverHttps: Boolean(isHttps), maxAgeAtLeastOneYear: false, includeSubDomains: false, preloadDirective: false },
      limitations: ['No HSTS header was returned.']
    }
  };
}

function summarizeIssues(issues) {
  return issues.reduce((summary, issue) => {
    summary.total += 1;
    if (Object.prototype.hasOwnProperty.call(summary, issue.severity)) summary[issue.severity] += 1;
    return summary;
  }, { total: 0, high: 0, medium: 0, low: 0, info: 0 });
}

function parseHSTS(headers = {}, { isHttps = true } = {}) {
  const raw = headers['strict-transport-security'] || null;
  if (!raw) return emptyResult(isHttps);

  const tokens = String(raw).split(';').map((token) => token.trim()).filter(Boolean);
  const directives = {};
  const duplicateDirectives = [];
  const unknownDirectives = [];
  const invalidDirectives = [];
  const issues = [];
  let maxAge = null;
  let maxAgeSeen = false;
  let includeSubDomains = false;
  let preload = false;
  let malformed = false;

  for (const token of tokens) {
    const separator = token.indexOf('=');
    const name = (separator === -1 ? token : token.slice(0, separator)).trim().toLowerCase();
    const value = separator === -1 ? null : token.slice(separator + 1).trim();

    if (!name) {
      malformed = true;
      invalidDirectives.push(token);
      addIssue(issues, 'HSTS_INVALID_DIRECTIVE', { evidence: token });
      continue;
    }

    if (Object.prototype.hasOwnProperty.call(directives, name)) {
      duplicateDirectives.push(name);
      addIssue(issues, 'HSTS_DUPLICATE_DIRECTIVE', { directive: name, evidence: token });
    } else {
      directives[name] = value;
    }

    if (name === 'max-age') {
      if (maxAgeSeen) continue; // RFC 6797: the first max-age occurrence is processed.
      maxAgeSeen = true;
      if (value === null || !/^\d+$/.test(value) || !Number.isSafeInteger(Number(value))) {
        malformed = true;
        invalidDirectives.push(token);
        addIssue(issues, 'HSTS_MISSING_MAX_AGE', { evidence: token });
      } else {
        maxAge = Number(value);
      }
      continue;
    }

    if (name === 'includesubdomains') {
      if (value !== null) {
        malformed = true;
        invalidDirectives.push(token);
        addIssue(issues, 'HSTS_INVALID_DIRECTIVE', { directive: name, evidence: token });
      } else {
        includeSubDomains = true;
      }
      continue;
    }

    if (name === 'preload') {
      if (value !== null) {
        malformed = true;
        invalidDirectives.push(token);
        addIssue(issues, 'HSTS_INVALID_DIRECTIVE', { directive: name, evidence: token });
      } else {
        preload = true;
      }
      continue;
    }

    unknownDirectives.push(name);
    addIssue(issues, 'HSTS_UNKNOWN_DIRECTIVE', { directive: name, evidence: token });
  }

  if (!maxAgeSeen) {
    malformed = true;
    addIssue(issues, 'HSTS_MISSING_MAX_AGE');
  }

  const sentOverHttpOnly = !isHttps;
  if (sentOverHttpOnly) addIssue(issues, 'HSTS_SENT_OVER_HTTP');

  if (maxAge === 0) addIssue(issues, 'HSTS_ZERO_MAX_AGE');
  else if (maxAge !== null && maxAge < SIX_MONTHS_SECONDS) {
    addIssue(issues, 'HSTS_SHORT_MAX_AGE', { evidence: `max-age=${maxAge}` });
  } else if (maxAge !== null && maxAge < ONE_YEAR_SECONDS) {
    addIssue(issues, 'HSTS_MAX_AGE_UNDER_ONE_YEAR', { evidence: `max-age=${maxAge}` });
  }

  if (!includeSubDomains) addIssue(issues, 'HSTS_INCLUDE_SUBDOMAINS_MISSING');

  const validOverHttps = Boolean(isHttps && !malformed && maxAge !== null && maxAge > 0);
  const maxAgeCategory = maxAge === null
    ? 'invalid'
    : maxAge === 0
      ? 'disabled'
      : maxAge < SIX_MONTHS_SECONDS
        ? 'short'
        : maxAge < ONE_YEAR_SECONDS
          ? 'moderate'
          : 'long';
  const requirements = {
    servedOverHttps: Boolean(isHttps),
    maxAgeAtLeastOneYear: maxAge !== null && maxAge >= ONE_YEAR_SECONDS,
    includeSubDomains,
    preloadDirective: preload
  };
  const headerRequirementsMet = Boolean(
    requirements.servedOverHttps && requirements.maxAgeAtLeastOneYear && includeSubDomains && preload && !malformed
  );
  const preloadReadiness = {
    status: headerRequirementsMet ? 'header-ready' : 'not-ready',
    headerRequirementsMet,
    requirements,
    limitations: [
      'This checks header-level prerequisites only; it does not submit the domain to a preload list.',
      'Certificate validity, HTTPS support for every subdomain, and HTTP-to-HTTPS redirect behavior must be verified separately.'
    ]
  };

  if (preload && !headerRequirementsMet) {
    addIssue(issues, 'HSTS_PRELOAD_REQUIREMENTS_UNMET', { evidence: String(raw) });
  }

  const result = {
    present: true,
    raw: String(raw),
    validOverHttps,
    sentOverHttpOnly,
    ignoredOnHttp: sentOverHttpOnly,
    maxAge,
    maxAgeDays: maxAge === null ? null : Math.floor(maxAge / 86400),
    maxAgeCategory,
    includeSubDomains,
    preload,
    malformed,
    directives,
    duplicateDirectives,
    unknownDirectives,
    invalidDirectives,
    issues,
    issueSummary: summarizeIssues(issues),
    preloadReadiness
  };

  return result;
}

module.exports = { parseHSTS, SIX_MONTHS_SECONDS, ONE_YEAR_SECONDS };
