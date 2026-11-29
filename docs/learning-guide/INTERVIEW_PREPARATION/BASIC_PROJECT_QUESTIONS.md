# Basic Project Questions (Questions 1 – 8)

---

### Question 1: What is VerityWeb and what problem does it solve?
- **Simple Answer:** It is an AI website builder for local small businesses. Unlike generic AI builders that invent fake phone numbers, opening hours, or customer reviews, VerityWeb extracts facts from real documents (like menus and websites) and guarantees that the AI never makes up facts.
- **Technical Answer:** VerityWeb is an evidence-grounded web application built on Laravel 13 and React 18 via Inertia.js. It features a multi-source ingestion pipeline, an automated fact extraction and conflict resolution engine, and a dual-tier generation architecture leveraging Google Gemini 1.5 Flash alongside an offline deterministic rule-based engine.
- **Example in VerityWeb:** When a user uploads `menu.pdf`, `DocumentProcessingService` extracts products and prices. The owner verifies them on `/projects/{id}/review` before any copy is generated.
- **Likely Follow-Up:** *"Why not just use ChatGPT or Wix AI directly?"*  
  *Answer:* ChatGPT has no access to private business PDFs without custom setup, and generic prompt-to-site tools hallucinate missing operational details, creating real customer friction and legal risk.

---

### Question 2: Why did you decide to build this project?
- **Simple Answer:** I saw that small business owners wanted websites, but traditional builders took too much manual design time, while modern AI tools produced fictitious, untrustworthy content.
- **Technical Answer:** I wanted to explore how to safely constrain generative AI models within deterministic business boundaries. Building a system where AI is treated not as an unconstrained creator, but as a grounded copywriter operating strictly on verified database facts, was an exciting full-stack engineering challenge.
- **Example in VerityWeb:** The system instruction in `GeminiService.php` which commands the model with: *"Your highest imperative is: NEVER INVENT BUSINESS FACTS."*
- **Likely Follow-Up:** *"What was the most technically difficult part of building it?"*  
  *Answer:* Handling contradictory information across multiple sources and defending the URL crawler against SSRF vulnerabilities.

---

### Question 3: What is the primary tech stack used in VerityWeb?
- **Simple Answer:** Laravel 13 (PHP 8.3) on the backend, React 18 with TypeScript on the frontend connected via Inertia.js v2, PostgreSQL hosted on Supabase, Google Gemini 1.5 Flash for AI, and Docker on Render for cloud hosting.
- **Technical Answer:** The application uses a monolithic Single Page Application architecture. Laravel provides robust routing, ORM, and auth middleware. Inertia.js eliminates the need for a separate REST API. PostgreSQL handles relational data and JSONB section layouts. The production runtime is an Alpine Linux Docker container managed by Supervisord, running Nginx and PHP-FPM.
- **Example in VerityWeb:** Check `composer.json` for `laravel/framework: ^13.17` and `package.json` for `@inertiajs/react: ^2.0.0` and `react: ^18.3.1`.
- **Likely Follow-Up:** *"Why PHP and Laravel in 2026 instead of Next.js or Node?"*  
  *Answer:* Laravel provides enterprise-grade authentication, database migrations, queue systems, and security primitives out of the box, drastically reducing boilerplate compared to custom Node.js frameworks.

---

### Question 4: What is Laravel and why did you choose it?
- **Simple Answer:** Laravel is a mature PHP framework that gives developers pre-built tools for security, database handling, routing, and user login, so you don't have to reinvent the wheel.
- **Technical Answer:** Laravel follows the Model-View-Controller (MVC) architectural pattern. It features the Eloquent ORM for expressive database queries, built-in CSRF protection, secure session management, and seamless integration with Inertia.js for modern SPA frontends.
- **Example in VerityWeb:** `routes/web.php` maps clean HTTP routes directly to controllers like `ProjectController.php` with built-in route model binding.
- **Likely Follow-Up:** *"What is Eloquent ORM?"*  
  *Answer:* It's Laravel's Object-Relational Mapper that allows querying database tables using intuitive PHP classes and methods instead of writing raw SQL strings.

---

### Question 5: What is React and why did you choose it over standard Blade templates?
- **Simple Answer:** React is a JavaScript library that breaks web pages into reusable components. I chose it because our Live Website Editor needed instant visual updates as the user typed, without refreshing the page.
- **Technical Answer:** React uses a Virtual DOM and reactive state management (`useState`, `useEffect`). In `Editor.tsx`, local state updates deliver sub-millisecond preview re-renders across multiple website sections, which would feel sluggish using traditional server-rendered Blade templates.
- **Example in VerityWeb:** In `resources/js/Pages/Projects/Editor.tsx`, the `sections` state variable allows real-time headline and copy tuning.
- **Likely Follow-Up:** *"Does using React make the application harder for search engines to index?"*  
  *Answer:* For the public website (`/sites/{slug}`), the page renders clean semantic HTML, and pre-rendered meta tags can easily be provided by Inertia's `<Head>` component.

---

### Question 6: What is an API and where does VerityWeb use one?
- **Simple Answer:** An API is a digital messenger that lets two different software applications exchange data. VerityWeb uses the Google Gemini API to send confirmed facts and receive polished website copy.
- **Technical Answer:** An Application Programming Interface defines HTTP endpoints, request payloads, and response contracts. In `GeminiService.php`, we make authenticated HTTP POST requests to Google's Generative Language API endpoint, sending structured JSON payloads and receiving candidate responses.
- **Example in VerityWeb:** `GeminiService.php@executeRequest` makes an HTTP call to `https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent`.
- **Likely Follow-Up:** *"How do you keep the API key secure?"*  
  *Answer:* It is stored strictly in server-side environment variables (`GEMINI_API_KEY`) and is never sent to the browser or compiled into frontend assets.

---

### Question 7: What is PostgreSQL and why did you use it?
- **Simple Answer:** It is a powerful, reliable open-source database that stores our user accounts, projects, facts, and website layouts.
- **Technical Answer:** PostgreSQL is an ACID-compliant relational database. It was chosen over MySQL or SQLite because it offers advanced relational foreign key constraints alongside high-performance native JSONB storage, allowing us to store dynamic website section structures without schema rigidity.
- **Example in VerityWeb:** The `sections_data` column in `business_projects` is defined as a `jsonb` column in `database/migrations/2026_11_26_082030_create_business_projects_table.php`.
- **Likely Follow-Up:** *"Why not store each website section in its own relational table?"*  
  *Answer:* Different businesses need different sections (e.g. a restaurant needs a menu, a plumber needs a service list). JSONB provides schema flexibility without requiring complex table joins for every section.

---

### Question 8: What is Google Gemini 1.5 Flash?
- **Simple Answer:** It is Google's fast, modern AI model designed for high-speed text processing and copywriting.
- **Technical Answer:** Gemini 1.5 Flash is a multimodal large language model optimized for low-latency tasks and high-throughput structured output generation. It supports system instructions, explicit response schemas (`responseMimeType: 'application/json'`), and large context windows.
- **Example in VerityWeb:** Configured in `config/services.php` as `'model' => env('GEMINI_MODEL', 'gemini-1.5-flash')`.
- **Likely Follow-Up:** *"What if Gemini changes their model version or deprecates it?"*  
  *Answer:* The model slug is stored in environment variables (`GEMINI_MODEL`), allowing instant zero-code updates in production.
