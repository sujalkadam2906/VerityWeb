# Chapter 19 — Complete Project Quick Revision Cheatsheet

## Learning Objective
Review the entire VerityWeb project in under 10 minutes. Use this rapid revision cheatsheet right before a technical interview or video presentation recording.

---

## 1. The 30-Second Elevator Pitch

> **"VerityWeb is an AI-powered website builder for local businesses designed around a strict zero-hallucination constraint. Unlike generic AI tools that invent fake hours, phone numbers, and reviews, VerityWeb ingests real business documents—like digital PDFs and websites—extracts atomic facts, surfaces them for owner confirmation, and uses Google Gemini 1.5 Flash to generate structured, professional copy grounded strictly in verified truth. It features a split-screen live editor, a deterministic offline fallback engine, and automated one-click publishing to public URLs."**

---

## 2. Tech Stack & Verified Versions

| Component | Technology | Version |
| :--- | :--- | :--- |
| **Backend** | Laravel (PHP) | **Laravel 13.44.1 (PHP 8.3)** |
| **Frontend** | React + TypeScript | **React 18.3.1, TypeScript 5.7.0** |
| **Full-Stack Glue**| Inertia.js | **Inertia.js v2.0** |
| **Styling** | Tailwind CSS | **Tailwind 3.4.17** |
| **Database** | PostgreSQL on Supabase | **PostgreSQL 15+** |
| **AI Integration**| Google Gemini API | **`gemini-1.5-flash`** |
| **Web Server** | Nginx + PHP-FPM | **Nginx 1.26 + PHP 8.3 (Alpine)** |
| **Process Manager**| Supervisord | **Supervisord on Alpine** |
| **Cloud Hosting** | Render Web Service | **Docker Runtime (Oregon region)** |
| **Test Suite** | PHPUnit | **61 tests, 223 assertions, 0 failures** |

---

## 3. The 4 States of Business Facts

1. **Verified:** Confirmed by the owner -> Sent to AI generation.
2. **Conflicting:** Discrepancy detected across sources -> Owner chooses canonical value.
3. **Unverified:** Heuristically extracted -> Highlighted for review.
4. **Missing:** Omitted from sources -> **Deliberately left out** of the generated site (never hallucinated).

---

## 4. Key Architectural Patterns to Mention

- **Human-in-the-Loop:** Automated extraction is never sent directly to AI without human review.
- **Dual-Tier High Availability:** Tier 1 (Gemini AI) + Tier 2 (Deterministic Rule-Based Fallback) ensures 100% uptime.
- **Multi-Tenant Ownership:** All Eloquent queries are scoped via `auth()->user()->projects()`. Unauthorized lookups return 404, preventing IDOR attacks.
- **Defense-in-Depth against SSRF:** URL crawler checks DNS resolutions, blocks RFC 1918 private IPs, blocks cloud metadata (`169.254.169.254`), and follows redirects manually.
- **Zero Client-Side Secret Leakage:** `GEMINI_API_KEY` is server-side only; errors logged to disk scrub API keys.

---

## 5. What NEVER to Say in an Interview (Common Traps)

| Never Say This (False / Exaggerated) | Say This Instead (Technically Accurate) |
| :--- | :--- |
| *"Our AI can read menus from photos using OCR."* | *"We extract digital text from PDFs and websites. OCR is not implemented, so scanned photos require manual entry."* |
| *"Our AI guarantees 100% zero hallucinations."* | *"We enforce grounding via strict system prompts, low temperature (0.1), structured JSON schemas, and post-generation field validation."* |
| *"Files uploaded on Render are stored permanently."* | *"Render's free container runtime is ephemeral; local files reset on restart. Enterprise permanence would use an S3 bucket."* |
| *"We tested with thousands of active business users."* | *"We verified system integrity using a 61-test automated suite (223 assertions), TypeScript type checking, and production Docker verification."* |

---

## 6. Quick Revision Checklist Before You Speak

- [ ] Can you explain the difference between Inertia.js and a standard REST API?
- [ ] Can you name the 4 layers of defense in our anti-SSRF crawler?
- [ ] Can you describe how the deterministic fallback works when Gemini times out?
- [ ] Can you explain the Nginx reverse-proxy header fix that solved the production 404?
- [ ] Can you explain why `is_confirmed = true` is required before AI generation?

You are ready! Proceed to the **VIDEO_PRESENTATION** or **INTERVIEW_PREPARATION** sections when you are ready to practice speaking.
