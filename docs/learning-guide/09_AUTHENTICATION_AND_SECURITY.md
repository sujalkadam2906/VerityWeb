# Chapter 09 — Authentication, Authorization & Security

## Learning Objective
Understand the security architecture of VerityWeb. Learn the difference between authentication and authorization, how multi-tenant isolation protects user data, and how the application defends against severe web vulnerabilities including SSRF and secret leaks.

---

## 1. Authentication vs. Authorization

These two terms sound similar, but they protect completely different things:

```
┌─────────────────────────────────┐      ┌──────────────────────────────────┐
│         Authentication          │      │          Authorization           │
│      "Who are you?"             │      │  "Are you allowed to touch this?"│
├─────────────────────────────────┤      ├──────────────────────────────────┤
│ - Handled by Laravel Breeze     │      │ - Handled by Eloquent Ownership  │
│ - Verifies email and password   │      │ - Ensures User A cannot edit     │
│ - Creates an encrypted session  │      │   User B's business project      │
└─────────────────────────────────┘      └──────────────────────────────────┘
```

- **Authentication Example:** Maria types her email and password. Laravel hashes the password with `bcrypt`, compares it to the database, and issues an encrypted cookie.
- **Authorization Example:** Maria tries to edit project #42. Laravel checks: *Does project #42 have `user_id == Maria.id`?* If yes, proceed. If no, abort with HTTP 404/403.

---

## 2. Cross-Site Request Forgery (CSRF) Protection

### What is CSRF?
Imagine you are logged into your VerityWeb dashboard. In another browser tab, you visit a malicious website. That malicious site contains hidden JavaScript that sends a request to `https://verityweb.onrender.com/projects/42` with `method: DELETE`.
Because your browser automatically includes your login cookies, VerityWeb might delete your project!

### How VerityWeb Prevents CSRF:
1. Laravel generates a cryptographically random, unpredictable token for your session.
2. Inertia and Axios automatically read this token from the `XSRF-TOKEN` cookie and attach it as an HTTP header: `X-XSRF-TOKEN`.
3. Laravel's `VerifyCsrfToken` middleware inspects every incoming `POST`, `PUT`, `PATCH`, and `DELETE` request.
4. If the token is missing or does not match the session, the request is rejected immediately with an **HTTP 419 Page Expired**. A malicious third-party site cannot read or forge this token.

---

## 3. Server-Side Request Forgery (SSRF) Protection

This is one of the most important enterprise security features in VerityWeb.

### The Attack Scenario
In the project intake form, a user can enter a business URL for VerityWeb to crawl and analyze.
What if a malicious hacker enters:
`http://169.254.169.254/latest/meta-data/` (the cloud provider's internal metadata endpoint)
or `http://192.168.1.1/admin` (an internal server inside the host's private network)?

If VerityWeb's server naively made an HTTP request to that URL, the hacker could steal internal cloud credentials, database tokens, or private network secrets!

### How VerityWeb Stops SSRF in `SourceResearchService.php`:
Look at our actual defensive implementation:

```php
public function validateUrlSafety(string $url): array
{
    $parsed = parse_url($url);
    $host = $parsed['host'] ?? '';

    // 1. Resolve host domain name to an IP address
    $ips = @dns_get_record($host, DNS_A + DNS_AAAA);
    
    foreach ($ips as $record) {
        $ip = $record['ip'] ?? $record['ipv6'] ?? null;
        if ($ip && $this->isPrivateOrReservedIp($ip)) {
            return ['safe' => false, 'reason' => 'Target resolves to private or reserved IP'];
        }
    }
    
    return ['safe' => true, 'reason' => ''];
}
```

### The 4 Layers of SSRF Defense:
1. **Private IP Filtering:** Checks every IP against `FILTER_FLAG_NO_PRIV_RANGE` (blocking `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`) and `FILTER_FLAG_NO_RES_RANGE` (blocking `127.0.0.0/8`, `0.0.0.0/8`).
2. **Explicit Metadata Endpoint Blocking:** Explicitly checks and blocks any IP starting with `169.254.` (the link-local address used by AWS, Google Cloud, and Azure for instance metadata).
3. **Manual Redirect Inspection:** The HTTP client uses `->withoutRedirecting()`. If a harmless website redirects to a private IP (e.g. `safe.com -> 127.0.0.1`), VerityWeb inspects the redirect destination before making the next hop!
4. **Buffer & Timeout Caps:** Requests time out after 5 seconds, and response bodies are capped at 2MB to prevent denial-of-service memory exhaustion.

---

## 4. API Key & Secret Protection

### Zero Frontend Leakage:
The Google Gemini API key (`GEMINI_API_KEY`) is stored strictly in server-side environment variables on Render.
- It is never compiled into Vite JavaScript bundles.
- It is never sent as a prop to React.
- React only calls our internal Laravel backend endpoint (`/projects/{id}/generate-site`).

### Log Redaction in `GeminiService.php`:
If Google Gemini returns an error or an exception occurs, Laravel writes a log.
What if the error message contains the API key in the URL?
`GeminiService.php` explicitly scrubs the key before logging:

```php
$rawBody = $response->body();
$scrubbedBody = !empty($this->apiKey) 
    ? str_replace($this->apiKey, '[REDACTED]', $rawBody) 
    : $rawBody;

Log::warning("Gemini API call failed with status {$status}", [
    'error' => Str::limit($scrubbedBody, 300),
]);
```
This guarantees that API keys never leak into log files or error tracking platforms.

---

## 5. Key Takeaway

VerityWeb treats security as an architectural requirement: **Multi-tenant isolation** prevents user data cross-contamination, **anti-SSRF filters** protect cloud infrastructure, and **log redaction** ensures credentials never leak.

---

## 6. Quick Self-Check Questions

1. What is the difference between authentication and authorization in VerityWeb?
2. What is an SSRF attack, and why is `169.254.169.254` particularly dangerous?
3. How does `SourceResearchService` handle redirect chains safely?
4. Where is the `GEMINI_API_KEY` stored, and why is it never visible in React?
