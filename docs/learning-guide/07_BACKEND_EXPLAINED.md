# Chapter 07 — The Backend Explained (Laravel 13 Architecture)

## Learning Objective
Understand the structure of VerityWeb's backend. Learn how Laravel 13 routes requests, how controllers coordinate business workflows, and how domain services handle document extraction, fact verification, and AI copywriting.

---

## 1. Backend Directory Structure

All backend application code lives in `app/`:

```
app/
├── Http/
│   ├── Controllers/
│   │   ├── Auth/                  <- Login, Registration, Password controllers
│   │   ├── DashboardController.php<- Queries and displays user project lists
│   │   ├── ProfileController.php  <- User profile updates and account deletion
│   │   ├── ProjectController.php  <- Core project, review, editor, and publish flows
│   │   └── PublicSiteController.php<- Serves published websites to the public
│   ├── Middleware/
│   │   └── HandleInertiaRequests.php<- Shares global props (authenticated user, flashes)
│   └── Requests/                  <- Form request validation classes
├── Models/                        <- Eloquent ORM database entities
│   ├── BusinessEvidence.php       <- Files, PDFs, and URLs ingested for a project
│   ├── BusinessFact.php           <- Extracted business attributes with confidence & status
│   ├── BusinessProject.php        <- Business profile, slug, publication state, sections JSON
│   └── User.php                   <- Authenticated user account
├── Providers/
│   └── AppServiceProvider.php     <- Application bootstrapping & service container bindings
└── Services/                      <- Pure PHP business logic engines
    ├── DocumentProcessingService.php <- Extracts text and metadata from PDF files
    ├── FactExtractionService.php     <- Parses evidence into discrete structured facts
    ├── GeminiService.php             <- Communicates with Google Gemini 1.5 Flash API
    ├── SourceResearchService.php     <- Ingests external URLs with anti-SSRF protections
    └── WebsiteGenerationService.php  <- Coordinates AI copywriting & deterministic fallback
```

---

## 2. Key Controllers & Their Responsibilities

### 1. `ProjectController.php`
The main orchestrator of the entire application. It contains methods for every stage of website creation:
- `create()`: Displays the intake form.
- `store()`: Validates input, saves the project, stores files, and triggers evidence extraction.
- `review()`: Loads all facts and evidence for the user to confirm.
- `confirmFacts()`: Locks in confirmed facts and transitions the project to the `verified` state.
- `resolveFact()`: Updates a conflicting fact when the user picks the correct value.
- `generateSite()`: Invokes `WebsiteGenerationService` to build the website.
- `editor()`: Loads the live website editor.
- `updateSections()`: Persists user-edited section copy.
- `regenerateSection()`: Sends a prompt to Gemini to rewrite a single section.
- `publishSite()` & `unpublishSite()`: Toggles the public visibility flag (`is_published`).

### 2. `PublicSiteController.php`
- **Responsibility:** Handles public visitors arriving at `/sites/{slug}`.
- **Behavior:**
  ```php
  public function show(string $slug)
  {
      $project = BusinessProject::where('slug', $slug)
          ->where('is_published', true)
          ->firstOrFail();

      return Inertia::render('Sites/Public', [
          'project' => $project,
      ]);
  }
  ```
- **Security Check:** If a project exists but `is_published` is `false`, Laravel throws an HTTP 404 (Not Found). Unauthorized visitors cannot inspect draft websites.

---

## 3. The 5 Domain Services

Instead of putting hundreds of lines of complex logic inside controllers (which makes code messy and hard to test), VerityWeb delegates heavy lifting to **dedicated Service classes**:

```
[ ProjectController ]
         │
         ├──▶ SourceResearchService     (Safely fetches external websites & metadata)
         ├──▶ DocumentProcessingService (Parses digital PDFs & handles file uploads)
         ├──▶ FactExtractionService     (Finds facts, computes confidence, flags conflicts)
         ├──▶ WebsiteGenerationService  (Decides between Gemini AI and Fallback generator)
         └──▶ GeminiService             (Sends structured JSON requests to Google AI)
```

---

## 4. Real Code Breakdown: Multi-Tenant Scoping in `ProjectController.php`

How does VerityWeb guarantee that User A cannot tamper with User B's website?
Look at this real code snippet from `ProjectController.php`:

```php
protected function getProjectForUser(string|int $id): BusinessProject
{
    return auth()->user()
        ->projects()
        ->with(['evidences', 'facts'])
        ->findOrFail($id);
}
```

### Line-by-Line Explanation:
- `auth()->user()`: Retrieves the currently logged-in user instance from the encrypted session.
- `->projects()`: Accesses the Eloquent relationship defined on the `User` model:
  `return $this->hasMany(BusinessProject::class);`
- `->with(['evidences', 'facts'])`: Eager-loads the project's evidence and fact records in a single optimized SQL query to prevent the "N+1 query problem".
- `->findOrFail($id)`: Queries the database with an implicit condition:
  `WHERE id = $id AND user_id = $loggedInUserId`
  If a malicious user tries to guess another project's ID (e.g. `/projects/999/editor`), Laravel automatically aborts and returns an **HTTP 404 Not Found**. The unauthorized user cannot even discover whether project 999 exists!

---

## 5. Key Takeaway

VerityWeb's backend follows clean architectural principles: **Controllers** handle HTTP requests and enforce authorization; **Models** define relationships and database constraints; **Services** encapsulate complex business logic (anti-SSRF, PDF parsing, AI generation).

---

## 6. Quick Self-Check Questions

1. Why are complex operations like PDF parsing placed in Services instead of Controllers?
2. What happens if a logged-out visitor tries to access `/sites/my-bakery` when `is_published = true`?
3. How does `getProjectForUser` prevent cross-tenant data leaks?
4. What does the `with(['evidences', 'facts'])` call prevent?
