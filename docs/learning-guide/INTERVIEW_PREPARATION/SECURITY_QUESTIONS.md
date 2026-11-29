# Security & Authorization Questions (Questions 27 – 34)

---

### Question 27: What is Server-Side Request Forgery (SSRF) and how did you defend against it?
- **Simple Answer:** SSRF is an attack where a hacker tricks our server into requesting private internal network websites or cloud secrets. We defend against it by checking the IP address of every website before we fetch it, blocking all private network addresses.
- **Technical Answer:** In `SourceResearchService.php`, user-supplied URLs pass through a multi-tier defense:
  1. We parse the hostname and resolve DNS records (`DNS_A` and `DNS_AAAA`).
  2. We validate resolved IPs against `FILTER_FLAG_NO_PRIV_RANGE` (blocking `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`) and `FILTER_FLAG_NO_RES_RANGE` (blocking `127.0.0.0/8`).
  3. We explicitly block cloud metadata IPs starting with `169.254.`.
  4. We disable automatic redirect following (`->withoutRedirecting()`), validating the destination IP of each redirect hop manually.
  5. We cap payload sizes to 2MB and enforce a 5-second timeout.
- **Example in VerityWeb:** `SourceResearchService.php@validateUrlSafety` and `isPrivateOrReservedIp`.
- **Likely Follow-Up:** *"What is DNS rebinding and does your implementation defend against it?"*  
  *Answer:* DNS rebinding occurs when a domain resolves to a public IP first, and then resolves to `127.0.0.1` milliseconds later. To fully mitigate DNS rebinding in enterprise production, the HTTP client should connect directly to the pre-verified IP address with the `Host` header set explicitly.

---

### Question 28: How do you prevent Insecure Direct Object Reference (IDOR) attacks?
- **Simple Answer:** We make sure that every time a user wants to view or edit a project, the computer checks: *"Does this project belong to the person currently logged in?"* If not, it says it doesn't exist.
- **Technical Answer:** Instead of querying models globally using `BusinessProject::find($id)`, every controller method scopes queries through the authenticated user relationship:
  `auth()->user()->projects()->findOrFail($id)`.
  If an attacker logged in as User A tries to edit project #999 owned by User B, Laravel generates an SQL query with `WHERE id = 999 AND user_id = {User_A_ID}`, returning an immediate **HTTP 404 Not Found**.
- **Example in VerityWeb:** Verified in `tests/Feature/MultiUserSecurityTest.php`, which tests that cross-user editing and deletion attempts return 404 or 403.
- **Likely Follow-Up:** *"Why return a 404 instead of a 403 Forbidden?"*  
  *Answer:* Returning 403 reveals that a resource with that ID actually exists (information leakage). Returning 404 prevents attackers from enumerating valid project IDs.

---

### Question 29: How are passwords stored securely in the database?
- **Simple Answer:** Passwords are never stored as plain text. They are converted into a scrambled, irreversible digital fingerprint using bcrypt.
- **Technical Answer:** Laravel uses the `bcrypt` hashing algorithm with a work factor of 12 rounds (`BCRYPT_ROUNDS=12` in `.env.example`). Bcrypt incorporates an automatic cryptographic salt to defend against rainbow table attacks and is deliberately computationally expensive to protect against brute-force hardware cracking.
- **Example in VerityWeb:** Handled in `app/Http/Controllers/Auth/RegisteredUserController.php` via `Hash::make($request->password)`.
- **Likely Follow-Up:** *"Can you decrypt a bcrypt hash to recover a lost password?"*  
  *Answer:* No, bcrypt is a one-way hashing function. To recover access, the user must initiate a password reset workflow with a signed, time-limited token sent to their email.

---

### Question 30: How does VerityWeb ensure that the Gemini API key never leaks?
- **Simple Answer:** The API key stays strictly on our private server. It is never sent to the browser, and if an error happens, our code scrubs the key out of error logs.
- **Technical Answer:** The `GEMINI_API_KEY` is injected as a server-side environment variable on Render. React never interacts with Google directly. Furthermore, in `GeminiService.php`, whenever an API error or network exception occurs, the error message passes through string replacement:
  `$scrubbed = str_replace($this->apiKey, '[REDACTED]', $rawMessage);`
  before being written to Laravel's log files.
- **Example in VerityWeb:** `GeminiService.php@executeRequest` lines 266–281.
- **Likely Follow-Up:** *"How did you verify that frontend build files don't contain the key?"*  
  *Answer:* We ran `git grep -i "GEMINI" -- resources/js public` to verify zero client-side occurrences, and inspected the compiled Vite asset bundles.

---

### Question 31: How do you protect file uploads against malicious code execution?
- **Simple Answer:** We check the real file type, store the file with a random unguessable name outside the public web root, and restrict file sizes.
- **Technical Answer:** File uploads are protected by multiple defenses:
  1. **Extension & MIME Validation:** Laravel inspects the binary file headers using PHP's `fileinfo` extension to ensure a `.php` file renamed to `menu.pdf` is rejected.
  2. **Storage Isolation:** Files are written to `storage/app/public/evidences/` using cryptographically generated unique hash filenames (e.g. `a8f9c1...pdf`), preventing directory traversal attacks.
  3. **Execution Prevention:** The storage directory is configured in Nginx to serve files as static attachments, not as executable PHP scripts.
- **Example in VerityWeb:** Validated in `app/Http/Controllers/ProjectController.php@store` and tested in `tests/Feature/EvidenceAndFactTest.php`.
- **Likely Follow-Up:** *"What if someone uploads an SVG image containing embedded malicious JavaScript?"*  
  *Answer:* SVG files are rendered as image assets or sanitized; our application strictly restricts image uploads to safe raster formats (`jpeg`, `png`, `webp`) in form validation rules.

---

### Question 32: What is Cross-Site Scripting (XSS) and how does VerityWeb protect against it?
- **Simple Answer:** XSS happens when a hacker injects malicious JavaScript into a website so it runs in other people's browsers. React and Laravel protect us by automatically escaping all text.
- **Technical Answer:** XSS occurs when untrusted user input is rendered directly into the HTML DOM. React protects against this by default: any string rendered via `{project.name}` is automatically escaped before insertion into the DOM. In Laravel Blade templates, the `{{ $variable }}` syntax calls `htmlspecialchars()` to convert `<`, `>`, and `&` characters into safe HTML entities.
- **Example in VerityWeb:** In `resources/js/Pages/Sites/Public.tsx`, all dynamic section headlines and descriptions are rendered as React text children, preventing script injection.
- **Likely Follow-Up:** *"Are there any places where React does NOT protect against XSS?"*  
  *Answer:* Yes, if you use `dangerouslySetInnerHTML`. In VerityWeb, we avoid `dangerouslySetInnerHTML` across all public and dashboard views.

---

### Question 33: How does VerityWeb protect public websites from unauthorized modifications?
- **Simple Answer:** Public visitors can only view published websites. All edit and delete buttons are behind authentication and authorization walls.
- **Technical Answer:** Public visitors only have access to one single read-only endpoint: `GET /sites/{slug}`, managed by `PublicSiteController.php`. All state-changing routes (`POST /projects`, `PATCH /projects/{id}/sections`, `DELETE /projects/{id}`) are placed inside the `auth` and `verified` middleware group in `routes/web.php`.
- **Example in VerityWeb:** `routes/web.php` line 16:
  `Route::middleware(['auth', 'verified'])->group(function () { ... });`
- **Likely Follow-Up:** *"Can someone guess another project's slug to view an unpublished draft?"*  
  *Answer:* No! `PublicSiteController` requires `where('is_published', true)`. If `is_published` is false, it returns an HTTP 404.

---

### Question 34: Why is `APP_DEBUG=false` mandatory in production?
- **Simple Answer:** If debug mode is on and an error occurs, the server prints a detailed screen showing database queries and secret passwords. Setting it to false hides these secrets.
- **Technical Answer:** When `APP_DEBUG=true`, Laravel uses the Ignition error page, which dumps full stack traces, local file paths, environment variable keys, and SQL query parameters upon any unhandled exception. In production, `APP_DEBUG=false` displays a generic HTTP 500 error page while writing the detailed diagnostic log privately to the server log files.
- **Example in VerityWeb:** Configured in `render.yaml` as `- key: APP_DEBUG, value: false`.
- **Likely Follow-Up:** *"How do developers debug production errors if debug mode is off?"*  
  *Answer:* By streaming private server logs via Render CLI or inspecting aggregated logs in application monitoring tools.
