/**
 * Learn Hub educational catalog covering all 9 RBSA controls from rules.config.js
 * with OWASP / MDN recommended configurations.
 */
export const HEADERS_LEARN_DATA = [
  {
    slug: 'csp',
    headerName: 'Content-Security-Policy',
    weight: 25,
    attackMitigated: 'Cross-Site Scripting (XSS), script injection, data exfiltration',
    summary:
      'Controls which origins are permitted to load scripts, styles, frames, objects, and form targets.',
    recommendedValue:
      "default-src 'self'; script-src 'self' 'nonce-<random>'; object-src 'none'; base-uri 'self'; frame-ancestors 'none';",
    scoringRubric:
      '0 missing; 0.3 report-only or unsafe-inline/unsafe-eval/wildcard (*); 0.6 enforced but missing object-src/base-uri/frame-ancestors; 1.0 strict.',
    snippets: {
      nginx:
        'add_header Content-Security-Policy "default-src \'self\'; script-src \'self\' \'nonce-$request_id\'; object-src \'none\'; base-uri \'self\'; frame-ancestors \'none\';" always;',
      apache:
        'Header always set Content-Security-Policy "default-src \'self\'; script-src \'self\'; object-src \'none\'; base-uri \'self\'; frame-ancestors \'none\';"',
      cloudflare:
        "Transform Rule — Modify Response Header (Set static): Content-Security-Policy = default-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; (use Worker for per-request nonces)"
    },
    mdnUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP'
  },
  {
    slug: 'hsts',
    headerName: 'Strict-Transport-Security',
    weight: 20,
    attackMitigated: 'SSL-stripping, protocol downgrade, passive MITM on initial HTTP requests',
    summary:
      'Instructs browsers to connect exclusively over HTTPS for the specified max-age duration and optionally across all subdomains.',
    recommendedValue: 'max-age=31536000; includeSubDomains; preload',
    scoringRubric:
      '0 missing or sent over HTTP; 0.4 max-age < 6 months; 0.7 max-age 6–12 months; 0.85 max-age >= 1 year without includeSubDomains; 1.0 max-age >= 1 year + includeSubDomains.',
    snippets: {
      nginx: 'add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload" always;',
      apache: 'Header always set Strict-Transport-Security "max-age=31536000; includeSubDomains; preload"',
      cloudflare: 'SSL/TLS > Edge Certificates > HSTS or Transform Rule: max-age=31536000; includeSubDomains; preload'
    },
    mdnUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Strict-Transport-Security'
  },
  {
    slug: 'https-redirect',
    headerName: 'HTTP to HTTPS Redirect',
    weight: 13,
    attackMitigated: 'Cleartext credential/cookie leakage and unencrypted first-hop interception',
    summary:
      'Port 80 HTTP requests should immediately return a permanent 301 or 308 redirect to the HTTPS origin.',
    recommendedValue: 'HTTP 301 / 308 Location: https://example.com/...',
    scoringRubric: '0 no HTTPS or no redirect; 0.5 temporary redirect (302/307); 1.0 permanent redirect (301/308) or HTTPS direct.',
    snippets: {
      nginx: 'server { listen 80; return 301 https://$host$request_uri; }',
      apache: 'RewriteEngine On\nRewriteCond %{HTTPS} !=on\nRewriteRule ^/?(.*) https://%{SERVER_NAME}/$1 [R=301,L]',
      cloudflare: 'SSL/TLS > Edge Certificates > Always Use HTTPS: ON'
    },
    mdnUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Redirections'
  },
  {
    slug: 'xfo',
    headerName: 'X-Frame-Options / frame-ancestors',
    weight: 8,
    attackMitigated: 'Clickjacking / UI redressing inside hidden iframes',
    summary:
      'Prevents malicious sites from framing your application. Modern apps should pair X-Frame-Options with CSP frame-ancestors.',
    recommendedValue: "DENY (or SAMEORIGIN) + CSP frame-ancestors 'none'",
    scoringRubric: '0 missing; 0.5 obsolete ALLOW-FROM; 1.0 DENY, SAMEORIGIN, or enforced CSP frame-ancestors.',
    snippets: {
      nginx: 'add_header X-Frame-Options "DENY" always;',
      apache: 'Header always set X-Frame-Options "DENY"',
      cloudflare: 'Transform Rule — Modify Response Header: X-Frame-Options = DENY'
    },
    mdnUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/X-Frame-Options'
  },
  {
    slug: 'xcto',
    headerName: 'X-Content-Type-Options',
    weight: 8,
    attackMitigated: 'MIME-confusion / MIME-sniffing script execution attacks',
    summary:
      'Stops browsers from guessing content types away from the declared Content-Type header.',
    recommendedValue: 'nosniff',
    scoringRubric: '0 missing or wrong value; 1.0 exactly nosniff.',
    snippets: {
      nginx: 'add_header X-Content-Type-Options "nosniff" always;',
      apache: 'Header always set X-Content-Type-Options "nosniff"',
      cloudflare: 'Transform Rule — Modify Response Header: X-Content-Type-Options = nosniff'
    },
    mdnUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/X-Content-Type-Options'
  },
  {
    slug: 'referrer',
    headerName: 'Referrer-Policy',
    weight: 8,
    attackMitigated: 'Sensitive URL path, token, and query-string leakage in Referer headers',
    summary:
      'Controls how much referrer URL information is sent when navigating or fetching cross-origin resources.',
    recommendedValue: 'strict-origin-when-cross-origin (or no-referrer)',
    scoringRubric: '0 missing or unsafe-url / no-referrer-when-downgrade; 0.7 origin / origin-when-cross-origin; 1.0 strict-origin-when-cross-origin, same-origin, strict-origin, no-referrer.',
    snippets: {
      nginx: 'add_header Referrer-Policy "strict-origin-when-cross-origin" always;',
      apache: 'Header always set Referrer-Policy "strict-origin-when-cross-origin"',
      cloudflare: 'Transform Rule — Modify Response Header: Referrer-Policy = strict-origin-when-cross-origin'
    },
    mdnUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Referrer-Policy'
  },
  {
    slug: 'permissions',
    headerName: 'Permissions-Policy',
    weight: 8,
    attackMitigated: 'Unauthorized access to camera, microphone, geolocation, and hardware APIs',
    summary:
      'Explicitly disables powerful browser hardware and sensor APIs unless needed by your origin.',
    recommendedValue: 'camera=(), microphone=(), geolocation=()',
    scoringRubric: '0 missing; 0.5 present with limited features; 1.0 restricts camera, microphone, geolocation (or 4+ features).',
    snippets: {
      nginx: 'add_header Permissions-Policy "camera=(), microphone=(), geolocation=()" always;',
      apache: 'Header always set Permissions-Policy "camera=(), microphone=(), geolocation=()"',
      cloudflare: 'Transform Rule — Modify Response Header: Permissions-Policy = camera=(), microphone=(), geolocation=()'
    },
    mdnUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Permissions-Policy'
  },
  {
    slug: 'coop',
    headerName: 'Cross-Origin-Opener-Policy',
    weight: 5,
    attackMitigated: 'Cross-origin window.opener hijacking and Spectre side-channel leaks',
    summary:
      'Isolates your top-level browsing context from cross-origin popups (can be marked N/A if your app requires cross-origin window interaction).',
    recommendedValue: 'same-origin (or same-origin-allow-popups for OAuth)',
    scoringRubric: '0 missing; 1.0 same-origin or same-origin-allow-popups (excluded when marked N/A).',
    snippets: {
      nginx: 'add_header Cross-Origin-Opener-Policy "same-origin" always;',
      apache: 'Header always set Cross-Origin-Opener-Policy "same-origin"',
      cloudflare: 'Transform Rule — Modify Response Header: Cross-Origin-Opener-Policy = same-origin'
    },
    mdnUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Cross-Origin-Opener-Policy'
  },
  {
    slug: 'corp',
    headerName: 'Cross-Origin-Resource-Policy',
    weight: 5,
    attackMitigated: 'Unauthorized cross-origin embedding and Spectre resource reads',
    summary:
      'Prevents other sites from embedding or reading your static assets/endpoints (can be marked N/A for public CDN assets).',
    recommendedValue: 'same-origin (or same-site)',
    scoringRubric: '0 missing; 1.0 same-origin or same-site (excluded when marked N/A).',
    snippets: {
      nginx: 'add_header Cross-Origin-Resource-Policy "same-origin" always;',
      apache: 'Header always set Cross-Origin-Resource-Policy "same-origin"',
      cloudflare: 'Transform Rule — Modify Response Header: Cross-Origin-Resource-Policy = same-origin'
    },
    mdnUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Cross-Origin-Resource-Policy'
  }
];
