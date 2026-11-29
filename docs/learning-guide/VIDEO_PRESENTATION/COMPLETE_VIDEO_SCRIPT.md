# Complete Video Presentation Script (7–10 Minutes)

This script is structured for a comprehensive technical demonstration. It allows you to speak naturally, confidently, and authoritatively about your engineering work.

---

## Section 1: Introduction & The Core Problem (0:00 – 1:30)

**What is on screen:** 
Landing page of VerityWeb (`https://verityweb.onrender.com/login`) or the GitHub repository README.

**What you say:**
> "Hello! Today I'm excited to present **VerityWeb**, an evidence-grounded AI website builder designed specifically for local small businesses.
> 
> Small business owners—like bakeries, auto shops, dentists, and cafes—face a major dilemma when creating an online presence. Traditional tools like WordPress or Wix require hours of manual design and copywriting that busy owners simply don't have time for. 
> 
> On the other hand, generic AI website generators sound great, but they suffer from a dangerous flaw: **they hallucinate**. They invent fake phone numbers, fabricate operating hours, and even make up customer reviews. For a real business, a customer showing up when you're closed or calling a fake number destroys trust.
> 
> I built VerityWeb around one non-negotiable core principle: **VerityWeb must never invent business facts**. It ingests real business documents—like digital PDF menus and existing websites—extracts verified facts, lets the owner confirm them, and uses Google Gemini to write structured, professional copy grounded strictly in verified truth."

---

## Section 2: Technology Stack & System Architecture (1:30 – 3:00)

**What is on screen:**
Switch to the System Architecture diagram or project overview in the learning guide.

**What you say:**
> "Before I demonstrate the application, let me briefly explain the technical architecture.
> 
> On the backend, I used **Laravel 13 with PHP 8.3**. Laravel handles our core routing, authentication, business services, and database queries.
> 
> For the frontend, I chose **React 18 with TypeScript** and **Tailwind CSS**, connected directly to Laravel using **Inertia.js v2**. Inertia allowed me to build a seamless Single Page Application with instant page transitions and live split-screen editing without the overhead of building and maintaining a separate REST API layer.
> 
> For our database, I used **PostgreSQL hosted on Supabase**, storing user accounts, project metadata, and structured JSON sections.
> 
> For the AI layer, I integrated **Google Gemini 1.5 Flash** with structured JSON output schemas.
> 
> And for deployment, the entire application is containerized using **Docker on Alpine Linux**, running **Nginx** and **PHP-FPM** orchestrated by **Supervisord**, hosted live on **Render** with automated GitHub CI/CD."

---

## Section 3: Live Walkthrough — Authentication & Dashboard (3:00 – 4:15)

**What is on screen:**
Log in to VerityWeb. The browser navigates smoothly to `/dashboard`.

**What you say:**
> "Let's see it in action. I'll log in to my account. 
> 
> Notice how fast the dashboard loads. The root URL automatically routes guests to the login page and authenticated users to the dashboard. 
> 
> Here on the dashboard, we see strict multi-tenant isolation. All project queries are scoped directly to the authenticated user's ID, ensuring User A can never inspect or alter User B's projects.
> 
> I have a project here for **'Golden Crust Bakery'**, a local artisan bakery in Austin, Texas. Let's create a new project to see the ingestion workflow."

---

## Section 4: Multi-Source Intake & Security (4:15 – 5:30)

**What is on screen:**
Open `/projects/create`. Fill in business name, city, category, a website URL, and upload a sample menu PDF.

**What you say:**
> "On the intake screen, the business owner provides their basic identity: name, location, and category. But they can also provide supporting evidence: an external website URL, and digital PDF files like menus or price lists.
> 
> From an engineering perspective, allowing users to submit external URLs is a major security risk because of **Server-Side Request Forgery (SSRF)**. If a malicious user entered an internal cloud metadata address like `169.254.169.254`, they could compromise cloud infrastructure.
> 
> To solve this, I built a multi-layer SSRF defense in our `SourceResearchService`: it resolves domain names before fetching, filters out private RFC 1918 subnets and cloud metadata endpoints, disables automated HTTP redirects to inspect intermediate hops, and caps payloads at 2 megabytes.
> 
> Let's submit this form and let the pipeline extract the facts."

---

## Section 5: The Fact Verification & Conflict Engine (5:30 – 6:45)

**What is on screen:**
The browser redirects to `/projects/{id}/review`. Show the confidence scores and conflict resolution cards.

**What you say:**
> "Now we reach the heart of VerityWeb: the **Fact Verification Screen**.
> 
> Rather than blindly trusting automated extraction, VerityWeb acts as a 'human-in-the-loop' verification gate. 
> 
> Every extracted item—phone number, address, product offerings—is assigned a confidence score and linked to its source evidence.
> 
> Look right here: VerityWeb detected a **conflict** in operating hours. The website stated the bakery closes at 8 PM, but the uploaded PDF menu says 9 PM. The system highlights this in amber and asks the owner to choose the canonical truth. 
> 
> I'll select 9 PM and click Confirm. Now, all verified facts have `is_confirmed = true`. Only confirmed facts will ever be sent to the AI."

---

## Section 6: AI Synthesis & Deterministic Fallback (6:45 – 8:00)

**What is on screen:**
Click "Generate Website". Show the generation progress screen and transition to `/projects/{id}/editor`.

**What you say:**
> "When I click 'Generate Website', our `WebsiteGenerationService` constructs a structured prompt commanding Gemini: *'You are VerityWeb's Grounded Synthesis Engine. NEVER INVENT BUSINESS FACTS.'*
> 
> We configure Gemini with a low temperature of 0.1 and strict JSON output schemas. 
> 
> Crucially, I also engineered a **Deterministic Fallback Engine**. If Gemini is unavailable, rate-limited, or unconfigured, the application automatically builds a complete, professional website deterministically in under 2 milliseconds. The user experience never breaks.
> 
> And here we are in the **Live Website Editor**!"

---

## Section 7: Live Editor & Public Publishing (8:00 – 9:15)

**What is on screen:**
Demonstrate editing a headline in the left sidebar; show the right preview updating live. Click "Publish Website" and open `/sites/golden-crust-bakery`.

**What you say:**
> "The editor features a split-screen design. On the left, we have section controls for Hero, Story, Offerings, and Operating Hours. On the right, we have a live real-time preview.
> 
> When I edit the headline here, React updates the local state immediately with zero typing lag. We also have section visibility toggles and single-section AI regeneration if the owner wants to polish copy with a custom prompt.
> 
> When the owner is satisfied, they click 'Publish Website'. In the database, `is_published` is set to `true`, and the site is immediately accessible at this clean public slug: `/sites/golden-crust-bakery`.
> 
> Let's open the public link. Here is the live site! It is clean, accessible, fully responsive on mobile viewports, and every phone number, hour, and product is 100% accurate."

---

## Section 8: Quality Assurance & Conclusion (9:15 – 10:00)

**What is on screen:**
Switch briefly to the terminal showing `php artisan test` (61 passed) or GitHub repository.

**What you say:**
> "To guarantee production reliability, the project includes an automated test suite of **61 tests and 223 assertions** covering multi-user isolation, upload safety, and mocked Gemini API responses, alongside strict TypeScript compilation.
> 
> In summary, VerityWeb solves a real, painful problem for local business owners by combining the speed of generative AI with the strict truthfulness of grounded fact verification.
> 
> Thank you so much for your time, and I'd be happy to answer any questions!"
