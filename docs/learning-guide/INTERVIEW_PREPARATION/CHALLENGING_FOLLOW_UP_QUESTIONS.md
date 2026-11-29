# Challenging & Edge-Case Questions (Questions 43 – 50)

---

### Question 43: What happens if two business owners have the exact same business name?
- **Simple Answer:** The first one gets the clean web address, and the second one gets a unique number automatically added to the end so their addresses never collide.
- **Technical Answer:** In `ProjectController.php`, when generating the project slug via `Str::slug($name)`, the code checks for collision against the `slug` unique constraint in `business_projects`. If `golden-crust-bakery` already exists, Laravel appends an incremental counter or random suffix: `golden-crust-bakery-2`.
- **Example in VerityWeb:** `database/migrations/2026_11_26_082030_create_business_projects_table.php` enforces `$table->string('slug')->unique();`.
- **Likely Follow-Up:** *"What if two users register identical slugs at the exact same millisecond?"*  
  *Answer:* PostgreSQL's unique database index will reject the second insert with an integrity violation (`23505`), which the controller catches and retries with a new suffix.

---

### Question 44: How would you scale VerityWeb to handle 100,000 active websites?
- **Simple Answer:** We would separate static file storage to a cloud CDN (like Cloudflare), move background document processing to Redis queues, and scale our Docker containers horizontally behind a load balancer.
- **Technical Answer:** To scale to 100,000 sites:
  1. **Public Site Caching:** Public websites (`/sites/{slug}`) rarely change. We can cache rendered HTML on Cloudflare's Edge CDN with stale-while-revalidate headers, offloading 99% of read traffic from the database.
  2. **Decouple Web and Workers:** Move URL crawling, PDF parsing, and AI generation into background jobs handled by Redis queue workers managed by Laravel Horizon.
  3. **Database Read Replicas:** Direct public read queries to read-only PostgreSQL replicas, reserving the primary database instance for write operations.
  4. **Object Storage:** Store all user-uploaded evidence binaries in Cloudflare R2 or AWS S3.
- **Example in VerityWeb:** The current `sections_data` JSONB structure is already optimized for fast single-row lookups.
- **Likely Follow-Up:** *"What is the primary database bottleneck currently?"*  
  *Answer:* Currently, session and cache tables share the primary database (`SESSION_DRIVER=database`). Under high concurrent traffic, moving sessions and cache to Redis would eliminate connection pressure on PostgreSQL.

---

### Question 45: What is your disaster recovery plan if the primary Supabase database fails?
- **Simple Answer:** Supabase maintains automated daily snapshots and point-in-time recovery. If a total region outage occurred, we could restore the database snapshot to another region and update our `DB_HOST` in Render.
- **Technical Answer:** Supabase provides Point-in-Time Recovery (PITR) using PostgreSQL Write-Ahead Logs (WAL). In a disaster scenario, we can provision a new PostgreSQL instance in an alternate cloud region (e.g., AWS us-east-1), restore the latest WAL snapshot, update the `DB_URL` environment variable in Render, and restart the containers.
- **Example in VerityWeb:** Because database credentials are fully parameterized in `.env`, switching database endpoints requires zero code changes or container rebuilds.
- **Likely Follow-Up:** *"How long would that recovery take?"*  
  *Answer:* Typically under 15 minutes to spin up the restored database instance and update the environment variable in Render.

---

### Question 46: What happens if an uploaded PDF is password-protected or encrypted?
- **Simple Answer:** The document parser detects that the file cannot be opened, marks the evidence as failed, and asks the owner to upload an unencrypted file.
- **Technical Answer:** In `DocumentProcessingService.php`, opening an encrypted PDF stream throws an exception or returns an empty text stream. The service wraps stream parsing in a `try/catch` block, catches parser errors, sets `business_evidences.status = 'failed'`, and logs a user-friendly error message in the metadata JSONB column.
- **Example in VerityWeb:** `app/Services/DocumentProcessingService.php`.
- **Likely Follow-Up:** *"Why not ask the user for their PDF password?"*  
  *Answer:* Storing third-party document passwords introduces unnecessary security and liability risks; it is cleaner and safer to ask the owner to provide an unencrypted export.

---

### Question 47: What would you do if a malicious user tried to use VerityWeb for SEO link-spamming?
- **Simple Answer:** We can add `rel="nofollow"` to external links on public sites, enforce rate limits on project creation, and implement account verification.
- **Technical Answer:** To prevent public websites from being abused for black-hat SEO:
  1. All external hyperlinks rendered on `/sites/{slug}` can include `rel="nofollow noopener noreferrer"`.
  2. Implement Laravel route rate-limiting (`throttle:10,1` on project creation).
  3. Require verified email addresses (`verified` middleware) before a website can be published.
- **Example in VerityWeb:** Project creation routes are already protected by the `verified` middleware in `routes/web.php`.
- **Likely Follow-Up:** *"How would you automatically detect spammy or abusive project names?"*  
  *Answer:* By running the initial business description through Google's Gemini moderation endpoint or a lightweight keyword blocklist during intake validation.

---

### Question 48: How does the application handle database schema updates with zero downtime?
- **Simple Answer:** We write backward-compatible migrations, so old versions of our code can still run while new database columns are being added.
- **Technical Answer:** Zero-downtime database migrations follow the "Expand and Contract" pattern:
  1. **Expand:** Add new columns as nullable, or with sensible defaults. Never drop or rename active columns in the same release.
  2. **Deploy:** Deploy the new container code that reads and writes to the new column.
  3. **Contract:** Once all old containers are replaced, run a subsequent migration to remove obsolete columns or add strict `NOT NULL` constraints.
- **Example in VerityWeb:** All foreign key constraints in our migrations are indexed and created with safe cascade rules.
- **Likely Follow-Up:** *"What tool in the Laravel ecosystem helps manage zero-downtime deployments?"*  
  *Answer:* Laravel Envoyer or Kubernetes rolling updates with health check probes.

---

### Question 49: Why did you use Inertia v2 instead of Inertia v1?
- **Simple Answer:** Inertia v2 introduces major performance improvements, including prefetching links on hover, asynchronous page components, and better TypeScript support.
- **Technical Answer:** Inertia v2 introduces first-class support for deferred props, prefetching (`prefetch` attribute on `<Link>` components), and streaming responses. This allows heavy page data to load asynchronously in the background while the UI shell renders immediately, delivering near-instant page transitions.
- **Example in VerityWeb:** `package.json` specifies `"@inertiajs/react": "^2.0.0"`.
- **Likely Follow-Up:** *"Did upgrading to Inertia v2 require any changes to Laravel controllers?"*  
  *Answer:* Inertia v2 maintains backward compatibility with standard `Inertia::render()` calls, while unlocking new helpers like `Inertia::defer()` for non-critical dashboard data.

---

### Question 50: If you had one more week to work on VerityWeb, what single feature would you build next?
- **Simple Answer:** I would add persistent cloud file storage with Amazon S3 and implement basic OCR so owners can take a photo of a menu with their phone.
- **Technical Answer:** I would integrate AWS S3 / Cloudflare R2 using Laravel's Flysystem adapter to resolve ephemeral container storage, and attach Google Cloud Vision API to `DocumentProcessingService` so that photograph uploads of physical menus are automatically converted into digital text.
- **Example in VerityWeb:** The architecture in `DocumentProcessingService.php` is already modular; adding an OCR branch to the processing pipeline requires modifying only one service class without affecting the fact verification or generation engines.
- **Likely Follow-Up:** *"How long would that take to implement?"*  
  *Answer:* S3 integration takes approximately 2 hours of configuration; the Google Vision OCR pipeline would take 1 to 2 days of development and testing.
