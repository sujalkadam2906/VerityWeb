# Chapter 17 — The 10 Technical Challenges & How They Were Solved

## Learning Objective
Study the 10 most significant engineering challenges encountered while building VerityWeb. Learn how each technical hurdle was diagnosed, the exact solution implemented, the architectural trade-offs involved, and the practical lessons learned.

---

## 1. Challenge 1: Preventing AI Hallucinations in Website Copy
- **The Problem:** Generic LLMs invent convincing but completely fake business hours, phone numbers, and customer reviews.
- **Why It Was Difficult:** LLMs are trained to generate fluent language, not to adhere to factual database constraints. A prompt like *"Write copy for a bakery"* will always invent details to fill gaps.
- **The Solution Implemented:**
  1. We decoupled intake from copywriting. Facts are extracted and verified by the owner first.
  2. We passed only verified facts to Gemini.
  3. We wrote a strict system prompt forbidding the fabrication of missing facts.
  4. In `GeminiService.php`, post-generation logic verifies that newly introduced contact fields did not originate from the model.
- **Files Involved:** `app/Services/GeminiService.php`, `app/Services/WebsiteGenerationService.php`.
- **Trade-off:** The generated website might have fewer sections if the business owner provides minimal information.
- **Lesson Learned:** Restricting an AI model to ground truth requires prompt engineering, strict schemas, and post-generation programmatic validation.

---

## 2. Challenge 2: Server-Side Request Forgery (SSRF) in URL Ingestion
- **The Problem:** Allowing users to submit arbitrary URLs for website analysis opens the server to SSRF attacks targeting internal cloud networks or metadata services.
- **Why It Was Difficult:** Attackers can bypass naive domain string checks using private IP hex encodings, DNS rebinding, or open redirects (`https://legit.com/redirect?url=http://169.254.169.254`).
- **The Solution Implemented:**
  1. Resolved domain names to IP addresses prior to HTTP execution.
  2. Filtered against private RFC 1918 blocks (`10.*`, `172.16.*`, `192.168.*`, `127.*`).
  3. Explicitly blocked link-local metadata endpoints (`169.254.169.254`).
  4. Disabled automated HTTP client redirect following (`->withoutRedirecting()`), inspecting each redirect destination IP individually.
  5. Capped response payloads at 2MB and enforced a 5-second timeout.
- **Files Involved:** `app/Services/SourceResearchService.php`.
- **Trade-off:** Some legitimate intranets or local development URLs cannot be crawled.
- **Lesson Learned:** Never trust user-supplied URLs. Always validate the resolved IP address and inspect every step of a redirect chain.

---

## 3. Challenge 3: Inconsistent Edge Reverse-Proxy Headers & The 404 Bug
- **The Problem:** Visiting `https://verityweb.onrender.com/` returned an HTTP 404, caused by a malformed redirect to `https:/https:/dashboard`.
- **Why It Was Difficult:** The container was live, tests were passing, and Nginx was running. The bug occurred exclusively in production due to interactions between Render's edge router, Nginx, and Symfony's `Request` parser.
- **The Solution Implemented:**
  1. Diagnosed that Render does not pass `X-Forwarded-Host`. Nginx forwarded an empty string `""` to PHP-FPM.
  2. Created Nginx `map` blocks in `docker/nginx.conf` that fall back to `$host` and port 443 whenever upstream headers are empty.
  3. Explicitly set `HTTP_HOST` and `HTTP_X_FORWARDED_HOST` in `default.conf.template`.
- **Files Involved:** `docker/nginx.conf`, `docker/default.conf.template`, `routes/web.php`.
- **Trade-off:** Adds custom Nginx mapping rules, requiring careful documentation for new team members.
- **Lesson Learned:** Always verify how cloud load balancers pass headers to containerized applications.

---

## 4. Challenge 4: Resolving Conflicting Business Facts Across Multiple Sources
- **The Problem:** A business's website might say they close at 8 PM, while their uploaded PDF menu says 9 PM.
- **Why It Was Difficult:** The backend cannot know which source is newer or more accurate without human guidance.
- **The Solution Implemented:**
  1. `FactExtractionService` groups facts by key.
  2. When competing values are found, both facts are marked as `conflicting`.
  3. The Fact Review screen presents an amber resolution card allowing the owner to select the true value or enter a custom one.
  4. The selected value is marked `confirmed`, while the discarded value is marked `rejected`.
- **Files Involved:** `app/Services/FactExtractionService.php`, `app/Http/Controllers/ProjectController.php`, `resources/js/Pages/Projects/Review.tsx`.
- **Trade-off:** Requires an extra verification step for the user instead of 100% automated generation.
- **Lesson Learned:** When automated systems encounter contradictory data, the cleanest architectural decision is to empower the human user to decide.

---

## 5. Challenge 5: Multi-Tenant Data Isolation & Security
- **The Problem:** Users must never be able to view, edit, or delete projects belonging to other users.
- **Why It Was Difficult:** If controllers query models using global lookups like `BusinessProject::findOrFail($id)`, an attacker can guess IDs to access other users' data (Insecure Direct Object Reference - IDOR).
- **The Solution Implemented:**
  1. Every controller method queries models through the authenticated user relationship:
     `auth()->user()->projects()->findOrFail($id)`.
  2. Unauthorized attempts return HTTP 404, revealing zero information about whether the requested resource exists.
- **Files Involved:** `app/Http/Controllers/ProjectController.php`, `tests/Feature/MultiUserSecurityTest.php`.
- **Trade-off:** All database lookups must explicitly trace back to `auth()->user()`.
- **Lesson Learned:** Scope all queries through the authenticated user relationship to eliminate IDOR vulnerabilities by design.

---

## 6. Challenge 6: Zero-Downtime High Availability via Deterministic Fallback
- **The Problem:** Third-party AI APIs can experience rate limits (HTTP 429), timeouts, or global service outages.
- **Why It Was Difficult:** If website generation depends entirely on an external API, your application goes down whenever that API has an outage.
- **The Solution Implemented:**
  1. Created a dual-tier generation engine in `WebsiteGenerationService.php`.
  2. If Gemini is unconfigured, times out, or fails after retries, the app automatically switches to the built-in deterministic fallback generator.
  3. The fallback engine builds a complete, responsive site layout using verified facts in under 2ms.
- **Files Involved:** `app/Services/WebsiteGenerationService.php`, `app/Services/GeminiService.php`.
- **Trade-off:** Fallback copy is more formulaic than Gemini's creative phrasing, but the application never fails.
- **Lesson Learned:** Always design mission-critical features with an offline, deterministic fallback.

---

## 7. Challenge 7: Parsing Unreliable LLM Outputs (Markdown Code Fences)
- **The Problem:** When instructed to return JSON, LLMs frequently wrap the response in markdown code blocks (` ```json ... ``` `), which breaks standard JSON decoders.
- **Why It Was Difficult:** Standard `json_decode()` fails on markdown blocks, causing silent generation failures.
- **The Solution Implemented:**
  1. Configured Gemini with `responseMimeType: 'application/json'`.
  2. Added defensive string trimming in `GeminiService.php` to strip leading and trailing backticks and `json` keywords before decoding.
- **Files Involved:** `app/Services/GeminiService.php`.
- **Trade-off:** Adds string processing overhead before JSON parsing.
- **Lesson Learned:** Treat LLM outputs as untrusted user input that must be sanitized before processing.

---

## 8. Challenge 8: Running Nginx and PHP-FPM Inside a Single Docker Container
- **The Problem:** Render web services run a single container exposing one port, but Laravel requires both a web server (Nginx) and a FastCGI processor (PHP-FPM).
- **Why It Was Difficult:** Standard Linux containers are designed to run one process per container.
- **The Solution Implemented:**
  1. Used **Supervisord** as the container's PID 1 process.
  2. Configured Supervisord to launch, monitor, and restart both Nginx and PHP-FPM.
  3. Created an entrypoint script that dynamically injects Render's `$PORT` into the Nginx configuration at startup.
- **Files Involved:** `Dockerfile`, `docker/supervisord.conf`, `docker/entrypoint.sh`, `docker/default.conf.template`.
- **Trade-off:** Slightly larger container image compared to a single-process container.
- **Lesson Learned:** Supervisord is the ideal process manager for running web server and FastCGI worker pairs in containerized environments.

---

## 9. Challenge 9: Testing AI Workflows Without Live Network Calls
- **The Problem:** Automated test suites must run quickly, reliably, and offline, without calling paid Google Gemini endpoints.
- **Why It Was Difficult:** Testing prompt construction, JSON parsing, error handling, and retry logic requires realistic AI responses.
- **The Solution Implemented:**
  1. Utilized Laravel's `Http::fake()` to intercept outbound HTTP calls to Google's API during testing.
  2. Built test sequences simulating rate limit errors (HTTP 429) followed by successful JSON responses to verify exponential backoff.
- **Files Involved:** `tests/Feature/GeminiIntegrationTest.php`.
- **Trade-off:** Tests verify the integration layer, but do not test Google's live server status.
- **Lesson Learned:** Mocking external APIs creates fast, deterministic, and free test suites that run anywhere.

---

## 10. Challenge 10: Live Split-Screen Website Editing Without Server Latency
- **The Problem:** Waiting for a server response on every keystroke in the website editor creates noticeable typing lag.
- **Why It Was Difficult:** The preview must update instantly while preserving the ability to save all changes to the database cleanly.
- **The Solution Implemented:**
  1. `Editor.tsx` initializes local React state with the server-supplied `sections_data`.
  2. Keystrokes update local React state immediately, providing real-time visual feedback in the preview panel.
  3. A single "Save Changes" button dispatches an asynchronous Inertia `router.patch()` request to persist changes to PostgreSQL.
- **Files Involved:** `resources/js/Pages/Projects/Editor.tsx`, `app/Http/Controllers/ProjectController.php`.
- **Trade-off:** Unsaved changes exist only in browser memory until the user clicks "Save".
- **Lesson Learned:** Separate interactive UI state from persistent database state for optimal user experience.

---

## 3. Key Takeaway

Real-world software engineering is about making **informed architectural trade-offs**: building defensive boundaries around third-party APIs, securing network perimeters against SSRF, and isolating tenant data by design.

---

## 4. Quick Self-Check Questions

1. How did VerityWeb solve the problem of LLMs wrapping JSON in markdown fences?
2. What are the four layers of defense against SSRF in `SourceResearchService`?
3. Why did we use Supervisord in the Docker container?
4. How does `Editor.tsx` eliminate typing lag during live preview editing?
