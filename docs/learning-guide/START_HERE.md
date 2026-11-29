# START HERE — Your Learning Roadmap

Welcome to VerityWeb!

If you are opening this project for the first time, you might see dozens of folders, PHP classes, TypeScript files, Docker configuration scripts, and database migrations. That can look intimidating at first.

**Don't panic.** Every complex system is just a collection of very simple, logical ideas working together.

---

## 1. The Core Idea in 30 Seconds

Imagine you own a local sourdough bakery called **"Golden Crust"** in Austin, Texas. You make amazing bread, but you have no website.
- You have an Instagram page.
- You have a 2-page PDF price list.
- You have a photo of your shop front.

If you try to build a website using traditional builders (like WordPress or Wix), you have to spend days dragging boxes around, picking fonts, and writing marketing copy.

If you try a generic "AI website generator," you type: *"Make me a bakery website."*
The AI generates a pretty site, but it **invents fake facts**:
- It invents a fake phone number `(555) 019-2834`.
- It invents opening hours: *"Open 24 hours on Sunday!"* (even though you are closed on Sunday).
- It writes fake customer reviews: *"Best gluten-free pizza!"* (even though you don't even make pizza!).

Customers show up on Sunday, find your shop closed, get angry, and leave 1-star reviews.

**This is why VerityWeb exists.**
VerityWeb takes your real PDF, your real Instagram link, and your real address. It extracts the real facts, shows them to you for confirmation, and instructs Google's Gemini AI:
> *"You may ONLY write about facts confirmed by the owner. NEVER INVENT ANYTHING."*

If your phone number was missing from the PDF, VerityWeb **does not guess it**. It simply omits the phone section or asks you to type it in.

---

## 2. Who This Guide Is For

This handbook is written for:
- **Beginner Developers:** You understand basic programming (variables, loops, functions), but you want to see how a professional production web app is architected.
- **Job Candidates:** You need to explain this project in a software engineering interview with complete clarity.
- **Content Creators / Presenters:** You want to record a video presentation demonstrating the app and explaining the engineering behind it.

---

## 3. How to Read This Guide

We recommend a 4-stage study plan:

### Stage 1: The Foundations (Chapters 01 – 05)
Learn what the product is, why it was built, who uses it, what tools we used, and how the overall architecture works.

### Stage 2: The Core Tech Deep Dive (Chapters 06 – 11)
Learn how Laravel and React communicate, how the database is structured, how users are authenticated, and how we safely ingest external documents without exposing our server to security risks.

### Stage 3: The AI & Product Engine (Chapters 12 – 16)
Learn how Google Gemini is integrated with structured JSON schemas, how our deterministic fallback engine works when the AI is down, how the live website editor works, and how Docker deploys it to the internet.

### Stage 4: Speaking & Interviewing (Chapters 17 – 19 + Video & Interview Folders)
Master the 10 big engineering challenges, practice answering over 50 technical interview questions, and rehearse your video presentation script.

---

## 4. Quick Glossary of Important Terms

| Term | What It Means in Plain English |
| :--- | :--- |
| **Frontend** | What the user sees on their screen (buttons, forms, cards, animations). Built with React. |
| **Backend** | The brain running on a remote computer (server) that validates data, talks to databases, and handles security. Built with Laravel. |
| **Database** | A digital filing cabinet that safely stores users, business facts, and generated websites. Built with PostgreSQL. |
| **API (Application Programming Interface)** | A digital messenger that allows two different computer programs to talk to each other (e.g., our server talking to Google Gemini). |
| **Grounding** | Ensuring an AI model only speaks the truth based on provided reference documents, instead of hallucinating. |
| **SSRF (Server-Side Request Forgery)** | A cyberattack where a hacker tricks a server into visiting private internal network addresses. |
| **Docker** | A tool that packages an entire application and all its dependencies into an isolated container so it runs identically on any computer. |

Ready? Turn to [01_THE_PROBLEM_AND_THE_IDEA.md](01_THE_PROBLEM_AND_THE_IDEA.md) and let's get started!
