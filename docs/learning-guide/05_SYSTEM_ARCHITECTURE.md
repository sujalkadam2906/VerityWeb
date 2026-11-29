# Chapter 05 — System Architecture & Request Lifecycle

## Learning Objective
Understand how all the pieces of VerityWeb fit together. Follow the journey of an HTTP request from a user's web browser all the way through the cloud, web server, PHP engine, database, and AI service, and back to the screen.

---

## 1. The Big Picture: Architecture Diagram

```mermaid
graph TD
    Client["User's Browser (React / Inertia SPA)"]
    CloudEdge["Render Cloud Edge / TLS Proxy (Port 443)"]
    Container["Docker Container (Alpine Linux)"]
    Nginx["Nginx Web Server (Listening on dynamic $PORT)"]
    Static["Static Assets (Vite CSS, JS, Images)"]
    FPM["PHP-FPM Pool (FastCGI 127.0.0.1:9000)"]
    Laravel["Laravel Application Kernel"]
    Router["Laravel Routing (routes/web.php)"]
    Middleware["Middleware (Auth, CSRF, TrustProxies)"]
    Controller["Controllers (ProjectController, etc.)"]
    Service["Domain Services (Gemini, FactExtraction, etc.)"]
    Model["Eloquent Models (BusinessProject, User, etc.)"]
    Database[("Supabase PostgreSQL Database")]
    Gemini["Google Gemini 1.5 Flash API"]

    Client -->|"HTTPS GET / POST"| CloudEdge
    CloudEdge -->|"HTTP with X-Forwarded-* headers"| Nginx
    
    subgraph Inside Docker Container
        Nginx -->|"Static files (.css, .js, .png)"| Static
        Nginx -->|"PHP requests (.php, /projects, etc.)"| FPM
        FPM --> Laravel
        Laravel --> Router
        Router --> Middleware
        Middleware --> Controller
        Controller --> Service
        Controller --> Model
        Service --> Gemini
    end

    Model -->|"SQL Queries (TCP / SSL)"| Database
    Controller -->|"Inertia JSON / HTML response"| Client
```

---

## 2. The 10 Stages of a Request Lifecycle

Let us trace what happens when an authenticated user clicks **"Publish Website"**:

### Stage 1: The Browser (Client Action)
- The user is viewing `resources/js/Pages/Projects/Publish.tsx`.
- They click the **"Publish Now"** button.
- React uses Inertia's `router.post(route('projects.publish-site', project.id))` to dispatch an asynchronous HTTP POST request.
- The request includes cookies containing the encrypted session token and the `X-XSRF-TOKEN` header to protect against Cross-Site Request Forgery.

### Stage 2: Render Edge Cloud (TLS & Reverse Proxy)
- The request reaches Render's cloud edge servers in Oregon.
- Render terminates the SSL/TLS encryption (`https://`).
- It injects HTTP headers:
  - `X-Forwarded-Proto: https`
  - `X-Forwarded-For: 203.0.113.195` (the user's real IP)
- It forwards the plain HTTP request into the running Docker container on the assigned internal port (e.g., `${PORT} = 10000`).

### Stage 3: Nginx (The Front Door)
- Nginx receives the request on port 10000.
- It checks if the URL matches a physical static asset (like `public/build/assets/app.js`).
- Because `/projects/42/publish` is a dynamic route, Nginx directs the request to the `location ~ \.php$` block.
- Nginx uses our custom FastCGI mappings:
  - If `X-Forwarded-Host` is missing, it falls back to `$host` (`verityweb.onrender.com`).
  - It sets `HTTPS on`.
- It forwards the FastCGI payload over local TCP to `127.0.0.1:9000`.

### Stage 4: PHP-FPM (The Worker Pool)
- PHP-FPM receives the FastCGI request and assigns it to an idle PHP worker process.
- The PHP worker executes `public/index.php`.

### Stage 5: Laravel Kernel & Bootstrap
- `public/index.php` loads Composer's autoloader (`vendor/autoload.php`) and initializes the Laravel application (`bootstrap/app.php`).
- Laravel's `TrustProxies` middleware reads the `X-Forwarded-*` headers, recognizing that the external connection is secure HTTPS on `verityweb.onrender.com`.

### Stage 6: Routing & Security Middleware
- The request passes through global middleware:
  - `EncryptCookies`: Decrypts user session cookies.
  - `VerifyCsrfToken`: Validates that the request came from our own site.
  - `Authenticate`: Checks if the session corresponds to a valid user in the `users` table. If not, it halts and redirects to `/login`.
- The router (`routes/web.php`) matches the URL:
  `Route::post('/projects/{project}/publish', [ProjectController::class, 'publishSite']);`

### Stage 7: Controller Execution
- `ProjectController@publishSite` executes.
- **Security Check:** The controller enforces multi-tenant ownership:
  `$project = auth()->user()->projects()->findOrFail($id);`
  If another user tries to publish project 42, Laravel automatically aborts with an HTTP 404/403.

### Stage 8: Database Mutation
- The controller updates the model:
  ```php
  $project->update([
      'is_published' => true,
      'published_at' => now(),
  ]);
  ```
- Eloquent converts this into an SQL query:
  `UPDATE business_projects SET is_published = true, published_at = '2026-11-27 23:00:00' WHERE id = 42;`
- The query travels over an encrypted SSL connection to the Supabase PostgreSQL database.

### Stage 9: Inertia Response Packaging
- The controller redirects back or returns an Inertia response:
  `return redirect()->route('projects.publish', $project->id)->with('success', 'Website published!');`
- Because the browser made an Inertia request (indicated by the `X-Inertia: true` header), Laravel does not send a full HTML document. It sends a lightweight JSON payload containing the updated project data and flash message.

### Stage 10: React UI Update (Virtual DOM)
- Inertia's client-side runtime receives the JSON payload.
- React updates the state in `Publish.tsx`.
- The UI instantly re-renders: the button changes to "Unpublish", the live public URL is displayed with a "Copy Link" button, and a green success banner appears—all without any flickering or full-page browser reload!

---

## 3. Key Takeaway

VerityWeb's architecture separates concerns cleanly:
- **Nginx** handles network routing and static files.
- **PHP-FPM + Laravel** handles security, business rules, and database communication.
- **PostgreSQL** guarantees ACID transaction safety.
- **Inertia + React** delivers an instant, reactive Single Page Application (SPA) experience to the user.

---

## 4. Quick Self-Check Questions

1. Why does Nginx forward dynamic requests to port 9000?
2. What role does `TrustProxies` play when the app is hosted on Render?
3. How does `ProjectController` guarantee that User A cannot publish User B's website?
4. What is the difference between a full-page HTTP response and an Inertia HTTP response?
