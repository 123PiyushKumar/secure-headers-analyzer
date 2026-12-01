/**
 * Deep Content Security Policy analyzer.
 *
 * This module is intentionally deterministic and dependency-free. It parses enforced and
 * report-only policies, preserves the original high-level fields used by RBSA/ML, and adds
 * actionable diagnostics for common CSP weaknesses and syntax problems.
 *
 * It is a static configuration review, not a browser CSP evaluator. In particular, it does
 * not prove whether a policy is compatible with an application's runtime resources.
 */

const KNOWN_DIRECTIVES = new Set([
  'child-src', 'connect-src', 'default-src', 'fenced-frame-src', 'font-src', 'form-action',
  'frame-ancestors', 'frame-src', 'img-src', 'manifest-src', 'media-src', 'object-src',
  'prefetch-src', 'script-src', 'script-src-attr', 'script-src-elem', 'style-src',
  'style-src-attr', 'style-src-elem', 'base-uri', 'sandbox', 'plugin-types', 'report-uri',
  'report-to', 'upgrade-insecure-requests', 'block-all-mixed-content', 'require-sri-for',
  'trusted-types', 'require-trusted-types-for', 'navigate-to'
]);

const SOURCE_DIRECTIVES = new Set([
  'child-src', 'connect-src', 'default-src', 'fenced-frame-src', 'font-src', 'frame-src',
  'img-src', 'manifest-src', 'media-src', 'object-src', 'prefetch-src', 'script-src',
  'script-src-attr', 'script-src-elem', 'style-src', 'style-src-attr', 'style-src-elem',
  'frame-ancestors', 'form-action', 'base-uri'
]);

const DIRECTIVELESS = new Set([
  'upgrade-insecure-requests', 'block-all-mixed-content', 'sandbox'
]);

const ISSUE_META = {
  CSP_REPORT_ONLY: {
    severity: 'high',
    title: 'CSP is report-only and does not enforce restrictions',
    recommendation: 'Deploy an enforced Content-Security-Policy after reviewing report-only violations.'
  },
  CSP_MISSING_DEFAULT_SRC: {
    severity: 'medium',
    title: "The policy does not define default-src",
    recommendation: "Add a restrictive default-src directive such as default-src 'self', then explicitly allow required resources."
  },
  CSP_MISSING_SCRIPT_SRC: {
    severity: 'medium',
    title: 'No script-src or default-src fallback is defined',
    recommendation: "Define script-src with a restrictive allowlist, nonce, or hash strategy."
  },
  CSP_MISSING_OBJECT_SRC: {
    severity: 'medium',
    title: "The policy does not restrict object-src",
    recommendation: "Add object-src 'none' unless the application explicitly requires plugin content."
  },
  CSP_MISSING_BASE_URI: {
    severity: 'medium',
    title: 'The policy does not restrict base-uri',
    recommendation: "Add base-uri 'self' or base-uri 'none' to reduce base-tag injection risk."
  },
  CSP_MISSING_FRAME_ANCESTORS: {
    severity: 'medium',
    title: 'The policy does not define frame-ancestors',
    recommendation: "Define frame-ancestors 'none' or an explicit trusted-origin allowlist."
  },
  CSP_UNSAFE_INLINE: {
    severity: 'high',
    title: "An effective 'unsafe-inline' source is present",
    recommendation: 'Replace inline script/style allowances with per-response nonces or hashes where practical.'
  },
  CSP_UNSAFE_EVAL: {
    severity: 'high',
    title: "'unsafe-eval' is allowed for scripts",
    recommendation: 'Remove unsafe-eval and update code or dependencies that require string-to-code evaluation.'
  },
  CSP_WILDCARD_SOURCE: {
    severity: 'high',
    title: 'A universal wildcard source is allowed',
    recommendation: 'Replace * with explicit trusted origins or narrower source expressions.'
  },
  CSP_BROAD_SCHEME_SOURCE: {
    severity: 'medium',
    title: 'A broad URL scheme source is allowed',
    recommendation: 'Prefer explicit trusted origins instead of allowing an entire scheme such as https: or data:.'
  },
  CSP_WILDCARD_HOST: {
    severity: 'low',
    title: 'A wildcard subdomain source is allowed',
    recommendation: 'Narrow wildcard subdomain sources to the exact hosts required by the application.'
  },
  CSP_DUPLICATE_DIRECTIVE: {
    severity: 'medium',
    title: 'A directive is repeated within the same policy',
    recommendation: 'Remove duplicate directives. Browsers generally use the first occurrence in a policy.'
  },
  CSP_UNKNOWN_DIRECTIVE: {
    severity: 'low',
    title: 'An unrecognized directive was found',
    recommendation: 'Check the directive spelling and confirm that the target browsers support it.'
  },
  CSP_EMPTY_DIRECTIVE: {
    severity: 'low',
    title: 'A directive has no value',
    recommendation: 'Provide the required value or remove the empty directive.'
  },
  CSP_UNUSED_BLOCK_ALL_MIXED_CONTENT: {
    severity: 'info',
    title: 'block-all-mixed-content is obsolete in modern browsers',
    recommendation: 'Use upgrade-insecure-requests where appropriate and ensure resources are served over HTTPS.'
  },
  CSP_NO_UPGRADE_INSECURE_REQUESTS: {
    severity: 'low',
    title: 'upgrade-insecure-requests is not configured',
    recommendation: 'Consider upgrade-insecure-requests if the site still references resources over HTTP.'
  }
};

function addIssue(issues, code, details = {}) {
  const meta = ISSUE_META[code];
  if (!meta) return;
  issues.push({
    code,
    severity: meta.severity,
    title: meta.title,
    recommendation: meta.recommendation,
    ...details
  });
}

function splitPolicies(headerVal) {
  if (!headerVal) return [];
  return String(headerVal).split(',').map((policy) => policy.trim()).filter(Boolean);
}

function parseDirectiveBlock(policyStr) {
  const directives = {};
  const issues = [];
  const duplicateDirectives = [];
  const unknownDirectives = [];
  const emptyDirectives = [];
  const parts = String(policyStr).split(';').map((part) => part.trim()).filter(Boolean);

  for (const part of parts) {
    const tokens = part.split(/\s+/).filter(Boolean);
    if (!tokens.length) continue;

    const name = tokens[0].toLowerCase();
    const values = tokens.slice(1);

    if (Object.prototype.hasOwnProperty.call(directives, name)) {
      duplicateDirectives.push(name);
      addIssue(issues, 'CSP_DUPLICATE_DIRECTIVE', { directive: name, evidence: part });
      // CSP processing ignores later occurrences of the same directive.
      continue;
    }

    directives[name] = values;

    if (!KNOWN_DIRECTIVES.has(name)) {
      unknownDirectives.push(name);
      addIssue(issues, 'CSP_UNKNOWN_DIRECTIVE', { directive: name, evidence: part });
    }

    if (!values.length && !DIRECTIVELESS.has(name)) {
      emptyDirectives.push(name);
      addIssue(issues, 'CSP_EMPTY_DIRECTIVE', { directive: name, evidence: part });
    }
  }

  return { directives, issues, duplicateDirectives, unknownDirectives, emptyDirectives };
}

function analyzePolicy(parsed, policyIndex, policyType) {
  const { directives } = parsed;
  const issues = parsed.issues.map((issue) => ({ ...issue, policyIndex, policyType }));
  const scriptSources = directives['script-src'] || directives['default-src'] || [];
  const styleSources = directives['style-src'] || directives['default-src'] || [];
  const inlineSourceLists = [
    [Object.prototype.hasOwnProperty.call(directives, 'script-src') ? 'script-src' : 'default-src', scriptSources],
    [Object.prototype.hasOwnProperty.call(directives, 'style-src') ? 'style-src' : 'default-src', styleSources]
  ];
  for (const directive of ['script-src-elem', 'script-src-attr', 'style-src-elem', 'style-src-attr']) {
    if (Object.prototype.hasOwnProperty.call(directives, directive)) {
      inlineSourceLists.push([directive, directives[directive]]);
    }
  }
  const unsafeInlineDirectives = inlineSourceLists
    .filter(([, values]) => values.some((value) => value.toLowerCase() === "'unsafe-inline'") && !values.some(isNonceOrHash))
    .map(([name]) => name);
  const hasUnsafeInlineDeclared = inlineSourceLists.some(([, values]) =>
    values.some((value) => value.toLowerCase() === "'unsafe-inline'")
  );
  // CSP3 ignores unsafe-inline in a source list that also contains a nonce/hash.
  const effectiveUnsafeInline = unsafeInlineDirectives.length > 0;

  const hasUnsafeEval = scriptSources.some((value) => value.toLowerCase() === "'unsafe-eval'");
  const allSourceEntries = Object.entries(directives).filter(([name]) => SOURCE_DIRECTIVES.has(name));
  const hasUniversalWildcard = allSourceEntries.some(([, values]) => values.some((value) => value === '*'));
  const broadSchemeSources = [];
  const wildcardHostSources = [];

  for (const [directive, values] of allSourceEntries) {
    for (const value of values) {
      const normalized = value.toLowerCase();
      if (['http:', 'https:', 'data:', 'blob:', 'ws:', 'wss:'].includes(normalized)) {
        broadSchemeSources.push({ directive, source: value });
      }
      if (/^(?:[a-z][a-z0-9+.-]*:\/\/)?\*\.[a-z0-9.-]+(?::\d+)?$/i.test(value)) {
        wildcardHostSources.push({ directive, source: value });
      }
    }
  }

  // Keep the legacy hasWildcard flag broad for stable RBSA/ML behavior: the original
  // analyzer treated scheme-wide sources (http:, https:, data:) as wildcard-like.
  const hasWildcard = hasUniversalWildcard || broadSchemeSources.length > 0;
  const hasNonceOrHash = Object.values(directives).flat().some(isNonceOrHash);
  const hasDefaultSrc = Object.prototype.hasOwnProperty.call(directives, 'default-src');
  const hasObjectSrc = Object.prototype.hasOwnProperty.call(directives, 'object-src');
  const hasBaseUri = Object.prototype.hasOwnProperty.call(directives, 'base-uri');
  const hasFrameAncestors = Object.prototype.hasOwnProperty.call(directives, 'frame-ancestors');
  const hasScriptSrc = Object.prototype.hasOwnProperty.call(directives, 'script-src') || hasDefaultSrc;
  const hasUpgradeInsecure = Object.prototype.hasOwnProperty.call(directives, 'upgrade-insecure-requests');

  if (!hasDefaultSrc) addIssue(issues, 'CSP_MISSING_DEFAULT_SRC', { policyIndex, policyType });
  if (!hasScriptSrc) addIssue(issues, 'CSP_MISSING_SCRIPT_SRC', { policyIndex, policyType });
  if (!hasObjectSrc) addIssue(issues, 'CSP_MISSING_OBJECT_SRC', { policyIndex, policyType });
  if (!hasBaseUri) addIssue(issues, 'CSP_MISSING_BASE_URI', { policyIndex, policyType });
  if (!hasFrameAncestors) addIssue(issues, 'CSP_MISSING_FRAME_ANCESTORS', { policyIndex, policyType });
  if (effectiveUnsafeInline) addIssue(issues, 'CSP_UNSAFE_INLINE', { policyIndex, policyType, directive: unsafeInlineDirectives.join(', ') });
  if (hasUnsafeEval) addIssue(issues, 'CSP_UNSAFE_EVAL', { policyIndex, policyType });
  if (hasUniversalWildcard) addIssue(issues, 'CSP_WILDCARD_SOURCE', { policyIndex, policyType, evidence: '*' });
  for (const item of broadSchemeSources) {
    addIssue(issues, 'CSP_BROAD_SCHEME_SOURCE', {
      policyIndex, policyType, directive: item.directive, evidence: item.source
    });
  }
  for (const item of wildcardHostSources) {
    addIssue(issues, 'CSP_WILDCARD_HOST', {
      policyIndex, policyType, directive: item.directive, evidence: item.source
    });
  }
  if (Object.prototype.hasOwnProperty.call(directives, 'block-all-mixed-content')) {
    addIssue(issues, 'CSP_UNUSED_BLOCK_ALL_MIXED_CONTENT', { policyIndex, policyType });
  }
  if (!hasUpgradeInsecure) addIssue(issues, 'CSP_NO_UPGRADE_INSECURE_REQUESTS', { policyIndex, policyType });

  return {
    directives,
    directiveCount: Object.keys(directives).length,
    duplicateDirectives: parsed.duplicateDirectives,
    unknownDirectives: parsed.unknownDirectives,
    emptyDirectives: parsed.emptyDirectives,
    hasDefaultSrc,
    hasScriptSrc,
    hasObjectSrc,
    objectSrcNone: hasObjectSrc && directives['object-src'].length === 1 && directives['object-src'][0].toLowerCase() === "'none'",
    hasBaseUri,
    hasFrameAncestors,
    hasUpgradeInsecure,
    hasUnsafeInline: hasUnsafeInlineDeclared,
    hasEffectiveUnsafeInline: effectiveUnsafeInline,
    hasUnsafeInlineDeclared,
    hasUnsafeEval,
    hasWildcard,
    hasUniversalWildcard,
    broadSchemeSources,
    wildcardHostSources,
    hasNonceOrHash,
    issues
  };
}

function isNonceOrHash(value) {
  return /^'(nonce-[A-Za-z0-9+/=_-]+|sha(256|384|512)-[A-Za-z0-9+/=_-]+)'$/i.test(value);
}

function emptyResult() {
  return {
    present: false,
    enforced: false,
    reportOnly: false,
    hasReportOnlyAlso: false,
    raw: null,
    reportOnlyRaw: null,
    policies: [],
    reportOnlyPolicies: [],
    directives: {},
    directiveCount: 0,
    hasUnsafeInline: false,
    hasEffectiveUnsafeInline: false,
    hasUnsafeInlineDeclared: false,
    hasUnsafeEval: false,
    hasWildcard: false,
    hasUniversalWildcard: false,
    hasNonceOrHash: false,
    hasDefaultSrc: false,
    hasScriptSrc: false,
    hasObjectSrc: false,
    objectSrcNone: false,
    hasBaseUri: false,
    hasFrameAncestors: false,
    hasUpgradeInsecure: false,
    frameAncestors: null,
    issues: [],
    issueSummary: { total: 0, high: 0, medium: 0, low: 0, info: 0 }
  };
}

function summarizeIssues(issues) {
  return issues.reduce((summary, issue) => {
    summary.total += 1;
    summary[issue.severity] = (summary[issue.severity] || 0) + 1;
    return summary;
  }, { total: 0, high: 0, medium: 0, low: 0, info: 0 });
}

function parseCSP(headers = {}) {
  const enforcedRaw = headers['content-security-policy'] || null;
  const reportOnlyRaw = headers['content-security-policy-report-only'] || null;
  if (!enforcedRaw && !reportOnlyRaw) return emptyResult();

  const parsePolicies = (raw, policyType) => splitPolicies(raw).map((policy, index) => {
    const parsed = parseDirectiveBlock(policy);
    return analyzePolicy(parsed, index, policyType);
  });

  const enforcedPolicies = parsePolicies(enforcedRaw, 'enforced');
  const reportOnlyPolicies = parsePolicies(reportOnlyRaw, 'report-only');
  const enforced = enforcedPolicies.length > 0;
  const primaryPolicies = enforced ? enforcedPolicies : reportOnlyPolicies;
  const primary = primaryPolicies[0] || {};
  const issues = primaryPolicies.flatMap((policy) => policy.issues);

  if (!enforced && reportOnlyPolicies.length) {
    addIssue(issues, 'CSP_REPORT_ONLY', { policyType: 'report-only' });
  }

  const any = (key) => primaryPolicies.some((policy) => Boolean(policy[key]));
  const broadSchemeSources = primaryPolicies.flatMap((policy) => policy.broadSchemeSources || []);
  const wildcardHostSources = primaryPolicies.flatMap((policy) => policy.wildcardHostSources || []);
  const framePolicy = primaryPolicies.find((policy) => policy.hasFrameAncestors);

  return {
    present: true,
    enforced,
    reportOnly: !enforced && reportOnlyPolicies.length > 0,
    hasReportOnlyAlso: enforced && reportOnlyPolicies.length > 0,
    raw: enforcedRaw || reportOnlyRaw,
    reportOnlyRaw,
    policies: enforcedPolicies,
    reportOnlyPolicies,
    directives: primary.directives || {},
    directiveCount: primary.directiveCount || 0,
    hasUnsafeInline: any('hasUnsafeInline'),
    hasEffectiveUnsafeInline: any('hasEffectiveUnsafeInline'),
    hasUnsafeInlineDeclared: any('hasUnsafeInlineDeclared'),
    hasUnsafeEval: any('hasUnsafeEval'),
    hasWildcard: any('hasWildcard'),
    hasUniversalWildcard: any('hasUniversalWildcard'),
    broadSchemeSources,
    wildcardHostSources,
    hasNonceOrHash: any('hasNonceOrHash'),
    hasDefaultSrc: any('hasDefaultSrc'),
    hasScriptSrc: any('hasScriptSrc'),
    hasObjectSrc: any('hasObjectSrc'),
    objectSrcNone: primaryPolicies.every((policy) => policy.objectSrcNone),
    hasBaseUri: any('hasBaseUri'),
    hasFrameAncestors: any('hasFrameAncestors'),
    hasUpgradeInsecure: any('hasUpgradeInsecure'),
    frameAncestors: framePolicy ? framePolicy.directives['frame-ancestors'] : null,
    issues,
    issueSummary: summarizeIssues(issues)
  };
}

module.exports = { parseCSP, parseDirectiveBlock, analyzePolicy };
