# Security Policy & Vulnerability Defenses — VerityWeb

## 1. SSRF (Server-Side Request Forgery) Defense
- All user-supplied URLs (e.g. online presence links) are inspected at both input validation time (`ProjectController::store`, `updateIntake`) and fetch time (`SourceResearchService::researchUrl`).
- Validates protocol (only HTTP/HTTPS), blocks loopback (`127.0.0.1`), link-local (`169.254.0.0/16`), private subnets (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`), and internal TLDs (`.local`, `.internal`, `.lan`, `.corp`).
- Resolves DNS and checks all returned IPv4 and IPv6 addresses.
- Follows redirects manually without auto-redirect to prevent redirect-based SSRF bypasses.

## 2. Multi-Tenant Authorization Isolation
- Every project query and state change is protected by `authorizeOwner($request, $project)`.
- If a user attempts to access or modify a project owned by another user ID, the system aborts with **HTTP 403 Forbidden**.
- Tested across routes: `/projects/{id}/editor`, `/projects/{id}/review`, `/projects/{id}/publish`, and `/projects/{id}` deletion.

## 3. Secret Management
- `GEMINI_API_KEY`, database passwords, and app secrets are strictly managed server-side.
- Zero secrets are embedded in JavaScript build bundles or frontend templates.
