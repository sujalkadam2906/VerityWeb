# Chapter 15 — Docker, Nginx & Cloud Deployment (Render)

## Learning Objective
Understand how VerityWeb is packaged into a production Docker container and deployed to Render. Learn how Nginx, PHP-FPM, and Supervisord run inside the same container, and study the real-world reverse-proxy header bug that was investigated and permanently resolved.

---

## 1. Why Docker?

On a developer's laptop, software might run on Windows 11 with PHP 8.3 and Node 20. But in the cloud, servers run Linux.
If you copy raw files to a server, small differences in operating systems, missing extensions, or different file permissions can cause bugs.

**Docker solves this by packaging the application into a container.**
- **Analogy:** A shipping container. Whether it travels on a truck, a train, or a cargo ship, the cargo inside the container never shifts or changes.
- In VerityWeb, our `Dockerfile` defines an identical, immutable Linux environment with exact PHP extensions, Nginx configuration, and pre-compiled frontend assets.

---

## 2. Container Architecture: Nginx, PHP-FPM & Supervisord

A traditional Laravel app needs two distinct processes:
1. **Nginx:** The web server that receives incoming HTTP connections on port `${PORT}` and serves static files (`.css`, `.js`, `.png`).
2. **PHP-FPM:** The FastCGI worker pool listening on `127.0.0.1:9000` that executes PHP code.

Because Render containers expose only **one port** and run **one primary command**, we use **Supervisord** (a process manager) to orchestrate both:

```
[ Render Edge Proxy ] (Forwards web requests on dynamic $PORT)
          │
          ▼
┌────────────────────────────────────────────────────────┐
│ Docker Container (Alpine Linux)                        │
│                                                        │
│  [ Supervisord (PID 1) ]                               │
│      ├── Spawns & monitors [ Nginx (Web Server) ]      │
│      └── Spawns & monitors [ PHP-FPM (PHP Engine) ]    │
│                                                        │
│  Nginx (Port $PORT) ──FastCGI──▶ PHP-FPM (127.0.0.1)   │
└────────────────────────────────────────────────────────┘
```

---

## 3. The Multi-Stage Dockerfile Walkthrough

Our `Dockerfile` uses a clean multi-stage pattern:

1. **Stage 1 (Frontend Build):**
   - Uses `node:20-alpine`.
   - Runs `npm install` and `npm run build` (`tsc && vite build`).
   - Compiles React and TypeScript into static CSS and JavaScript bundles in `public/build/`.
2. **Stage 2 (Production Runtime):**
   - Uses lightweight `alpine:3.20`.
   - Installs PHP 8.3 with required extensions: `pdo_pgsql`, `mbstring`, `xml`, `curl`, `zip`, `session`, `tokenizer`.
   - Installs Nginx and Supervisord.
   - Copies compiled assets from Stage 1 into `public/build/`.
   - Sets file permissions so Nginx can read files and PHP-FPM can write to `storage/` and `bootstrap/cache/`.

---

## 4. The Container Entrypoint (`docker/entrypoint.sh`)

When Render starts our container, `docker/entrypoint.sh` runs before the web server begins accepting traffic:

```bash
#!/bin/sh
set -e

# 1. Substitute Render's dynamic $PORT into Nginx configuration
envsubst '${PORT}' < /etc/nginx/templates/default.conf.template > /etc/nginx/http.d/default.conf

# 2. Run pending database migrations automatically
php artisan migrate --force

# 3. Optimize Laravel performance (cache configuration, routes, and views)
php artisan config:cache
php artisan route:cache
php artisan view:cache

# 4. Start Supervisord (which keeps Nginx and PHP-FPM running)
exec /usr/bin/supervisord -c /etc/supervisord.conf
```

---

## 5. Case Study: The Production 404 & Reverse-Proxy Header Bug

During initial deployment on Render, a critical bug occurred:
- The site deployed successfully.
- Migrations succeeded.
- Nginx and PHP-FPM were running.
- **Yet, visiting `https://verityweb.onrender.com/` resulted in an HTTP 404 Not Found!**

### The Investigation:
We ran a deep inspection of the HTTP response using `curl.exe -I https://verityweb.onrender.com/`:
```http
HTTP/1.1 302 Found
Location: https:/https:/dashboard
```
Notice the malformed header: `https:/https:/dashboard`! The hostname was completely missing, and the browser interpreted the URL as a relative path `/https:/dashboard` on the current domain, which did not exist, triggering a 404!

### The Root Cause:
1. In `docker/default.conf.template`, Nginx was passing:
   `fastcgi_param HTTP_X_FORWARDED_HOST $http_x_forwarded_host;`
2. Render's cloud edge terminates SSL, but **does not set** the `X-Forwarded-Host` header.
3. Therefore, Nginx passed an **empty string (`""`)** as `HTTP_X_FORWARDED_HOST` to PHP-FPM.
4. Because Laravel trusted all upstream proxies (`$middleware->trustProxies(at: '*')`), Symfony's Request class inspected `HTTP_X_FORWARDED_HOST`, found it present (with value `""`), and determined the host was empty!
5. When Laravel called `redirect()->route('dashboard')`, it assembled `https://` + `""` + `/dashboard`, yielding `https:/dashboard`.

### The Permanent Fix Applied in `docker/nginx.conf`:
We added Nginx mapping directives to provide safe fallbacks whenever edge headers are missing:

```nginx
# Map upstream proxy forwarded host or fall back to incoming host
map $http_x_forwarded_host $fastcgi_host {
    default $http_x_forwarded_host;
    "" $host;
}

# Map upstream proxy forwarded port or fall back to protocol default (443 or 80)
map $http_x_forwarded_port $fastcgi_port {
    default $http_x_forwarded_port;
    "" $fastcgi_default_port;
}

map $http_x_forwarded_proto $fastcgi_default_port {
    default 80;
    https 443;
}
```

In `docker/default.conf.template`:
```nginx
fastcgi_param HTTP_X_FORWARDED_HOST $fastcgi_host;
fastcgi_param HTTP_HOST $fastcgi_host;
fastcgi_param HTTP_X_FORWARDED_PORT $fastcgi_port;
fastcgi_param SERVER_PORT $fastcgi_port;
```

Now, PHP-FPM always receives the valid domain name (`verityweb.onrender.com`) and port 443, producing perfectly formatted redirects: `https://verityweb.onrender.com/login`.

---

## 6. Key Takeaway

Deploying in the cloud requires understanding the **reverse-proxy boundary**: Nginx, PHP-FPM, and cloud load balancers must pass accurate protocol, host, and port headers so the backend generates correct URLs.

---

## 7. Quick Self-Check Questions

1. Why do we need Supervisord inside our Docker container?
2. What does `envsubst '${PORT}'` do in `entrypoint.sh`?
3. Why did Render's missing `X-Forwarded-Host` header cause Laravel to redirect to `https:/https:/dashboard`?
4. How did our Nginx `map` directive permanently solve the empty host problem?
