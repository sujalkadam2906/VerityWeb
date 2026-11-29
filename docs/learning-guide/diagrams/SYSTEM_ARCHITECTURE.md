# System Architecture Diagram

This diagram shows the complete end-to-end architecture of VerityWeb, from client browsers to cloud proxies, Docker containers, databases, and AI services.

```mermaid
graph TD
    User["Web Browser (React 18 / TypeScript SPA)"]
    CloudEdge["Render Edge Proxy (TLS Termination / HTTPS Port 443)"]
    
    subgraph DockerContainer ["Docker Container (Alpine Linux)"]
        Nginx["Nginx Web Server (Port $PORT)"]
        StaticAssets["Static Build Assets (Vite CSS & JS Bundles)"]
        Supervisord["Supervisord Process Manager (PID 1)"]
        PHPFPM["PHP-FPM Worker Pool (FastCGI 127.0.0.1:9000)"]
        LaravelApp["Laravel 13 Application Kernel"]
        
        Nginx -->|"Static files (.js, .css, .ico)"| StaticAssets
        Nginx -->|"Dynamic requests (.php, /projects)"| PHPFPM
        Supervisord -.->|"Manages & restarts"| Nginx
        Supervisord -.->|"Manages & restarts"| PHPFPM
        PHPFPM --> LaravelApp
    end

    Database[("Supabase PostgreSQL Database (Port 6543 / 5432)")]
    GeminiAPI["Google Gemini 1.5 Flash API"]

    User -->|"HTTPS Request"| CloudEdge
    CloudEdge -->|"HTTP with X-Forwarded-* headers"| Nginx
    LaravelApp -->|"Eloquent ORM (SSL / TCP)"| Database
    LaravelApp -->|"HTTP POST (Grounded Copywriting)"| GeminiAPI
    LaravelApp -->|"Inertia JSON / Blade HTML"| User
```

---

## Architecture Breakdown

1. **Client Tier:** The user interacts with a React 18 Single Page Application styled with Tailwind CSS. State is managed locally for instant feedback, with Inertia.js handling server communication.
2. **Edge Tier:** Render's edge proxy terminates SSL/TLS, manages DDoS protection, and forwards requests to the container on an internal dynamic port.
3. **Web Server Tier:** Inside the Docker container, Nginx acts as the front door. Static assets are served directly from disk; dynamic requests are routed to PHP-FPM over FastCGI.
4. **Application Tier:** Laravel 13 handles authentication, CSRF validation, multi-tenant authorization, document processing, and AI orchestration.
5. **Data & AI Tier:** PostgreSQL (hosted on Supabase) persists relational data and JSONB sections. Google Gemini generates structured, grounded copy under strict system prompt constraints.
