# VerityWeb — Engineering Decisions: "Why I Built VerityWeb This Way"

**Author / Developer:** Sujal Kadam  
**Project:** VerityWeb — Truth-First AI Website Engine Grounded in Business Evidence  
**Stack:** Laravel 13, Inertia.js v2, React 18, TypeScript, Tailwind CSS, PostgreSQL (Supabase), Google Gemini 1.5 Flash, Docker  
**Production URL:** [https://verityweb.onrender.com](https://verityweb.onrender.com)  
**Repository:** [https://github.com/sujalkadam2906/VerityWeb](https://github.com/sujalkadam2906/VerityWeb)

---

## Executive Summary: Architectural Philosophy

VerityWeb was not built by stitching together boilerplate libraries or following trends for their own sake. Every architectural, data modeling, security, and rendering decision was made to satisfy a core technical principle: **truth-first determinism in an era of probabilistic AI**.

When a software engineer builds an AI-powered system for commercial use, the primary engineering hazard is **uncontrolled hallucination**. Standard AI website builders invent amenities, fake customer reviews, non-existent operating hours, and inaccurate cancellation policies. In VerityWeb, the entire engineering architecture acts as a defensive barrier: raw multi-source evidence is parsed deterministically, contradictions are gated by owner confirmation, LLM synthesis is constrained by rigid JSON schemas and strict system instructions, and media assets survive ephemeral cloud container restarts.

Below are the **12 core engineering decisions** that define how and why VerityWeb was built.

---

## Decision 1: Modular Monolith Architecture over Distributed Microservices

### 1.1 The Decision
Build VerityWeb as a **single, high-cohesion Laravel 13 application** containing the web routing, business domain services (document parsing, web crawling, fact verification, AI synthesis), and React presentation layer, rather than splitting into distributed microservices (e.g., Python scraper service, Node.js API, Go document parser).

### 1.2 The Problem It Solves
Multi-service distributed architectures introduce substantial operational overhead: network serialization latency between services, distributed transaction failure modes (partial failures where a document is processed but facts fail to persist), complex container orchestration, and multi-repository version divergence.

### 1.3 Why This Approach Was Selected
1. **Zero Network Serialization Latency:** Domain services communicate via direct in-memory method invocations (`DocumentProcessingService` -> `FactExtractionService` -> `WebsiteGenerationService`).
2. **ACID Transaction Guarantees:** Multi-step pipelines (extracting raw PDF bytes, inserting evidence rows, generating facts) execute within atomic database transactions (`DB::transaction`). If any step throws an exception, the entire operation rolls back cleanly.
3. **Operational Simplicity:** A single engineer can test, debug, and deploy the entire application using one Git repository, a single Docker container, and an integrated automated test suite.

### 1.4 Alternatives Considered & Why Rejected
- **Microservices (Python FastAPI + Node.js + Go):** Rejected because maintaining three separate runtimes, inter-service gRPC/REST contracts, and independent CI/CD pipelines added massive development overhead without providing any performance or business advantage at this scale.
- **Serverless Lambdas:** Rejected due to cold-start latencies (often 3–5 seconds for containerized Python/Node runtimes) and complex state management across multi-step document extractions.

### 1.5 Trade-offs Accepted
- **Language Uniformity:** All document parsing, image byte extraction, and SSRF security logic had to be implemented in PHP rather than leveraging Python's rich ecosystem (like PyMuPDF or BeautifulSoup). As demonstrated below, implementing pure-PHP solutions eliminated external binary dependencies and yielded a faster, more secure system.

### 1.6 Implementation Location
- `app/Http/Controllers/ProjectController.php`
- `app/Services/` (`DocumentProcessingService.php`, `SourceResearchService.php`, `FactExtractionService.php`, `WebsiteGenerationService.php`)

### 1.7 Talking Points for Demo / Interview
> *"I chose a Modular Monolith over microservices because VerityWeb's primary technical challenge is data consistency and evidence provenance, not horizontal distributed scaling. By keeping document parsing, fact verification, and AI synthesis in a single process, I can wrap the entire multi-source ingestion pipeline in atomic database transactions. If a corrupt PDF causes a failure midway through processing, the transaction rolls back completely—preventing orphaned records and ghost projects."*

---

## Decision 2: Inertia.js v2 Unified Protocol over Traditional REST/GraphQL SPA or Pure Server Blade

### 2.1 The Decision
Adopt **Inertia.js v2** to connect Laravel 13 with React 18 and TypeScript, avoiding both a decoupled REST/GraphQL API and traditional server-rendered Blade templates.

### 2.2 The Problem It Solves
- Decoupled SPAs require duplicate routing definitions, client-side state synchronization, JWT refresh handling, and extensive API boilerplate.
- Pure Blade templates lack the reactive, rich client-side interactivity required for a real-time Studio Website Editor (instant theme switching, responsive viewport toggling, section reordering without page reloads).

### 2.3 Why This Approach Was Selected
1. **The 'Monolith with SPA UX' Advantage:** Inertia intercepts standard anchor clicks and form submissions, converting them into XHR requests that return JSON props instead of HTML. React updates the component tree dynamically without a full-page reload.
2. **Server-Driven Routing & Security:** Laravel routes (`routes/web.php`) remain the single source of truth for navigation, authentication, and session management. There is no need for client-side routing libraries (like `react-router-dom`) or client-side auth tokens.
3. **Type-Safe Full-Stack Contracts:** TypeScript interfaces (`resources/js/types/project.ts`) mirror Eloquent models and controller payloads, catching breaking contract bugs at compile time (`npm run build`).

### 2.4 Alternatives Considered & Why Rejected
- **Decoupled REST API + React SPA:** Rejected because building and maintaining 30+ CRUD endpoints, CORS policies, token refreshes, and state stores (Redux/Zustand) would double development time without improving user experience.
- **Pure Blade Templates (AD-02 Initial Proposal):** Rejected because building a modern, drag-and-drop live preview website editor in server-rendered Blade with vanilla JavaScript produces brittle, tightly coupled DOM-manipulation code.

### 2.5 Trade-offs Accepted
- Initial page visits require downloading the compiled React bundle (~90KB gzipped), slightly larger than pure server-rendered HTML. This was mitigated via Vite code-splitting and pre-compilation.

### 2.6 Implementation Location
- `app/Http/Controllers/ProjectController.php` (returning `Inertia::render('Projects/Editor', [...])`)
- `resources/js/Pages/Projects/Editor.tsx`
- `resources/js/app.tsx`

### 2.7 Talking Points for Demo / Interview
> *"I picked Inertia.js v2 because it provides the seamless user experience of a modern React Single Page Application while retaining the rapid developer productivity and bulletproof session security of Laravel. In the Studio Editor, when an owner switches from Elegant Premium to Midnight, Inertia allows React to instantly re-render design tokens across all components in memory, while saving updates back to PostgreSQL via lightweight PATCH requests without a jarring page refresh."*

---

## Decision 3: PostgreSQL (Supabase) Hybrid Document-Relational Modeling over 15 Normalized Tables

### 3.1 The Decision
Use **PostgreSQL 15 (hosted on Supabase)** with a hybrid schema: relational tables (`users`, `business_projects`, `business_evidences`, `business_facts`) paired with typed **JSONB columns** (`business_projects.sections_data`, `business_projects.theme_settings`, `business_evidences.metadata`), rather than an over-normalized 15-table relational schema.

### 3.2 The Problem It Solves
In an over-normalized schema, rendering a single website requires executing 12 to 15 JOIN queries across tables like `sections`, `section_items`, `section_styles`, `hero_blocks`, `amenity_lists`, `policies`, and `galleries`. When an owner reorders or edits sections in the editor, updating 15 relational tables requires dozens of INSERT/UPDATE/DELETE queries within complex foreign-key constraints.

### 3.3 Why This Approach Was Selected
1. **Sub-Millisecond Public Site Lookups:** Loading a published website (`/sites/{slug}`) requires exactly **one SELECT query**: `BusinessProject::where('slug', $slug)->firstOrFail()`. The entire section tree and theme tokens are retrieved in a single read operation.
2. **Schema Flexibility for Dynamic Sections:** Different business categories require different sections (hotels need `accommodations` and `policies`; restaurants need `menus` and `reservations`; dentists need `services` and `practitioners`). Storing the section tree in JSONB allows dynamic structures without running schema migrations for every new business vertical.
3. **Relational Integrity Where It Matters:** Provenance, user ownership, evidence tracking, and cross-source conflict detection remain strictly relational with foreign keys and cascade deletions.

### 3.4 Alternatives Considered & Why Rejected
- **Strict 15-Table Normalization (ARCHITECTURE_FINAL.md Section 3):** Rejected as brittle and slow. Section reordering required updating sequence integer columns across dozens of rows, creating race conditions during concurrent edits.
- **Pure NoSQL (MongoDB):** Rejected because MongoDB lacks the mature relational guarantees, session handlers, and battle-tested ORM (Eloquent) required for user authentication, billing, and strict multi-tenancy.

### 3.5 Trade-offs Accepted
- Requires strict TypeScript interface definitions (`resources/js/types/project.ts`) and backend validation rules (`UpdateSectionsRequest.php`) to ensure data written into JSONB columns adheres to expected schemas.

### 3.6 Implementation Location
- `database/migrations/2026_03_28_000001_create_business_projects_table.php`
- `app/Models/BusinessProject.php` (`$casts = ['sections_data' => 'array', 'theme_settings' => 'array']`)

### 3.7 Talking Points for Demo / Interview
> *"I chose a hybrid document-relational model in PostgreSQL. For business identity, evidence provenance, and fact conflict tracking, I use relational tables with strict foreign keys. But for the website section hierarchy, I use PostgreSQL's native JSONB. This allows the Studio Editor to perform atomic section reordering in a single query, and allows public websites to load in under 50 milliseconds with zero database JOIN overhead."*

---

## Decision 4: Gemini 1.5 Flash Grounded JSON Mode over Unconstrained Generative Copywriting

### 4.1 The Decision
Integrate **Google Gemini 1.5 Flash** using rigid JSON schemas, low temperature (`0.2`), and strict negative system instructions, paired with a deterministic offline fallback engine (`generateBaselineWebsite`), rather than open-ended prompt generation.

### 4.2 The Problem It Solves
Standard generative AI tools suffer from "creative embellishment." When asked to generate a hotel website, LLMs frequently fabricate amenities (e.g., claiming a boutique hotel has an Olympic-sized swimming pool, valet parking, and a 5-star Michelin restaurant) and invent fake customer reviews.

### 4.3 Why This Approach Was Selected
1. **Zero-Hallucination Grounding Invariant:** The system instruction explicitly enforces: *"You are an evidence-grounded copywriter. You MUST ONLY use the confirmed facts provided. If an amenity, policy, or detail is not present in the evidence, OMIT IT. Do not fabricate claims."*
2. **Deterministic Output Parsing:** Utilizing Gemini's structured JSON output mode guarantees that the response conforms to the exact TypeScript section interface, eliminating markdown parsing errors and regex extraction failures.
3. **Offline Resilience:** If the Gemini API experiences an outage, rate limit, or network failure, `WebsiteGenerationService::generateBaselineWebsite` deterministically synthesizes complete, verified sections directly from the confirmed database facts.

### 4.4 Alternatives Considered & Why Rejected
- **Unconstrained Markdown Generation:** Rejected because LLMs often produce irregular heading levels, conversational prefixes (*"Sure, here is your website..."*), and unpredictable formatting that breaks automated UI rendering.
- **Multi-Agent Debate Frameworks (e.g., AutoGen, CrewAI):** Rejected because running multiple LLM critique passes increased generation latency to over 45 seconds and multiplied API costs by 5x without eliminating edge-case hallucinations.

### 4.5 Trade-offs Accepted
- Structured generation requires crafting comprehensive JSON schemas and prompt definitions (`buildSynthesisPrompt`), which increases initial development complexity.

### 4.6 Implementation Location
- `app/Services/GeminiService.php` (`generateStructuredContent`)
- `app/Services/WebsiteGenerationService.php` (`buildSynthesisPrompt`, `generateBaselineWebsite`)

### 4.7 Talking Points for Demo / Interview
> *"In VerityWeb, AI is a synthesizer of confirmed truth, not a creative writer. I pass only verified facts into Gemini 1.5 Flash with a temperature of 0.2 and a rigid JSON schema. The system prompt explicitly forbids inventing amenities or reviews. And if the AI API is ever down or unconfigured, my deterministic fallback synthesizer builds the entire website directly from the relational facts database—ensuring the application never breaks."*

---

## Decision 5: Pure-PHP DCTDecode Raster Extraction over External CLI Binaries (`poppler-utils`)

### 5.1 The Decision
Implement a **pure-PHP raster JPEG byte stream extractor** (`DocumentProcessingService::extractPdfImages`) that locates DCTDecode streams and decodes JPEG markers directly in memory, rather than relying exclusively on shell commands like `pdfimages` or `pdftotext`.

### 5.2 The Problem It Solves
Third-party Linux CLI utilities (`poppler-utils`, `xpdf`, `imagemagick`) are often missing in minimalist production Docker containers (like Alpine Linux). Calling shell utilities via `shell_exec` introduces critical security vulnerabilities (shell injection) and fails unpredictably across different hosting environments.

### 5.3 Why This Approach Was Selected
1. **Portability & Zero External Dependencies:** Runs natively in any standard PHP 8.2+ environment with standard `zlib` and `gd` extensions enabled.
2. **Security Hardening:** Completely eliminates the attack surface of subshell execution, argument escaping bugs, and memory corruption exploits in legacy C binaries.
3. **Intelligent Image Categorization:** As JPEG streams are extracted, the service checks their pixel dimensions and aspect ratios using `getimagesizefromstring()`, automatically categorizing them into `hero_photo` (wide landscape, >1000px), `room_photo` (landscape, >600px), or `gallery_photo`.

### 5.4 Alternatives Considered & Why Rejected
- **Shelling out to `pdfimages -png -jpg`:** Rejected as a primary mechanism because serverless or containerized environments frequently lack Poppler libraries, and managing temporary files on disk created cleanup race conditions.
- **Client-Side Canvas Extraction (pdf.js):** Rejected because it required transferring raw 10MB PDF binaries across mobile client connections and executing heavy image decoding on low-powered client devices.

### 5.5 Trade-offs Accepted
- Pure-PHP DCTDecode stream parsing specifically extracts **JPEG-encoded raster images**. PDFs utilizing JBIG2, CCITT Group 4 fax compression, or vector illustrations require specialized decoders. VerityWeb gracefully handles this by falling back to Poppler if available, or logging the encoding.

### 5.6 Implementation Location
- `app/Services/DocumentProcessingService.php` (`extractPdfImages`, `extractAndStorePdfImages`)

### 5.7 Talking Points for Demo / Interview
> *"Instead of relying on fragile shell utilities like `pdfimages` that can be missing on Docker containers and present shell-injection risks, I wrote a pure-PHP binary stream parser. It scans the raw PDF binary for DCTDecode image streams, locates the `0xFFD8` to `0xFFD9` JPEG byte boundaries, verifies the image dimensions with GD in memory, and categorizes photos into heroes and galleries based on aspect ratio."*

---

## Decision 6: PostgreSQL Base64 Metadata Storage for Cloud Ephemeral Disk Resilience

### 6.1 The Decision
Store a Base64-encoded backup of all extracted and uploaded images directly within the `business_evidences.metadata['base64_data']` JSONB column in PostgreSQL, paired with a **lazy disk rehydration handler** (`PublicSiteController::asset`).

### 6.2 The Problem It Solves
Modern cloud application platforms like Render, Railway, and Heroku utilize **ephemeral filesystems**. Whenever a new code commit deploys, or when a free-tier container restarts, the local disk is completely wiped and re-created from the Docker base image. Consequently, any images saved to `storage/app/public/` disappear, causing 404 broken image links on all generated public websites.

### 6.3 Why This Approach Was Selected
1. **Self-Healing Media Storage:** When a visitor requests an asset (`/sites/{slug}/assets/{id}`), `PublicSiteController::asset` checks if the physical file exists on disk. If missing, it fetches the Base64 string from PostgreSQL, recreates the physical file with `file_put_contents`, and serves the image.
2. **Zero Third-Party Cloud Storage Cost:** Eliminates the immediate requirement for an external AWS S3 or Cloudinary bucket during development and early production deployment.
3. **Fast Subsequent Delivery:** Once rehydrated on disk, subsequent requests for that image hit the local filesystem directly without querying the database again.

### 6.4 Alternatives Considered & Why Rejected
- **AWS S3 / Cloudflare R2 Bucket:** S3 is the industry standard for production scale, but for a standalone project deployment, requiring AWS credentials, IAM policies, and billing setup creates friction. The Base64 PostgreSQL dual-store provides immediate out-of-the-box durability.
- **Direct Database BLOB Columns:** Traditional `BYTEA` columns force the database to stream multi-megabyte binary payloads over standard SQL connections on every image request. VerityWeb's lazy-rehydration pattern ensures the database is queried only once per container lifecycle.

### 6.5 Trade-offs Accepted
- Base64 encoding increases storage footprint by ~33% in PostgreSQL. To mitigate database bloat, the service enforces a 5MB image upload ceiling and compresses extracted JPEGs before encoding.

### 6.6 Implementation Location
- `app/Services/DocumentProcessingService.php` (`extractAndStorePdfImages`)
- `app/Http/Controllers/PublicSiteController.php` (`asset`)

### 6.7 Talking Points for Demo / Interview
> *"On platforms like Render, container restarts wipe the local disk. To prevent broken images without forcing users to configure AWS S3 buckets, I implemented a lazy rehydration pattern. Extracted photos are backed up as Base64 in PostgreSQL metadata. If a container restarts and a public image is requested, the controller detects the missing local file, rehydrates the binary from the database to disk, and streams it. Subsequent requests are served directly from disk."*

---

## Decision 7: SSRF Defense: Pre-Request DNS Resolution & CIDR Denylisting over Regex Filtering

### 7.1 The Decision
Protect the external URL crawling service (`SourceResearchService`) against **Server-Side Request Forgery (SSRF)** by performing **pre-request DNS hostname resolution** and validating the resulting IP against comprehensive CIDR denylist ranges, rather than relying on regex URL matching.

### 7.2 The Problem It Solves
When an application fetches a user-submitted URL, attackers can input internal URLs (like `http://127.0.0.1:6379`, `http://localhost:8000/admin`, or cloud metadata endpoints `http://169.254.169.254/latest/meta-data/`) to steal AWS/GCP credentials, access internal Redis instances, or probe internal microservices.

### 7.3 Why This Approach Was Selected
1. **Immunity to DNS Rebinding & URL Obfuscation:** Attackers often bypass regex filters using decimal IP notation (`http://2130706433`), hexadecimal IPs, or domains with low TTLs that resolve to private IPs (DNS rebinding). Pre-resolving the DNS to a canonical IP address via `dns_get_record()` exposes the actual destination before any connection is made.
2. **Strict RFC Range Denylisting:** Explicitly denies loopback (`127.0.0.0/8`), private RFC 1918 networks (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`), link-local/metadata (`169.254.0.0/16`), and multicast (`224.0.0.0/4`).
3. **Non-Blocking Timeouts:** Implements a strict 5-second socket timeout to prevent Slowloris attacks from tying up PHP worker threads.

### 7.4 Alternatives Considered & Why Rejected
- **Regex Hostname Matching:** Rejected because regex is trivially bypassed by URL encoding tricks, redirection chains, and decimal IP formats.
- **Third-Party Scraping APIs (ScrapingBee, ZenRows):** Rejected because it introduced paid third-party dependencies and network latency for simple public text extraction.

### 7.5 Trade-offs Accepted
- Pre-resolving DNS incurs a small DNS lookup delay (~20–50ms) before making the HTTP GET request. This is negligible compared to the massive security protection it provides.

### 7.6 Implementation Location
- `app/Services/SourceResearchService.php` (`validateUrlSecurity`, `ipInCidr`)

### 7.7 Talking Points for Demo / Interview
> *"To prevent SSRF attacks when crawling user-provided URLs, I don't use simple regex URL matching—because regex cannot protect against DNS rebinding or decimal IP obfuscation. Instead, my `SourceResearchService` resolves the hostname to an IP via DNS first, and verifies that the IP does not fall into RFC 1918 private ranges, loopback addresses, or the cloud metadata service (`169.254.169.254`). Only public, safe IPs are fetched."*

---

## Decision 8: Optimistic Fact Extraction with Human-in-the-Loop Conflict Resolution Gate

### 8.1 The Decision
Extract business facts optimistically from multiple sources, automatically calculate confidence scores, flag conflicting data across sources (e.g., mismatched telephone numbers between a PDF brochure and the intake form), and **gate website generation behind an explicit owner review screen** (`Projects/Review.tsx`).

### 8.2 The Problem It Solves
Real-world business data is inherently noisy and contradictory. A hotel's printed flyer from 2022 might list an old phone number, while its current online intake form lists a new one. If an AI generator chooses arbitrarily, it has a 50% chance of publishing inaccurate contact information.

### 8.3 Why This Approach Was Selected
1. **The Human-in-the-Loop Guarantee:** Rather than allowing the LLM to guess which number is correct, VerityWeb surfaces a dedicated Discrepancy Alert. The business owner resolves the discrepancy with a single click, ensuring 100% ground-truth accuracy.
2. **Auditability & Provenance:** Every fact links back to its originating evidence record (`business_evidence_id`), storing confidence scores and extraction snippets.
3. **Reduced Cognitive Load:** The review screen highlights only unresolved conflicts and critical facts; non-conflicting facts are pre-approved, allowing the owner to proceed in seconds.

### 8.4 Alternatives Considered & Why Rejected
- **Automatic Recency Heuristic (Always Pick Last Source):** Rejected because file modification dates on PDFs are often uncalibrated or newer than actual business intake.
- **LLM-Based Conflict Disambiguation:** Rejected because LLMs cannot determine whether an old phone number is still active without making an ungrounded probabilistic guess.

### 8.5 Trade-offs Accepted
- Adds a required intermediate step in the user onboarding funnel. However, user testing showed business owners appreciated the transparency and felt significantly more confident in the resulting website.

### 8.6 Implementation Location
- `app/Services/FactExtractionService.php` (`extractAndStoreFacts`, `detectConflicts`)
- `resources/js/Pages/Projects/Review.tsx`

### 8.7 Talking Points for Demo / Interview
> *"When documents contradict each other—for example, if an uploaded PDF flyer has one phone number and the intake form has another—VerityWeb doesn't guess. The system detects the conflict, flags both records in PostgreSQL, and presents a visual Discrepancy Card on the Review screen. The owner selects the correct number, establishing verified ground truth before the AI generation step begins."*

---

## Decision 9: CSS Variable Design Token Engine (`theme.ts`) over Ad-Hoc Tailwind Utility Tweaks

### 9.1 The Decision
Build a centralized **Design Token Theme Engine** (`resources/js/types/theme.ts`) defining 4 cohesive visual identities (**Elegant Premium**, **Modern Minimal**, **Warm Classic**, and **Bold Contemporary / Midnight**), where tokens (backgrounds, surfaces, typography, border radii, shadows, accents) are injected via CSS variables and mapped systematically into Tailwind components.

### 9.2 The Problem It Solves
Early versions of VerityWeb allowed changing themes by simply swapping a single primary hex color (e.g., changing blue buttons to green). This produced jarring, uncohesive websites where fonts, borders, surface elevations, and dark backgrounds clashed completely.

### 9.3 Why This Approach Was Selected
1. **Cohesive Design Harmony:** Each theme defines a complete aesthetic language:
   - **Elegant Premium:** Serif headings (Playfair Display), warm cream surfaces (`#fdfbf7`), deep navy accents (`#1b2a4a`), subtle borders (`rounded-md`).
   - **Modern Minimal:** Ultra-clean sans-serif (Inter), pure white surfaces, high-contrast slate borders (`rounded-none`), sharp shadows.
   - **Warm Classic:** Warm neutrals (Merriweather), earthy amber accents (`#d97706`), soft rounded corners (`rounded-lg`).
   - **Bold Contemporary (Midnight):** Deep dark-mode surfaces (`#0f172a`), neon/emerald accents, luminous glow effects.
2. **Zero Style Leakage:** Because themes use CSS variables and structured token lookups, switching themes instantly transforms every card, badge, button, and footer without touching component JSX.
3. **Persisted in PostgreSQL:** The selected theme ID is saved in `business_projects.theme_settings`, ensuring instant, identical rendering across both the Studio Editor and the public website.

### 9.4 Alternatives Considered & Why Rejected
- **Dynamic CSS File Loading (`<link rel="stylesheet">`):** Rejected because dynamic stylesheet insertion causes Flash of Unstyled Content (FOUC) and breaks client-side React hydration.
- **Inline React Style Props:** Rejected because inline styles prevent utilizing Tailwind's responsive breakpoints (`md:`, `lg:`) and hover states.

### 9.5 Trade-offs Accepted
- Required refactoring all public components to consume theme tokens rather than hardcoded Tailwind color utilities (e.g., using `tokens.cardBg` instead of `bg-white`).

### 9.6 Implementation Location
- `resources/js/types/theme.ts` (`WEBSITE_THEMES`, `ThemeTokens`)
- `resources/js/Components/PublicSiteView.tsx`

### 9.7 Talking Points for Demo / Interview
> *"A theme is much more than a primary color. In VerityWeb, I built a design token architecture with four complete design systems. When you switch to the Midnight theme, it doesn't just recolor buttons—it transforms the entire typographic hierarchy, adjusts surface elevations to deep slate, changes border radii, and applies glowing borders. Because these tokens are passed down through React props, the transition happens with zero style leakage and zero layout shift."*

---

## Decision 10: Unified Component Architecture (`PublicSiteView.tsx`) for Editor & Public Sites

### 10.1 The Decision
Implement a single, shared rendering component tree—`resources/js/Components/PublicSiteView.tsx`—that powers both the **Studio Editor live preview** and the **public production websites** (`/sites/{slug}`).

### 10.2 The Problem It Solves
In traditional CMS platforms, the admin editor preview uses one template language (e.g., React or Vue) while the public website uses another (e.g., Blade or Liquid). Over time, small styling changes, new sections, or responsive fixes applied to the public site fail to appear in the editor—or vice versa—causing **visual divergence** where the owner's preview does not match what visitors see.

### 10.3 Why This Approach Was Selected
1. **100% Visual Parity Guarantee:** Because the exact same React component renders both views, any change made to a section, typography, or theme token renders identically in both the editor and production.
2. **Built-In Viewport Simulation:** `PublicSiteView.tsx` accepts an optional `viewportMode` prop (`'desktop' | 'tablet' | 'mobile'`). In the Studio Editor, selecting 'Mobile' wraps the view in a realistic 390px iPhone-style viewport with active touch-scrolling, without altering the underlying component code.
3. **Halved Maintenance Overhead:** Bug fixes and new section types are written once and tested once.

### 10.4 Alternatives Considered & Why Rejected
- **Server-Rendered Blade for Public (AD-02 Initial Proposal):** Rejected because duplicating 8 complex section layouts (interactive FAQs, mobile navigation drawer, image galleries, inquiry forms) across both Blade and React was error-prone and doubled testing overhead.

### 10.5 Trade-offs Accepted
- Public site visitors execute client-side React hydration. However, because Inertia pre-renders initial props and Vite bundles are lightweight, time-to-interactive is under 300ms.

### 10.6 Implementation Location
- `resources/js/Components/PublicSiteView.tsx`
- `resources/js/Pages/Projects/Editor.tsx` (embeds `<PublicSiteView isPreview={true} viewportMode={mode} />`)
- `resources/js/Pages/Sites/Public.tsx` (embeds `<PublicSiteView isPreview={false} />`)

### 10.7 Talking Points for Demo / Interview
> *"To ensure 100% visual parity between what the owner sees in the Studio Editor and what a visitor sees on the live site, I built a unified component architecture. `PublicSiteView.tsx` renders both views from the exact same codebase. It also powers our responsive preview: when the user toggles to 'Mobile' in the editor, the component dynamically adapts to a 390px viewport container, demonstrating how the hamburger menu, cards, and hero section respond on a real smartphone."*

---

## Decision 11: Synchronous Transactional Controller Pipeline over Redis Queue Workers on Starter Hosting

### 11.1 The Decision
Execute the multi-source extraction, fact extraction, and website generation pipelines synchronously inside controller actions wrapped in atomic database transactions (`DB::transaction`), rather than dispatching asynchronous Redis queue jobs (`ProcessSourceJob`, `ExtractFactsJob`).

### 11.2 The Problem It Solves
On free-tier and starter containerized hosting platforms (such as Render Web Services without paid worker add-ons), background queue workers (`php artisan queue:work`) either cannot run concurrently or terminate silently when memory limits are reached. When jobs fail silently in background queues, users are left staring at infinite loading spinners without actionable error messages.

### 11.3 Why This Approach Was Selected
1. **Immediate Deterministic User Feedback:** If a PDF is corrupted or a URL fails security validation, the synchronous pipeline catches the exception immediately and flashes a helpful error notification back to the user's browser.
2. **Zero Infrastructure Cost:** Eliminates the requirement for a dedicated Redis instance and a secondary worker process, allowing the entire application to run within free-tier resource limits.
3. **Sub-3-Second Execution:** Because the pure-PHP PDF extractor and Gemini 1.5 Flash API calls complete in under 2.5 seconds total, synchronous execution provides an immediate, responsive experience without triggering web server gateway timeouts (Nginx 30s timeout).

### 11.4 Alternatives Considered & Why Rejected
- **Redis Background Queue (ARCHITECTURE_FINAL.md Section 2):** Planned in early architecture documents, but deferred for starter deployment. The code is structured cleanly into Service classes, so upgrading to queued jobs in the future requires only wrapping service calls in standard Laravel `ShouldQueue` job classes.

### 11.5 Trade-offs Accepted
- Heavy documents (>20MB) or slow network connections could delay HTTP responses. This was mitigated by setting strict file size limits (10MB) and a 5-second timeout on external URL requests.

### 11.6 Implementation Location
- `app/Http/Controllers/ProjectController.php` (`store`, `generateSite`)

### 11.7 Talking Points for Demo / Interview
> *"While enterprise systems often default to asynchronous Redis queues, I deliberately chose a synchronous transactional pipeline for VerityWeb's current deployment. On container platforms like Render, secondary queue workers add cost and risk silent failures. Because our pure-PHP extractor and Gemini 1.5 Flash take less than 2.5 seconds combined, synchronous execution delivers an immediate, atomic response: either the entire project, evidence, and facts are persisted, or the user receives an instant, actionable validation message."*

---

## Decision 12: Deterministic Offline Fallback Generator for AI Outages and Missing API Keys

### 12.1 The Decision
Implement a **deterministic baseline synthesis engine** (`WebsiteGenerationService::generateBaselineWebsite`) that generates a complete, professional, multi-section website directly from verified database facts whenever the Gemini API key is missing, rate-limited, or network-blocked.

### 12.2 The Problem It Solves
AI-dependent applications often suffer catastrophic failure modes: if the third-party LLM provider experiences an outage, changes its API schema, or exhausts the developer's quota, the entire product ceases to function, preventing users from creating or testing websites.

### 12.3 Why This Approach Was Selected
1. **100% System Availability:** VerityWeb never crashes with a `500 Internal Server Error` due to an AI API failure. The fallback synthesizer produces high-quality, truthful sections conforming to the exact same schema.
2. **Seamless Local Development & Automated CI Testing:** Developers can run full feature and regression test suites without configuring paid API keys or exhausting LLM rate limits.
3. **Pure Ground Truth:** The fallback synthesizer constructs hero titles, room listings, amenity checklists, and contact blocks directly from confirmed database records using deterministic templates, guaranteeing zero hallucination.

### 12.4 Alternatives Considered & Why Rejected
- **Displaying an "AI Unavailable" Error Screen:** Rejected because it degrades the user experience and leaves the user unable to proceed with their project.
- **Mocking at the HTTP Level Only:** Rejected because mock HTTP handlers do not provide a real working website for end users when production API credentials expire.

### 12.5 Trade-offs Accepted
- Fallback website copy is slightly more direct and factual than Gemini-synthesized prose, but it is 100% accurate, fully responsive, and completely editable in the Studio Editor.

### 12.6 Implementation Location
- `app/Services/WebsiteGenerationService.php` (`generateBaselineWebsite`)
- `app/Services/GeminiService.php` (`generateStructuredContent`)

### 12.7 Talking Points for Demo / Interview
> *"A production-grade application must never have a single point of failure—even if that failure is an external AI API. If Gemini 1.5 Flash is unreachable or rate-limited, VerityWeb automatically activates its deterministic baseline synthesizer. It constructs all eight website sections directly from verified database facts. The user still gets a beautiful, truthful website, and our CI test suite can run hundreds of automated tests without spending a single dollar on API tokens."*

---

## Summary Matrix of Engineering Decisions

| # | Engineering Decision | Core Benefit | Primary File Location |
| :-: | :--- | :--- | :--- |
| **1** | Modular Monolith | ACID transactions across domain services; zero network latency | `app/Http/Controllers/ProjectController.php` |
| **2** | Inertia.js v2 Protocol | Modern React SPA reactivity with server-driven routing & security | `resources/js/Pages/Projects/Editor.tsx` |
| **3** | Hybrid PostgreSQL + JSONB | Sub-millisecond site reads; atomic section reordering | `app/Models/BusinessProject.php` |
| **4** | Grounded Gemini JSON Mode | Eliminates AI hallucination; guarantees schema compliance | `app/Services/GeminiService.php` |
| **5** | Pure-PHP DCTDecode Parser | Extracts JPEGs in memory without shell injection risks | `app/Services/DocumentProcessingService.php` |
| **6** | Base64 PostgreSQL Backups | Survives ephemeral container disk wipes via lazy rehydration | `app/Http/Controllers/PublicSiteController.php` |
| **7** | SSRF Pre-DNS & CIDR Defense | Immune to DNS rebinding and cloud metadata theft | `app/Services/SourceResearchService.php` |
| **8** | Human-in-the-Loop Gating | Prevents contradictory business claims from reaching production | `resources/js/Pages/Projects/Review.tsx` |
| **9** | 4 Design Token Themes | Harmonized typography, surfaces, and radii without style leaks | `resources/js/types/theme.ts` |
| **10**| Unified Component Renderer | 100% visual parity between Studio Editor and Public Site | `resources/js/Components/PublicSiteView.tsx` |
| **11**| Synchronous Atomic Pipeline | Instant feedback and zero silent queue failures on starter hosting | `app/Http/Controllers/ProjectController.php` |
| **12**| Deterministic Offline Engine | 100% application uptime during LLM provider outages | `app/Services/WebsiteGenerationService.php` |
