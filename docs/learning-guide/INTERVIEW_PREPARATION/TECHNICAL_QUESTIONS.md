# Technical Full-Stack Questions (Questions 9 – 18)

---

### Question 9: Why did you choose Inertia.js instead of building a separate REST or GraphQL API?
- **Simple Answer:** Inertia gives the smooth, fast user experience of a modern React app without the extra complexity of building and maintaining a separate REST API, JWT tokens, and duplicate routing.
- **Technical Answer:** Inertia acts as an adapter. It replaces the traditional view layer in Laravel with React components. When an Inertia link is clicked, Laravel intercepts the request and returns an `X-Inertia` JSON payload containing only the component props. This eliminates client-side state synchronization, CORS configuration, token refresh flows, and API serialization overhead.
- **Example in VerityWeb:** `ProjectController@editor` simply calls:
  `return Inertia::render('Projects/Editor', ['project' => $project]);`
  and `Editor.tsx` receives `project` directly as a typed React prop.
- **Likely Follow-Up:** *"Can mobile apps use your backend if you use Inertia?"*  
  *Answer:* No, Inertia is designed for web browsers. If a native iOS/Android app is required in the future, dedicated API routes or Laravel Sanctum endpoints can be added alongside Inertia.

---

### Question 10: How does TypeScript improve the safety of the React codebase?
- **Simple Answer:** It acts as an automated proofreader that catches typos, wrong data types, and missing fields while you write code, before you run or deploy it.
- **Technical Answer:** TypeScript introduces static typing to JavaScript. In `resources/js/types/index.d.ts`, we define explicit interfaces for `User`, `BusinessProject`, `BusinessEvidence`, and `BusinessFact`. If a developer attempts to access `project.title` instead of `project.name`, TypeScript raises a compile-time error during `npx tsc --noEmit`.
- **Example in VerityWeb:** The `BusinessProject` interface defines:
  ```ts
  export interface BusinessProject {
      id: number;
      name: string;
      city: string;
      category: string;
      slug: string;
      status: string;
      sections_data: Record<string, any>;
      is_published: boolean;
  }
  ```
- **Likely Follow-Up:** *"Does TypeScript add any runtime overhead in the browser?"*  
  *Answer:* None. TypeScript types are completely erased during the Vite compilation build (`tsc && vite build`), leaving behind pure, optimized JavaScript.

---

### Question 11: How do you handle file uploads in Inertia.js without page refreshes?
- **Simple Answer:** We use Inertia's built-in `useForm` hook, which automatically packages files into multipart form-data requests in the background.
- **Technical Answer:** In `Create.tsx`, the `useForm` hook stores `File` objects selected via `<input type="file">`. When `post(route('projects.store'))` is called, Inertia detects binary `File` objects in the payload, automatically converts the request to `multipart/form-data`, tracks upload progress, and handles CSRF validation seamlessly.
- **Example in VerityWeb:** `resources/js/Pages/Projects/Create.tsx` binds:
  `onChange={(e) => setData('pdf_file', e.target.files?.[0] || null)}`.
- **Likely Follow-Up:** *"What happens if the user uploads a 100MB file?"*  
  *Answer:* Nginx rejects it via `client_max_body_size 25M;` in `docker/default.conf.template`, and Laravel's validator enforces `max:10240` (10MB) in `ProjectController.php`.

---

### Question 12: How does Laravel's Route Model Binding work in this project?
- **Simple Answer:** When you put `{project}` in a URL route, Laravel automatically looks up that project in the database by its ID before the controller method even runs.
- **Technical Answer:** Implicit route model binding matches route parameters to Eloquent models based on parameter naming and type-hints. When `Route::get('/projects/{project}/review', ...)` is requested, Laravel executes `BusinessProject::where('id', $id)->firstOrFail()`.
- **Example in VerityWeb:** In `ProjectController.php`:
  `public function review(BusinessProject $project)`
  receives the already-resolved model instance directly.
- **Likely Follow-Up:** *"Does implicit route model binding automatically enforce authorization?"*  
  *Answer:* No! It only verifies existence. To enforce tenant security, we explicitly call `$this->getProjectForUser($project->id)` to ensure the project belongs to the authenticated user.

---

### Question 13: What is the "N+1 query problem" and how did you prevent it?
- **Simple Answer:** It is a performance bug where a database runs dozens of extra queries in a loop instead of one efficient query.
- **Technical Answer:** If you fetch 10 projects and then loop through each project to read its evidence files, Eloquent would execute 1 initial query plus 10 individual queries (N+1). We prevent this using **eager loading** via the `with()` method, which fetches all related records in just two consolidated SQL queries using `WHERE IN (...)`.
- **Example in VerityWeb:** In `ProjectController.php`:
  `auth()->user()->projects()->with(['evidences', 'facts'])->findOrFail($id)`.
- **Likely Follow-Up:** *"How can you detect N+1 query bugs during development?"*  
  *Answer:* By using Laravel Debugbar or enabling strict model loading in local environments via `Model::preventLazyLoading(!app()->isProduction())`.

---

### Question 14: How does state management work in the Website Editor (`Editor.tsx`)?
- **Simple Answer:** We keep the active edits in React's local memory (`useState`) so that typing feels instant, and only send changes to the database when the user clicks "Save".
- **Technical Answer:** `Editor.tsx` initializes a local state hook `[sections, setSections]` with the server-passed `project.sections_data`. Field modifications update this local state object immutably. When the user clicks "Save", Inertia dispatches an asynchronous HTTP PATCH request to `/projects/{id}/sections`.
- **Example in VerityWeb:** `router.patch(route('projects.update-sections', project.id), { sections_data: sections })`.
- **Likely Follow-Up:** *"Why not use Redux or Zustand for global state management?"*  
  *Answer:* Redux adds unnecessary boilerplate for this use case. Inertia manages global page props across routes, while standard React `useState` handles localized form state within the editor.

---

### Question 15: How does Tailwind CSS reduce CSS bundle sizes in production?
- **Simple Answer:** It scans our source code and throws away every CSS rule that wasn't actually used, keeping the final file tiny.
- **Technical Answer:** Tailwind 3 uses a Just-In-Time (JIT) compiler. It parses all `.blade.php`, `.js`, and `.tsx` files listed in `tailwind.config.js`. It generates CSS only for the exact utility classes found in the template markup. During `npm run build`, PostCSS and cssnano purge and minify the CSS down to just 65 kB (11 kB gzipped).
- **Example in VerityWeb:** Look at `tailwind.config.js` which configures:
  `content: ['./resources/views/**/*.blade.php', './resources/js/**/*.tsx']`.
- **Likely Follow-Up:** *"What happens if you construct class names dynamically, like `'text-' + color`?"*  
  *Answer:* Tailwind's purge scanner will not detect them! You must write complete class names (e.g. `color === 'red' ? 'text-red-600' : 'text-blue-600'`) or add them to the safelist.

---

### Question 16: What is the purpose of database transactions and does VerityWeb use them?
- **Simple Answer:** A transaction guarantees that a group of database actions either all succeed together or all get cancelled together, so your data never gets half-saved or corrupted.
- **Technical Answer:** Database transactions adhere to ACID properties (Atomicity, Consistency, Isolation, Durability). In `ProjectController.php@store`, creating the project and inserting multiple initial evidence records is wrapped in a transaction. If document storage fails halfway through, the transaction rolls back, leaving no orphaned project rows.
- **Example in VerityWeb:**
  ```php
  DB::transaction(function () use ($validated, $user) {
      $project = $user->projects()->create($validated);
      // Process and attach initial evidences...
  });
  ```
- **Likely Follow-Up:** *"What database engine is required for transactions in PostgreSQL?"*  
  *Answer:* PostgreSQL supports transactions natively across all tables by default via its Multi-Version Concurrency Control (MVCC) architecture.

---

### Question 17: How does single-section AI regeneration work under the hood?
- **Simple Answer:** The user provides instructions for just one section (like the Hero headline), Gemini rewrites only that section, and the app merges it back into the existing layout without touching the rest of the site.
- **Technical Answer:** The endpoint `POST /projects/{id}/regenerate-section` accepts `section_name` and `prompt`. In `GeminiService.php`, we pass the confirmed facts, the existing section data, and the user instruction. Gemini returns updated JSON strictly matching the section's schema. The controller merges the new section into `sections_data` using PHP's `array_merge()` and persists it.
- **Example in VerityWeb:** `app/Services/GeminiService.php@regenerateSection`.
- **Likely Follow-Up:** *"What if Gemini returns an invalid JSON string during section regeneration?"*  
  *Answer:* `GeminiService` catches JSON decode exceptions, logs the preview, and gracefully falls back to deterministic section polish (`fallbackSectionPolish`), ensuring the user's current section copy is never destroyed.

---

### Question 18: How does Vite bundle assets differently from older tools like Webpack?
- **Simple Answer:** Vite is dramatically faster during development because it serves code natively using modern browser ES modules, rather than bundling the entire project on every save.
- **Technical Answer:** In local development, Vite leverages native ES Modules (ESM) in the browser, compiling individual TypeScript files on-demand using esbuild (written in Go). In production, it uses Rollup to create tree-shaken, minified JavaScript and CSS bundles with content-hash filenames for long-term browser caching.
- **Example in VerityWeb:** In `vite.config.js`, the `laravel-vite-plugin` automatically integrates with Laravel's `@vite` Blade directive.
- **Likely Follow-Up:** *"What is the `manifest.json` file generated by Vite?"*  
  *Answer:* It maps original asset paths (e.g. `resources/js/app.tsx`) to hashed production filenames (e.g. `assets/app-CvWrJOLx.js`), allowing Laravel's Blade templates to inject the exact production asset URLs.
