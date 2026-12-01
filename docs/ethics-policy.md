# HeaderGuard Ethics & Responsible Scanning Policy

1. **Explicit Authorization:** Every user-initiated scan requires ticking the authorization confirmation (`authorized: true`), logged with user ID, timestamp, and IP in `auditlogs`.
2. **Passive Header Inspection Only:** The scanner performs standard `HEAD`/`GET` requests with a 1 MB response cap and does **not** perform fuzzing, brute-forcing, vulnerability exploitation, or crawling beyond explicitly configured pages.
3. **Identifiable User-Agent:** Requests identify themselves with `HeaderGuard-Scanner/1.0`.
4. **Opt-Out Registry:** Domains marked `optOut: true` in the `origins` collection are immediately blocked from scanning.
5. **SSRF & Rate Controls:** Private, loopback, link-local, unique-local, reserved IP ranges, and non-80/443 ports are blocked before initial requests and before every redirect, with DNS-pinned connections and per-host rate limits.
