const fixes = require('./fixes.json');

const SEVERITY_RANK = { critical: 4, high: 3, medium: 2, low: 1 };

function makeFinding(id, evidence) {
  const tpl = fixes[id];
  if (!tpl) return null;
  return {
    id,
    header: tpl.header,
    severity: tpl.severity,
    title: tpl.title,
    evidence: evidence || '(header missing)',
    why: tpl.why,
    fix: tpl.fix,
    snippets: tpl.snippets
  };
}

function generateFindings(parsed, headerScores, context = {}) {
  const findings = [];
  const { isHttps = true, httpsRedirectInfo = {} } = context;

  // CSP
  if (!parsed.csp.present) {
    findings.push(makeFinding('CSP_MISSING', '(missing)'));
  } else if (parsed.csp.reportOnly && !parsed.csp.enforced) {
    findings.push(makeFinding('CSP_REPORT_ONLY', parsed.csp.raw));
  } else if (parsed.csp.hasUnsafeInline || parsed.csp.hasUnsafeEval || parsed.csp.hasWildcard) {
    findings.push(makeFinding('CSP_UNSAFE_DIRECTIVES', parsed.csp.raw));
  } else if (headerScores.csp < 1) {
    findings.push(makeFinding('CSP_INCOMPLETE', parsed.csp.raw));
  }

  // HSTS
  if (!isHttps || !parsed.hsts.present || parsed.hsts.malformed || !parsed.hsts.validOverHttps) {
    findings.push(
      makeFinding(
        'HSTS_MISSING',
        parsed.hsts.raw ? `${parsed.hsts.raw} (over ${isHttps ? 'HTTPS' : 'HTTP'})` : '(missing)'
      )
    );
  } else if (headerScores.hsts < 1) {
    findings.push(makeFinding('HSTS_WEAK', parsed.hsts.raw));
  }

  // HTTP -> HTTPS redirect
  if (headerScores.httpsRedirect < 1) {
    findings.push(
      makeFinding(
        'HTTPS_REDIRECT_MISSING',
        httpsRedirectInfo.evidence || `Redirect status: ${httpsRedirectInfo.status || 'none'}`
      )
    );
  }

  // XFO
  if (headerScores.xfo === 0) {
    findings.push(makeFinding('XFO_MISSING', parsed.xfo.raw || '(missing)'));
  } else if (headerScores.xfo < 1) {
    findings.push(makeFinding('XFO_OBSOLETE', parsed.xfo.raw));
  }

  // XCTO
  if (headerScores.xcto < 1) {
    findings.push(makeFinding('XCTO_INVALID', parsed.xcto.raw || '(missing)'));
  }

  // Referrer-Policy
  if (headerScores.referrer < 1) {
    findings.push(makeFinding('REFERRER_WEAK', parsed.referrer.raw || '(missing)'));
  }

  // Permissions-Policy
  if (headerScores.permissions < 1) {
    findings.push(makeFinding('PERMISSIONS_MISSING', parsed.permissions.raw || '(missing)'));
  }

  // COOP
  if (headerScores.coop !== null && headerScores.coop < 1) {
    findings.push(makeFinding('COOP_MISSING', parsed.coop.raw || '(missing)'));
  }

  // CORP
  if (headerScores.corp !== null && headerScores.corp < 1) {
    findings.push(makeFinding('CORP_MISSING', parsed.corp.raw || '(missing)'));
  }

  return findings
    .filter(Boolean)
    .sort((a, b) => SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity]);
}

module.exports = { generateFindings };
