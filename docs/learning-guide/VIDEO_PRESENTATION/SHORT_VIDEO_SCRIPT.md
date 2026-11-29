# Short Video Presentation Script (2–3 Minutes)

This high-impact script is designed for quick recruiter screenings, lightning project demos, or time-restricted evaluation slots.

---

## 1. The 30-Second Hook (0:00 – 0:30)

**On Screen:** Landing Page / Dashboard of VerityWeb (`https://verityweb.onrender.com`).

**What you say:**
> "Hi, I'm presenting **VerityWeb**, an evidence-grounded AI website builder for local small businesses. 
> 
> Small business owners struggle to build websites: traditional builders take too much time, while generic AI builders hallucinate fake hours, phone numbers, and reviews that destroy customer trust. 
> 
> I built VerityWeb on one strict principle: **never invent business facts**. It extracts facts from authentic documents like menus and websites, lets the owner confirm them, and generates a beautiful, 100% accurate website."

---

## 2. Ingestion & Fact Verification (0:30 – 1:15)

**On Screen:** Click into a project and show the Fact Review Screen (`/projects/{id}/review`).

**What you say:**
> "Here on the review screen, you can see how VerityWeb decomposes uploaded PDF menus and external URLs into atomic facts with confidence scores. 
> 
> Our intake pipeline includes multi-layer **Server-Side Request Forgery (SSRF)** defenses that block private IP ranges and cloud metadata endpoints. 
> 
> When different sources disagree—like conflicting closing times—VerityWeb detects the contradiction and asks the owner to resolve it before any website copy is generated."

---

## 3. Grounded AI Generation & Live Editor (1:15 – 2:00)

**On Screen:** Open the Live Website Editor (`/projects/{id}/editor`). Change a headline, show the right preview updating live, then click "Publish".

**What you say:**
> "When the owner confirms the facts, we call **Google Gemini 1.5 Flash** using strict structured JSON schemas and a zero-hallucination system prompt. If the AI service is ever offline, our built-in **deterministic fallback engine** automatically constructs the website without failing.
> 
> In this split-screen editor, owners can tune headlines with instant live preview, toggle section visibility, and even regenerate single sections with custom AI prompts."

---

## 4. Live Public Result & Architecture Wrap-Up (2:00 – 2:30)

**On Screen:** Open the published public website at `/sites/{slug}`.

**What you say:**
> "With one click, the site is live at a clean public URL. It's fast, mobile-responsive, and contains only verified, genuine business facts.
> 
> The application is built with **Laravel 13, React 18, TypeScript, Inertia.js v2, and PostgreSQL on Supabase**, containerized with **Docker**, and deployed on **Render** with a **61-test automated suite**. 
> 
> Thank you!"
