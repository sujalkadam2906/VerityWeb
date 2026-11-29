# Chapter 03 — The Complete User Journey (Step-by-Step)

## Learning Objective
Follow a business owner from the moment they open VerityWeb to the moment their public website is live. Understand the exact frontend component, backend controller, service class, and database change at every single step.

---

## 1. The High-Level Journey Map

```
1. Visitor Land on / ──▶ 2. Register/Login ──▶ 3. View Dashboard ──▶ 4. Create Project
                                                                            │
┌───────────────────────────────────────────────────────────────────────────┘
│
▼
5. Ingest Evidence (URL, PDF, Image) ──▶ 6. Background Extraction & Safety Checks
                                                              │
┌─────────────────────────────────────────────────────────────┘
│
▼
7. Review Facts & Resolve Conflicts ──▶ 8. Request AI Generation
                                                     │
┌────────────────────────────────────────────────────┘
│
▼
9. Gemini Copy Synthesis ──▶ 10. Live Visual Editor ──▶ 11. Publish Website ──▶ 12. Public URL Live!
```

---

## 2. Detailed 17-Step Technical Walkthrough

Let us follow **Maria**, owner of *"Golden Crust Bakery"*, creating her website:

### Step 1: Visiting the Root URL
- **What Maria Does:** Opens `https://verityweb.onrender.com/`.
- **What the App Does:** Laravel's root route checks if she is logged in. Because she is a guest, it redirects her to `/login`.
- **Frontend Component:** `resources/js/Pages/Auth/Login.tsx`.
- **Backend File:** `routes/web.php` (`Route::get('/', ...)`).
- **Database Action:** None.
- **What Maria Sees:** A clean login screen with email, password, and a "Register" link.

---

### Step 2: Registering an Account
- **What Maria Does:** Clicks "Register", enters her name, email, and password, and submits.
- **What the App Does:** Validates input, hashes the password using bcrypt, and starts an authenticated session.
- **Frontend Component:** `resources/js/Pages/Auth/Register.tsx`.
- **Backend File:** `app/Http/Controllers/Auth/RegisteredUserController.php`.
- **Database Action:** Creates a new row in the `users` table.
- **What Maria Sees:** Redirected to her personal Dashboard.

---

### Step 3: Accessing the Dashboard
- **What Maria Does:** Views her dashboard.
- **What the App Does:** Queries all `BusinessProject` records where `user_id = auth()->id()`.
- **Frontend Component:** `resources/js/Pages/Dashboard.tsx`.
- **Backend File:** `app/Http/Controllers/DashboardController.php@index`.
- **Database Action:** `SELECT * FROM business_projects WHERE user_id = ? ORDER BY created_at DESC`.
- **What Maria Sees:** An empty state message: *"No projects yet. Click 'Create Project' to build your first website."*

---

### Step 4: Starting Project Creation
- **What Maria Does:** Clicks "Create New Website".
- **Frontend Component:** `resources/js/Pages/Projects/Create.tsx`.
- **Backend File:** `app/Http/Controllers/ProjectController.php@create`.
- **What Maria Sees:** A multi-step intake form asking for:
  - Business name: *"Golden Crust Bakery"*
  - City / Location: *"Austin, TX"*
  - Business category: *"Artisan Bakery & Café"*
  - Website or social media URL: `https://goldencrustbakery.com` (optional)
  - PDF document: `menu.pdf` (optional)
  - Business logo / image: `bakery_front.jpg` (optional)

---

### Step 5: Submitting Intake Data
- **What Maria Does:** Fills the form and clicks "Save & Analyze Sources".
- **What the App Does:**
  1. Validates input (`name`, `city`, `category` required; files checked for valid MIME types).
  2. Generates a unique URL slug (`golden-crust-bakery`).
  3. Inserts the project into the database.
- **Backend File:** `app/Http/Controllers/ProjectController.php@store`.
- **Database Action:** Inserts a row into `business_projects` with status `draft`.

---

### Step 6: Processing Supporting Evidence
- **What the App Does Automatically in the Background:**
  - If a URL was provided: Invokes `app/Services/SourceResearchService.php`. Checks if the IP is public (anti-SSRF), fetches the HTML, and extracts titles, phones, and emails.
  - If a PDF was uploaded: Invokes `app/Services/DocumentProcessingService.php`. Reads text blocks and stores the file in `storage/app/public/evidences/`.
  - If images were uploaded: Validates dimensions and stores file paths.
- **Database Action:** Creates rows in the `business_evidences` table linked to `project_id`.

---

### Step 7: Automated Fact Extraction
- **What the App Does:** Invokes `app/Services/FactExtractionService.php`.
  - Parses through all evidence text and the project profile.
  - Identifies distinct facts: business name, address, phone number, hours, services offered.
  - Assigns a confidence score (0.0 to 1.0) and links each fact to its source evidence.
  - Checks for contradictions across sources and flags them as `conflicting`.
- **Database Action:** Creates multiple rows in `business_facts` table.

---

### Step 8: The Fact Review Screen
- **What Maria Does:** Verifies her business facts.
- **Frontend Component:** `resources/js/Pages/Projects/Review.tsx`.
- **Backend File:** `app/Http/Controllers/ProjectController.php@review`.
- **What Maria Sees:** An interactive list of all extracted facts:
  - Phone: `(512) 555-0199` (Source: `goldencrustbakery.com`, Confidence: 0.95) -> Maria clicks **Confirm**.
  - Closing time conflict: Web says 8:00 PM, PDF says 9:00 PM. Maria selects **9:00 PM** as canonical.
- **Database Action:** Updates `business_facts` table (`is_confirmed = true`, `status = 'confirmed'`).

---

### Step 9: Confirming Facts
- **What Maria Does:** Clicks "Confirm & Proceed to Generation".
- **Backend File:** `app/Http/Controllers/ProjectController.php@confirmFacts`.
- **Database Action:** Sets `business_projects.status = 'verified'`.
- **What Maria Sees:** Transition to the Generation waiting screen.

---

### Step 10: Generation Screen
- **Frontend Component:** `resources/js/Pages/Projects/Generation.tsx`.
- **Backend File:** `app/Http/Controllers/ProjectController.php@generation`.
- **What Maria Sees:** A clear progress indicator showing confirmed facts and a "Generate Website" button.

---

### Step 11: Invoking AI Website Synthesis
- **What Maria Does:** Clicks "Generate Website with Gemini".
- **Backend File:** `app/Http/Controllers/ProjectController.php@generateSite`.
- **What the App Does Behind the Scenes:**
  1. Gathers all confirmed facts (`is_confirmed = true`).
  2. Calls `app/Services/WebsiteGenerationService.php`.
  3. Prepares a structured system prompt strictly forbidding hallucinations.
  4. Calls `app/Services/GeminiService.php` which sends an HTTP POST request to Google Gemini 1.5 Flash.

---

### Step 12: Gemini Response & Grounding Check
- **What Gemini Does:** Returns a structured JSON object containing website copy for sections: Hero, Story, Services, Menu, Hours, and Contact.
- **What VerityWeb Does:** Checks that Gemini did not inject fictitious phone numbers or fabricated fields. If Gemini fails or times out, VerityWeb automatically uses its deterministic fallback generator.
- **Database Action:** Writes the generated JSON into `business_projects.sections_data`.
- **What Maria Sees:** Instant redirect to the Live Website Editor.

---

### Step 13: The Live Website Editor
- **Frontend Component:** `resources/js/Pages/Projects/Editor.tsx`.
- **Backend File:** `app/Http/Controllers/ProjectController.php@editor`.
- **What Maria Sees:** A split-screen interface:
  - Left panel: Section controls (Hero, Story, Products, Hours, Contact).
  - Right panel: Live, real-time website preview.

---

### Step 14: Editing Copy & AI Regeneration
- **What Maria Does:**
  - Changes the Hero headline to *"Handcrafted Organic Sourdough"*.
  - Clicks "Regenerate with AI" on the Story section with prompt: *"Make our story sound warmer and family-oriented."*
- **Backend File:** `app/Http/Controllers/ProjectController.php@regenerateSection`.
- **Database Action:** Updates `sections_data` inside `business_projects`.

---

### Step 15: Publishing the Website
- **What Maria Does:** Clicks "Publish Website".
- **Frontend Component:** `resources/js/Pages/Projects/Publish.tsx`.
- **Backend File:** `app/Http/Controllers/ProjectController.php@publishSite`.
- **Database Action:** Sets `is_published = true` and `published_at = NOW()`.
- **What Maria Sees:** A celebration modal with her live link: `https://verityweb.onrender.com/sites/golden-crust-bakery`.

---

### Step 16: Public Visitor Access
- **What a Customer Does:** Opens `https://verityweb.onrender.com/sites/golden-crust-bakery`.
- **What the App Does:** `PublicSiteController` looks up the project by its unique slug (`golden-crust-bakery`) where `is_published = true`. No login is required.
- **Frontend Component:** `resources/js/Pages/Sites/Public.tsx`.
- **Backend File:** `app/Http/Controllers/PublicSiteController.php@show`.
- **What the Customer Sees:** A fast, responsive, mobile-friendly website containing Maria's verified business facts.

---

### Step 17: Unpublishing / Updating
- **What Maria Does (Later):** If she needs to take the site down for renovations, she clicks "Unpublish" on her dashboard.
- **Backend File:** `app/Http/Controllers/ProjectController.php@unpublishSite`.
- **Database Action:** Sets `is_published = false`.
- **What Visitors See:** Any future visitor receives a clean HTTP 404 until Maria republishes.

---

## 3. Key Takeaway

Every user action triggers a clear, deterministic chain:
**React Component -> Inertia Request -> Laravel Controller -> Service Class -> Database / AI API -> Inertia Response -> Updated React View.**

---

## 4. Quick Self-Check Questions

1. Which controller handles the review of business facts?
2. What happens to a visitor trying to view `/sites/my-bakery` if the project has `is_published = false`?
3. Where is the generated website content stored in the database?
4. What happens if Google Gemini times out during Step 11?
