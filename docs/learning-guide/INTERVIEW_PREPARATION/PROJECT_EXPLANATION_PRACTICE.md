# Project Explanation Practice Drills

Practice these three verbal delivery drills out loud until you can speak without hesitation, without checking your notes, and without filler words.

---

## Drill 1: The 30-Second Elevator Pitch

**When to use:** Career fairs, networking events, or quick recruiter phone screenings.

### The Script:
> "VerityWeb is an AI-powered website builder for local small businesses built around a strict zero-hallucination constraint. Unlike generic AI builders that invent fake hours, phone numbers, or reviews, VerityWeb extracts facts from authentic documents like digital PDF menus and websites, surfaces them for owner confirmation, and uses Google Gemini to write structured, professional copy grounded strictly in verified truth. It includes a live split-screen editor, an offline deterministic fallback engine, and automated publishing to public URLs."

---

## Drill 2: The 2-Minute Standard Interview Introduction

**When to use:** When the interviewer says: *"Tell me about the most interesting project on your resume."*

### The Script:
> "The project I'm most proud of is **VerityWeb**, an evidence-grounded website builder for local businesses.
> 
> Small business owners need websites, but traditional builders take hours of manual design time, while generic AI builders hallucinate fake facts—like inventing opening hours or fictitious pricing—which destroys customer trust.
> 
> I built VerityWeb on one strict principle: **never invent business facts**.
> 
> Here's how it works: An owner provides their basic info, a website link, or a PDF menu. Our backend ingests the sources and extracts atomic facts like phone numbers, hours, and product offerings, complete with confidence scores. If there's a conflict across sources—like two different closing times—our system highlights it and asks the owner to resolve the truth.
> 
> Once confirmed, we pass only verified facts to **Google Gemini 1.5 Flash** using strict structured JSON schemas and a low temperature of 0.1. Crucially, I also engineered a **deterministic fallback engine** so if the AI API is ever offline or rate-limited, the application automatically builds the website layout in under 2 milliseconds without failing.
> 
> The owner can then tune copy in a **split-screen live editor**, toggle section visibility, and publish to a live public URL.
> 
> Technologically, it's built with **Laravel 13, React 18, TypeScript, and Inertia.js v2**, backed by **PostgreSQL on Supabase**, containerized with **Docker**, and deployed on **Render** with a **61-test automated suite**."

---

## Drill 3: The 5-Minute Senior Engineering Deep Dive

**When to use:** Deep-dive technical rounds with a Lead Architect or Senior Staff Engineer.

### Structure:
1. **The Architecture (1 minute):**
   - Explain the Monolithic SPA pattern: Laravel 13 + Inertia.js v2 + React 18.
   - Explain why Inertia was chosen over a separate REST API (eliminating duplicate routes, token refreshes, and serialization overhead while preserving SPA speed).
2. **Security & Defensive Ingestion (1.5 minutes):**
   - Deep dive into Server-Side Request Forgery (SSRF) defense in `SourceResearchService.php`.
   - Explain DNS resolution, RFC 1918 private IP filtering, blocking link-local metadata `169.254.169.254`, and manual redirect inspection with 2MB caps.
   - Explain multi-tenant isolation via `auth()->user()->projects()`.
3. **The Grounding Engine & Dual-Tier Generation (1.5 minutes):**
   - Explain the decomposition of `BusinessEvidence` into atomic `BusinessFact` rows with confidence scores.
   - Detail the prompt engineering: system prompt constraint, low temperature (0.1), structured JSON output, and programmatic post-filtering.
   - Explain the deterministic fallback generator for 100% uptime.
4. **DevOps & The Cloud Reverse-Proxy Fix (1 minute):**
   - Describe the Docker container running Alpine Linux, Nginx, and PHP-FPM managed by Supervisord.
   - Detail the investigation and fix of the production 404 bug caused by Render's missing `X-Forwarded-Host` header.
   - Cite the 61-test automated test suite and 223 assertions.

---

## 4. Self-Evaluation Rubric

Record yourself on your smartphone or webcam and evaluate your performance:

| Criteria | 1 (Needs Work) | 2 (Good) | 3 (Mastery) |
| :--- | :--- | :--- | :--- |
| **Clarity** | Mumbles or rushes through technical terms | Clear pronunciation, steady pace | Confident, conversational, authoritative |
| **Problem Focus** | Jumps straight into tech stack without context | Mentions the problem briefly | Clearly frames the problem of AI hallucination |
| **Technical Depth** | Vague ("I used a database and AI") | Mentions specific tools (Postgres, Gemini) | Explains architectural reasons and mechanics |
| **Honesty** | Overstates features (claims OCR or 100% AI perfection)| Acknowledges some limits | Transparently explains boundaries and fallbacks |
