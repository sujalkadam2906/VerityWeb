# Technical Interview Preparation Guide

Welcome to the **VerityWeb Interview Preparation Package**.

This collection contains **over 50 realistic, in-depth technical interview questions** crafted specifically around the codebase and architecture of VerityWeb.

---

## 1. How the Questions Are Structured

Every question in this package follows a 4-part answer template:

1. **Simple Answer:** What you say first to demonstrate immediate, clear conceptual understanding in plain English.
2. **Technical Answer:** The deep dive explaining internal mechanics, data structures, and algorithms.
3. **Real Example from VerityWeb:** Concrete references to specific files, functions, and database tables in this repository.
4. **Likely Follow-Up Question:** The question an interviewer will naturally ask next, along with how to handle it.

---

## 2. Interview Question Categories

```
INTERVIEW_PREPARATION/
├── INTERVIEW_OVERVIEW.md                  <- This guide
├── BASIC_PROJECT_QUESTIONS.md            <- 8 questions (Project concept, motivation, stack)
├── TECHNICAL_QUESTIONS.md                <- 10 questions (Laravel, React, TypeScript, Inertia)
├── ARCHITECTURE_QUESTIONS.md             <- 8 questions (Docker, Nginx, PHP-FPM, Render, Supabase)
├── SECURITY_QUESTIONS.md                 <- 8 questions (SSRF, multi-tenancy, CSRF, auth, sanitization)
├── AI_AND_GEMINI_QUESTIONS.md            <- 8 questions (Prompting, schemas, backoff, fallback)
├── CHALLENGING_FOLLOW_UP_QUESTIONS.md    <- 8 questions (Edge cases, scalability, bottlenecks)
└── PROJECT_EXPLANATION_PRACTICE.md       <- 30-sec, 2-min, and 5-min practice drills
```
*(Total: 50 in-depth interview questions)*

---

## 3. General Interview Strategy

1. **Lead with the Problem:** Don't just list technologies. Start with the business problem: small business websites hallucinated by generic AI tools.
2. **Anchor in Implementation:** Ground your answers in real code decisions: *"In `SourceResearchService.php`, I resolved the host IP before making the HTTP call to prevent SSRF..."*
3. **Be Transparent About Trade-offs:** Mentioning limitations (such as lack of OCR or ephemeral disk storage on free tiers) makes you sound like a seasoned, trustworthy engineer.
