# Project Overview: VerityWeb

> **"Your business information. A website that gets it right."**

---

## 1. What is VerityWeb?

VerityWeb is a modern web application that automatically builds verified, professional websites for local small businesses (such as bakeries, dental clinics, barbershops, and restaurants) by reading their existing documents and websites.

Unlike other website generators, VerityWeb has a strict rule:
**It never hallucinates or fabricates business facts.**

---

## 2. Vital Project Facts & Verified Versions

To explain the project accurately in an interview or video presentation, use these verified technical facts:

| Component | Technology | Version | Role in VerityWeb |
| :--- | :--- | :--- | :--- |
| **Backend Framework** | Laravel (PHP) | **Laravel 13.44.1 (PHP 8.3)** | Core routing, business logic, security middleware, and database ORM |
| **Frontend UI** | React + TypeScript | **React 18.3.1, TypeScript 5.7.0** | Interactive user interface, dynamic forms, live editor preview |
| **Glue Protocol** | Inertia.js | **Inertia v2.0** | Connects Laravel controllers directly to React components without REST API boilerplate |
| **Styling** | Tailwind CSS | **Tailwind 3.4.17** | Modern, responsive, utility-first CSS design |
| **Database** | PostgreSQL | **PostgreSQL 15+ (Hosted on Supabase)** | Stores users, business projects, uploaded evidence records, and verified facts |
| **AI Model** | Google Gemini API | **`gemini-1.5-flash`** | Generates structured JSON website copy grounded strictly in verified business facts |
| **Web Server & Proxy**| Nginx | **Nginx 1.26 (Alpine)** | Serves compiled static assets and proxies PHP requests to PHP-FPM over FastCGI |
| **Process Manager** | Supervisord | **Supervisord (Alpine)** | Manages Nginx and PHP-FPM together inside a single container |
| **Containerization** | Docker | **Multi-stage Dockerfile** | Packages Alpine Linux, PHP 8.3, Nginx, and Node.js build tools |
| **Cloud Hosting** | Render | **Render Web Service** | Hosts the live production Docker container with automatic GitHub deployments |
| **Test Suite** | PHPUnit | **PHPUnit 12.5.12** | **61 automated tests, 223 assertions, 0 failures** |

---

## 3. High-Level Architecture Overview

VerityWeb uses a clean 3-tier architecture:

```
[ Visitor / Owner Browser ]
             │
             ▼
[ Render Cloud Edge Proxy ] (Handles SSL / HTTPS Termination)
             │
             ▼
[ Docker Container ]
  ├── Nginx (Web Server listening on dynamic $PORT)
  ├── PHP-FPM (PHP 8.3 FastCGI Process Manager)
  └── Static Assets (Vite compiled JavaScript & CSS)
             │
             ├──▶ Talk to Database [ Supabase PostgreSQL ]
             └──▶ Talk to AI [ Google Gemini 1.5 Flash API ]
```

---

## 4. Key Metrics & Features At a Glance

- **Multi-Tenant User Accounts:** Full authentication, password resets, and session management powered by Laravel Breeze.
- **Strict Data Isolation:** Every project and evidence file is tied to an authenticated user ID. Users cannot see or alter another user's website.
- **Evidence Intake Pipeline:** Ingests external URLs, PDF menus/flyers, and image assets with built-in SSRF and file validation.
- **Fact Verification Screen:** Automatically parses business details, computes confidence levels, and highlights conflicting information across sources.
- **Dual-Tier Generation:** Uses Gemini AI for persuasive copywriting when available, and automatically falls back to a deterministic rule-based generator if the API is offline.
- **Live Visual Editor:** Edit copy section-by-section, toggle visibility, reorder sections, and regenerate individual blocks with AI prompts.
- **One-Click Public Publishing:** Publish any verified website to a public URL (`/sites/{slug}`) that is responsive, accessible, and fast.
