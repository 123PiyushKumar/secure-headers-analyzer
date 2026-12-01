/**
 * Builds combined Nginx, Apache, and Cloudflare remediation configurations
 * from a scan's findings array. Pure module with no Node APIs.
 */
function buildFixAll(findings = []) {
  const list = Array.isArray(findings) ? findings : [];
  if (list.length === 0) {
    return {
      nginx: '# No security header remediations required.',
      apache: '# No security header remediations required.',
      cloudflare: '# No security header remediations required.',
      summary: { findingCount: 0, headers: [] }
    };
  }

  const nginxLines = [];
  const apacheLines = [];
  const cloudflareBlocks = [];
  const headers = [];

  for (const f of list) {
    if (f.header && !headers.includes(f.header)) {
      headers.push(f.header);
    }
    const s = f.snippets || {};
    if (s.nginx) nginxLines.push(`# ${f.title}\n${s.nginx}`);
    if (s.apache) apacheLines.push(`# ${f.title}\n${s.apache}`);
    if (s.cloudflare) cloudflareBlocks.push(`### ${f.header} (${f.id})\n${s.cloudflare}`);
  }

  const needsCspNonce = list.some((f) => String(f.id || '').startsWith('CSP_'));
  const workerNote = needsCspNonce
    ? `\n\n// Optional Cloudflare Worker for per-request CSP nonces (Transform Rules are static only):\nexport default {\n  async fetch(request, env) {\n    const res = await fetch(request);\n    const nonce = crypto.randomUUID().replace(/-/g, '');\n    const headers = new Headers(res.headers);\n    headers.set('Content-Security-Policy', \`default-src 'self'; script-src 'self' 'nonce-\${nonce}'; object-src 'none'; base-uri 'self'; frame-ancestors 'none';\`);\n    return new Response(res.body, { status: res.status, headers });\n  }\n};`
    : '';

  return {
    nginx: `# HeaderGuard Combined Nginx Configuration\n${nginxLines.join('\n\n')}`,
    apache: `# HeaderGuard Combined Apache Configuration\n<IfModule mod_headers.c>\n${apacheLines.join('\n\n')}\n</IfModule>`,
    cloudflare: `# HeaderGuard Cloudflare Transform Rules\n# Apply under Rules > Transform Rules > Modify Response Header (Set static) — NOT .htaccess.\n\n${cloudflareBlocks.join('\n\n')}${workerNote}`,
    summary: {
      findingCount: list.length,
      headers
    }
  };
}

module.exports = { buildFixAll };
