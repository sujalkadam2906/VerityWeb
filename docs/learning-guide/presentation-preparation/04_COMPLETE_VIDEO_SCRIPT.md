# VerityWeb — Complete Video Demonstration Script (8–12 Minutes)

**Author / Presenter:** Sujal Kadam  
**Project:** VerityWeb — Truth-First AI Website Engine Grounded in Business Evidence  
**Target Duration:** 8 to 12 Minutes  
**Video Resolution:** 1080p (1920x1080) at 60 FPS  
**Target Audience:** Senior Software Engineers, Technical Hiring Managers, System Architects

---

## Video Structure & Timeline Overview

| Section | Topic | Timestamp | Key Visual / Action |
| :---: | :--- | :---: | :--- |
| **Part 1** | Introduction & The Core Problem | 0:00 – 1:30 | Facecam + Welcome screen + Real-world context |
| **Part 2** | Product Requirements & User Flow | 1:30 – 2:45 | Architecture slide / PRD diagram |
| **Part 3** | Architecture & Core Engineering Decisions | 2:45 – 4:15 | High-level system architecture diagram |
| **Part 4** | Live Product Demonstration (The Happy Path) | 4:15 – 7:30 | Live browser demo (Intake, Review, Generation, Editor, Public) |
| **Part 5** | Deep Technical Code Walkthrough | 7:30 – 9:30 | VS Code (Pure-PHP extractor, SSRF defense, Grounding prompt) |
| **Part 6** | Security, Reliability & Engineering Limitations | 9:30 – 10:45 | Terminal test suite + Ephemeral disk durability explanation |
| **Part 7** | Conclusion, Key Learnings & Future Roadmap | 10:45 – 12:00 | Facecam + Final thoughts + GitHub repo link |

---

## PART 1: Introduction & The Core Problem (0:00 – 1:30)

### [CAMERA: Facecam on full screen, clean audio, professional framing]

**[0:00 - 0:25] Hook & Introduction**  
"Hi everyone, my name is Sujal Kadam, and today I'm demonstrating **VerityWeb**—a production-grade website generation engine that I built to solve one of the most critical flaws in modern generative AI: **hallucination and untruthful business claims**."

### [SCREEN: Switch to Screen Share showing the VerityWeb landing page at `https://verityweb.onrender.com`]

**[0:25 - 0:55] The Problem with Existing AI Builders**  
"If you test almost any popular AI website builder today, you will notice a huge problem. You enter the name of a local hotel or restaurant, and within seconds it generates a visually generic template. But when you inspect the content, it has completely fabricated business operating hours, invented an Olympic-sized swimming pool that doesn't exist, made up pricing tiers, and created fake customer reviews.

For an actual business owner—like a boutique hotel, dental clinic, or regional restaurant—publishing an AI-hallucinated website creates legal liability, customer confusion, and severe reputational damage."

### [SCREEN: Highlight the VerityWeb brand logo and tagline: "Truth-First AI Website Engine Grounded in Business Evidence"]

**[0:55 - 1:30] VerityWeb's Core Value Proposition**  
"I built VerityWeb on a **truth-first, evidence-grounded paradigm**. 
Instead of asking an AI model to guess facts out of thin air, VerityWeb ingests raw business documents—like PDF brochures, price lists, and existing websites. It extracts raw text and embedded photographs, verifies discrete business facts, detects contradictions across sources, and synthesizes a high-fidelity website using Google Gemini with strict grounding constraints. If a claim lacks confirmed evidence, it is strictly omitted.

Let's look at how the system was designed."

---

## PART 2: Product Requirements & User Flow (1:30 – 2:45)

### [SCREEN: Display PRD User Journey Diagram or Flowchart]

**[1:30 - 2:05] Target Users & Functional Requirements**  
"When I drafted the Product Requirements Document, I focused on local business owners and independent professionals. These users typically don't have $5,000 for a custom agency, they don't have 40 hours to configure WordPress plugins, but they *do* already have printed flyers, PDF menus, and social profiles.

The core functional requirements were clear:
1. **Multi-Source Evidence Ingestion:** Allow users to upload PDFs and provide existing web URLs.
2. **Automated Evidence Extraction:** Decompress PDF binaries to extract text and embedded raster photographs.
3. **Fact Conflict Verification:** Identify contradictory information—such as mismatched phone numbers—and let the owner pick the truth before any website is created.
4. **Studio Customization:** Provide a dual-pane live editor with real-time responsive viewport previews and cohesive design themes."

**[2:05 - 2:45] The Non-Functional Requirements**  
"From an engineering standpoint, the non-functional requirements were equally rigorous:
- **Zero Hallucination:** The system must never invent amenities or policies.
- **SSRF Hardening:** URL crawling must prevent attackers from probing internal networks or cloud metadata endpoints.
- **Cloud Durability:** Because platforms like Render use ephemeral filesystems where container disks are wiped on deployment restarts, media assets had to survive restarts without requiring expensive third-party storage.
- **Sub-Second Performance:** Public sites had to load instantly without heavy database JOIN bottlenecks."

---

## PART 3: Architecture & Engineering Decisions (2:45 – 4:15)

### [SCREEN: Display System Architecture Diagram from `02_TECHNICAL_ARCHITECTURE.md`]

**[2:45 - 3:20] High-Level Tech Stack & Modular Monolith**  
"Let's look at the technical architecture. 
VerityWeb is engineered as a **Modular Monolith** using **Laravel 13** on PHP 8.3, paired with **React 18** and **TypeScript** via the **Inertia.js v2** protocol, backed by **PostgreSQL on Supabase** and containerized via **Docker**.

Why a Modular Monolith? Because VerityWeb's primary challenge is data integrity and evidence provenance. By keeping document parsing, fact verification, and AI synthesis within a single application process, I can wrap the entire multi-source ingestion pipeline in atomic database transactions (`DB::transaction`). If a corrupt file causes a failure midway, the transaction rolls back cleanly—preventing orphaned records and ghost projects."

**[3:20 - 3:50] Inertia.js v2 & Hybrid PostgreSQL Model**  
"For the frontend, I chose **Inertia.js v2** over a decoupled REST API. Inertia gives us the snappy, single-page reactive experience of React—essential for our live Studio Editor—while keeping route definitions, authentication, and session security on the Laravel backend.

For data storage, I adopted a **hybrid document-relational model**. Business identity, ownership, and fact conflicts are modeled in relational tables with foreign keys. But the website section tree and theme settings are stored in PostgreSQL **JSONB columns**. This allows our Studio Editor to reorder or toggle sections in a single atomic query, and allows public websites to load in under 50 milliseconds with zero database JOINs."

**[3:50 - 4:15] Pure-PHP Document Engine & Grounded AI**  
"Two other key decisions:
First, rather than shelling out to external Linux binaries like `pdfimages`—which can be missing in Docker containers and pose shell injection risks—I wrote a **pure-PHP raster byte stream parser** that decodes JPEG streams directly in memory.
Second, for AI generation, I connect to **Google Gemini 1.5 Flash** using low temperature and a rigid JSON schema, backed by a deterministic offline fallback synthesizer that ensures 100% uptime if the AI API is ever unreachable.

Now, let's see this in action."

---

## PART 4: Live Product Demonstration (4:15 – 7:30)

### [SCREEN: Switch to browser tab at `http://127.0.0.1:8000` or production URL]
### [ACTION: Click 'Dashboard' / Login as test user]

**[4:15 - 4:45] Step 1: The Project Dashboard & Creation**  
"Here is the VerityWeb Dashboard. You can see our existing projects with their status badges, published URLs, and quick actions.

Let's create a new business project by clicking **New Project**.
For this demonstration, I'm using a real-world test dataset for a boutique hospitality business called **Hotel Impression Lodging Deluxe**, based in historic Aurangabad."

### [ACTION: Fill in the Intake Form]
- Business Name: `Hotel Impression Lodging Deluxe`
- Category: `Hotel / Lodging`
- City: `Aurangabad`
- Physical Address: `Station Road, Near Railway Station`
- Phone: `+91 98220 12345`
- Website URL: `https://hotel-impression.example.com`
### [ACTION: Drag and drop the test PDF file `hotel_impression_brochure.pdf` into the file uploader]

**[4:45 - 5:25] Step 2: Intake Submission & Multi-Source Processing**  
"Notice what I've provided: basic business details, a target website URL to research, and an uploaded PDF brochure containing room descriptions and photographs.

When I click **Create Project & Process Evidence**, the backend controller kicks off our transactional pipeline:
1. It validates inputs and opens an atomic database transaction.
2. The `DocumentProcessingService` decompresses the PDF, extracts raw text, and scans for DCTDecode streams to pull out embedded photographs.
3. The `SourceResearchService` validates the URL against SSRF attacks and extracts website content.
4. The `FactExtractionService` classifies entities and compares facts across all sources."

### [ACTION: Click 'Create Project & Process Evidence'. Page transitions to `/projects/{id}/review`]

**[5:25 - 6:05] Step 3: Fact Review & Conflict Resolution**  
"The processing is complete, and we are now on the **Fact Review Screen**.
Look right here at this **Discrepancy Card**.
The system detected a conflict!
In the intake form, I entered `+91 98220 12345`. But inside the uploaded PDF brochure, our text extractor found a different number: `+91 98220 99999`.

In standard AI builders, the model would arbitrarily pick one number or combine them. But VerityWeb adheres to the **Human-in-the-Loop** principle. It flags the conflict in PostgreSQL and presents this card.
I'll select the intake number as the canonical truth and click **Confirm & Continue**."

### [ACTION: Select the canonical fact, click 'Confirm & Continue'. Transitions to Generation Screen]

**[6:05 - 6:40] Step 4: Grounded Website Synthesis**  
"Now we arrive at the Generation stage. 
When I click **Generate Website**, `WebsiteGenerationService` collects only the confirmed facts and extracted photos. It constructs a prompt with strict negative constraints: *'Do not invent swimming pools, do not invent fake reviews, do not create unverified amenities.'*
It sends this to Gemini 1.5 Flash in structured JSON mode."

### [ACTION: Click 'Generate Website'. Progress indicator animates for ~2 seconds, then seamlessly redirects to `/projects/{id}/editor`]

**[6:40 - 7:15] Step 5: Studio Website Editor Walkthrough**  
"In less than 3 seconds, our website is generated, and we are inside the **Studio Website Editor**.
Let's look at what was built:
- **Hero Section:** Clean title, verified location badge, and CTA.
- **Accommodations:** Deluxe AC and Executive rooms with verified amenities extracted from the PDF brochure.
- **Amenities Grid:** Wi-Fi, 24-hour front desk, power backup—every single item is grounded in evidence.
- **Policies & FAQs:** Exact check-in times and house rules.
- **Contact Section:** Contains our confirmed telephone number and address.

Notice what is *not* here: no fake 5-star TripAdvisor quotes, no invented spa facilities. Only the truth."

### [ACTION: In the Editor left drawer, click on 'Themes']
### [ACTION: Switch theme from 'Elegant Premium' to 'Bold Contemporary (Midnight)']

**[7:15 - 7:35] Step 6: Theme Engine & Responsive Viewport Simulation**  
"Now watch the design system in action.
I'll switch the theme to **Bold Contemporary / Midnight**.
Notice how the entire visual language updates instantly: deep dark slate backgrounds, glowing accent borders, and updated typography—with zero layout shift and zero page reload.

Next, look at the top toolbar. I can toggle from **Desktop** to **Tablet (768px)**, and to **Mobile (390px)**.
This isn't just an iframe or a scaled-down desktop view—this is a realistic responsive viewport container. You can see the mobile hamburger menu, stacked cards, and thumb-friendly touch targets."

### [ACTION: Click 'Publish Website' in the top right. Success modal appears with live URL `/sites/hotel-impression`]
### [ACTION: Open the public URL `/sites/hotel-impression` in a new browser tab]

**[7:35 - 7:55] Step 7: The Public Website**  
"I'll click **Publish Website**, and open the public route.
Here is the live public site. It loads in under 50 milliseconds.
Notice that the public website looks 100% identical to the editor preview because both views are rendered by our shared `PublicSiteView.tsx` component.
The site includes proper OpenGraph meta tags, accessible contrast ratios, and responsive touch navigation."

---

## PART 5: Deep Technical Code Walkthrough (7:30 – 9:30)

### [SCREEN: Switch to VS Code]

**[7:30 - 8:05] Code Walkthrough 1: Pure-PHP JPEG Stream Extractor**  
"Now let's examine the actual code.
Let's open `app/Services/DocumentProcessingService.php` at line 140.

Here is the `extractPdfImages` method that I wrote.
Instead of calling a shell command like `exec('pdfimages')`, this method reads the raw PDF binary. It scans for the `/Filter /DCTDecode` PDF stream dictionary.
Once located, it searches for the standard JPEG byte markers: `0xFFD8` for the Start of Image, and `0xFFD9` for the End of Image.
It extracts that byte slice and uses PHP's native `getimagesizefromstring()` to inspect the width, height, and aspect ratio.
If the aspect ratio is greater than 1.4 and width exceeds 1000 pixels, it tags it as a `hero_photo`; otherwise, it's a `room_photo` or `gallery_photo`.
Then, it encodes a Base64 string and stores it directly into `business_evidences.metadata` for disaster recovery.
It's pure PHP, completely memory-safe, and has zero external dependencies."

**[8:05 - 8:40] Code Walkthrough 2: SSRF Security Hardening**  
"Next, let's open `app/Services/SourceResearchService.php` at line 55.

Here is `validateUrlSecurity`.
Many developers simply run a regex over user-submitted URLs. But regex is vulnerable to DNS rebinding attacks and decimal IP obfuscation.
Look at what we do here:
1. We parse the URL and verify the scheme is strictly `http` or `https`.
2. We call `dns_get_record()` to resolve the host to its actual IP address *before* opening any socket.
3. Then, in `ipInCidr`, we verify that the IP does not match:
   - `127.0.0.0/8` loopback
   - `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16` private networks
   - and `169.254.0.0/16`, which is the AWS and cloud metadata endpoint.
Only if the destination IP is public and valid do we execute the 5-second HTTP GET request."

**[8:40 - 9:05] Code Walkthrough 3: Grounded Gemini Prompt & Fallback**  
"Now, let's inspect `app/Services/WebsiteGenerationService.php` at line 95.

Here is `buildSynthesisPrompt`.
Look at the strict negative system instruction we inject:
*'You are a truth-grounded website compiler. Use ONLY the confirmed facts provided in the payload. If an amenity or policy is missing, omit the section. Do NOT hallucinate.'*
We pass Gemini a rigid JSON schema specifying each section's structure.

And if Gemini is unreachable or the user hasn't configured an API key, look at line 210: `generateBaselineWebsite`.
This is our deterministic fallback compiler. It takes the confirmed facts and builds the complete website programmatically. The system never crashes with a 500 error."

**[9:05 - 9:30] Code Walkthrough 4: Design Tokens & Shared Component**  
"Finally, in `resources/js/types/theme.ts`, you can see our four theme token definitions.
Each theme defines colors, surface elevations, font families, and border radii.
And in `resources/js/Components/PublicSiteView.tsx`, you can see our unified rendering engine. Notice that the exact same JSX tree handles desktop layouts, tablet viewports, and mobile accordions—guaranteeing 100% visual fidelity between the Studio Editor and the live public site."

---

## PART 6: Security, Reliability & Engineering Limitations (9:30 – 10:45)

### [SCREEN: Switch to VS Code Terminal]
### [ACTION: Run `php artisan test tests/Feature/WebsiteEngine2Test.php`]

**[9:30 - 10:05] Automated Test Verification**  
"To guarantee software quality and prevent regressions, I wrote comprehensive automated feature tests.
Let's run our test suite:
`php artisan test tests/Feature/WebsiteEngine2Test.php`

As you can see, 10 tests and 86 assertions pass in 0.76 seconds.
These tests verify:
- Pure-PHP image extraction from binary PDF fixtures.
- Base64 metadata persistence and lazy rehydration.
- SSRF rejection of loopback and metadata IPs.
- Factual grounding verification—ensuring unsupported amenities are strictly excluded.
- Theme switching and responsive viewport rendering."

**[10:05 - 10:30] Cloud Ephemeral Disk Resilience**  
"Let's discuss how we handle cloud infrastructure reliability.
VerityWeb is hosted on Render. Render uses containerized instances with **ephemeral filesystems**.
When a new container starts, local disk storage is completely wiped.
In `PublicSiteController::asset`, I implemented a **lazy rehydration pattern**.
When a visitor requests an image asset, the controller checks if the physical file exists on disk.
If missing, it queries the Base64 backup from PostgreSQL, writes the binary to disk using `file_put_contents`, and streams the image.
The image self-heals on the new container without requiring expensive third-party S3 infrastructure."

**[10:30 - 10:45] Honest Technical Limitations**  
"As an engineer, it's vital to know your system's current limitations:
1. **PDF Compression Types:** Our pure-PHP image extractor specifically parses DCTDecode JPEG streams. If a PDF uses CCITT Fax compression or JBIG2 encoding, it falls back to Poppler utilities if installed, or logs the limitation.
2. **Context Window on Massive Menus:** For a 50-page restaurant catalog, factual extraction requires chunked map-reduce parsing rather than a single prompt.
3. **Queue Architecture:** In this deployment, processing runs synchronously for free-tier simplicity. At scale, this would be decoupled into background queue workers using Redis and Laravel Horizon."

---

## PART 7: Conclusion & Key Learnings (10:45 – 12:00)

### [CAMERA: Facecam on full screen]

**[10:45 - 11:30] Summary of Accomplishments & Key Learnings**  
"Building VerityWeb taught me several crucial lessons about production software engineering:
First, **AI is only as good as the grounding architecture surrounding it**. The prompt is just 10% of the solution; the other 90% is deterministic parsing, strict validation, conflict detection, and human verification.
Second, **simplicity beats premature complexity**. Choosing a Modular Monolith with Inertia.js and PostgreSQL JSONB allowed me to ship a resilient, high-performance product with zero distributed failure modes.
Third, **defense-in-depth matters**. Implementing pre-DNS SSRF validation, multi-tenant ownership checks, and pure-PHP binary parsing ensured that untrusted user uploads cannot compromise the application."

**[11:30 - 12:00] Closing & GitHub Repository**  
"The entire project is open-source, fully tested, and deployed live.
You can explore the live application at **verityweb.onrender.com**, and view the complete source code, tests, and architectural documentation on GitHub at **github.com/sujalkadam2906/VerityWeb**.

Thank you so much for your time, and I look forward to your questions."

---

## Presenter Delivery Checklist & Tips

- [ ] **Pacing:** Speak at a steady, confident pace (~130 words per minute). Avoid rushing through the architecture section.
- [ ] **Mouse Cursor:** Move the cursor deliberately. When mentioning a UI element (like the Discrepancy Card or Viewport toggle), hover smoothly over it.
- [ ] **Code Zoom:** In VS Code, ensure font size is set to **16px or 18px** so code lines and method names are easily legible on 1080p video.
- [ ] **Audio Clarity:** Use a dedicated USB microphone with noise suppression enabled.
- [ ] **Demo Data:** Keep the Hotel Impression test PDF file on your desktop for quick drag-and-drop.
