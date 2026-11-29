# Architecture & Deployment Questions (Questions 19 – 26)

---

### Question 19: Why do you need both Nginx and PHP-FPM in your Docker container?
- **Simple Answer:** Nginx is like the front desk receptionist that handles web traffic and serves images quickly. PHP-FPM is the office worker that actually executes the PHP code. They work together as a team.
- **Technical Answer:** Nginx is an asynchronous, event-driven web server capable of handling thousands of concurrent HTTP connections and serving static assets with minimal RAM. However, Nginx cannot execute PHP scripts directly. PHP-FPM (FastCGI Process Manager) maintains a pool of persistent worker processes that receive FastCGI binary requests from Nginx over TCP socket `127.0.0.1:9000`, execute PHP code, and return the response.
- **Example in VerityWeb:** Look at `docker/default.conf.template` where Nginx proxies to PHP-FPM:
  `fastcgi_pass 127.0.0.1:9000;`.
- **Likely Follow-Up:** *"Why not use Apache with `mod_php`?"*  
  *Answer:* Apache's `mod_php` embeds the PHP interpreter into every single Apache worker, consuming significant memory even when serving small static images. The Nginx + PHP-FPM architecture uses far less RAM.

---

### Question 20: How does Supervisord fit into your container architecture?
- **Simple Answer:** Docker containers are designed to run only one main program. Supervisord acts as the parent manager that starts and keeps both Nginx and PHP-FPM running together inside the same container.
- **Technical Answer:** In Linux containers, process ID 1 (PID 1) is responsible for process reaping and signal handling. Supervisord runs as PID 1. It reads `docker/supervisord.conf`, launches PHP-FPM and Nginx as child processes, streams their log output to stdout/stderr, and automatically restarts them if either process crashes.
- **Example in VerityWeb:** `docker/supervisord.conf` configures:
  `[program:nginx]` and `[program:php-fpm]`.
- **Likely Follow-Up:** *"What happens if Nginx or PHP-FPM exits unexpectedly?"*  
  *Answer:* Supervisord automatically restarts the exited process via `autorestart=true`. If the container itself fails, Render's orchestrator starts a new container instance.

---

### Question 21: Can you explain the production reverse-proxy header bug that was resolved?
- **Simple Answer:** Visiting the live website was returning an HTTP 404 because Laravel was redirecting users to a broken URL (`https:/https:/dashboard`) due to an empty host header from our cloud provider.
- **Technical Answer:** Render's edge proxy terminates SSL but does not supply the `X-Forwarded-Host` header. Nginx forwarded an empty string `""` to PHP-FPM. Because Laravel had `$middleware->trustProxies(at: '*')`, Symfony's Request class trusted the empty header, concluding the host was `""`. Redirects assembled as `https://` + `""` + `/dashboard`, generating `https:/dashboard`. The browser treated this as a relative path `/https:/dashboard` on the current domain, hitting an unregistered route and returning a 404.
- **Example in VerityWeb:** Fixed in `docker/nginx.conf` with:
  ```nginx
  map $http_x_forwarded_host $fastcgi_host {
      default $http_x_forwarded_host;
      "" $host;
  }
  ```
- **Likely Follow-Up:** *"Why did `curl` reveal this bug when standard browsers just showed 404?"*  
  *Answer:* Modern browsers automatically follow redirects and only display the final error page. Running `curl.exe -I https://verityweb.onrender.com/` exposed the raw `302 Found` header containing `Location: https:/https:/dashboard`.

---

### Question 22: How does Render assign port numbers to the Docker container?
- **Simple Answer:** Render picks a random port number (like 10000) and gives it to our container via an environment variable named `$PORT`.
- **Technical Answer:** In cloud container environments, host port binding is dynamic. Render injects the assigned internal port into the container environment as `${PORT}`. In `docker/entrypoint.sh`, we use `envsubst '${PORT}'` to inject this port into Nginx's `listen ${PORT};` directive before starting Nginx.
- **Example in VerityWeb:** In `docker/entrypoint.sh`:
  `envsubst '${PORT}' < /etc/nginx/templates/default.conf.template > /etc/nginx/http.d/default.conf`.
- **Likely Follow-Up:** *"What would happen if Nginx hardcoded `listen 80;` instead?"*  
  *Answer:* Render's edge router would be unable to connect to the container, and Render would mark the service as dead during health checking.

---

### Question 23: How does the application perform database migrations during automated deployment?
- **Simple Answer:** Every time a new container boots up on Render, it automatically runs any new database updates before opening the site to visitors.
- **Technical Answer:** In `docker/entrypoint.sh`, we execute `php artisan migrate --force`. The `--force` flag is mandatory in production because Laravel blocks migrations in `production` mode by default to prevent accidental data changes. The script runs synchronously before Supervisord starts Nginx, ensuring the database schema is completely up to date before any HTTP traffic is accepted.
- **Example in VerityWeb:** Look at line 9 in `docker/entrypoint.sh`:
  `php artisan migrate --force`.
- **Likely Follow-Up:** *"What if two containers boot at the exact same time during a horizontal scale event?"*  
  *Answer:* Laravel uses an atomic database lock table (`migrations` and PostgreSQL locks) to ensure only one instance executes migrations while the other waits.

---

### Question 24: What is the health check endpoint and why is `/up` used?
- **Simple Answer:** It is a special secret handshake URL that the cloud provider checks every few seconds to see if our website is still healthy and running.
- **Technical Answer:** Render monitors container health via HTTP probes. We configured `render.yaml` with `healthCheckPath: /up`. Laravel 11/13 includes a lightweight built-in `/up` route that tests database connectivity, cache accessibility, and framework readiness, returning an HTTP 200 OK.
- **Example in VerityWeb:** In `render.yaml`: `healthCheckPath: /up`. In `docker/default.conf.template`, the `/up` location block disables access logging to prevent log pollution.
- **Likely Follow-Up:** *"What does Render do if `/up` returns HTTP 500 or times out?"*  
  *Answer:* Render considers the deployment failed, halts traffic routing to the new container, and keeps the previous healthy deployment live.

---

### Question 25: How does Supabase provide connection pooling for PostgreSQL?
- **Simple Answer:** A connection pooler is like a phone switchboard that shares a few open database connections among dozens of incoming requests, preventing the database from crashing under heavy traffic.
- **Technical Answer:** In serverless or containerized environments, creating a new TCP and SSL connection to PostgreSQL on every HTTP request is slow and exhausts database connection limits. Supabase provides PgBouncer on port `6543`. Our application connects to the pooler with `DB_PORT=6543` and `DB_SSLMODE=require`, allowing hundreds of concurrent requests to reuse persistent database sockets efficiently.
- **Example in VerityWeb:** Documented in `FINAL_DEPLOYMENT_GUIDE.md` and `.env.example` as:
  `DB_PORT=6543`.
- **Likely Follow-Up:** *"Are there any limitations with PgBouncer transaction pooling?"*  
  *Answer:* Transaction-level pooling does not support prepared statements across different transactions, so PDO's `ATTR_EMULATE_PREPARES` is typically set to true in Laravel's PostgreSQL database configuration.

---

### Question 26: What is the difference between ephemeral container storage and persistent storage?
- **Simple Answer:** Ephemeral storage gets wiped clean every time the server restarts. Persistent storage keeps files forever in a cloud storage service like Amazon S3.
- **Technical Answer:** Docker containers use copy-on-write storage layers that are discarded when a container terminates. On Render's standard web tier, local disk files (`storage/app/public/`) do not survive redeployments. Database rows survive because Supabase is an external managed service. For enterprise permanent file storage, Laravel's `FILESYSTEM_DISK` would be configured to use AWS S3 or Cloudflare R2 via Flysystem.
- **Example in VerityWeb:** Transparently documented in `README.md` and `FINAL_REPOSITORY_HANDOVER.md` under Known Limitations.
- **Likely Follow-Up:** *"Why didn't you use S3 for this initial MVP?"*  
  *Answer:* To keep initial hosting costs at zero while focusing engineering effort on the core grounding engine, fact verification, and SSRF security. Adding S3 requires only updating `.env` credentials in Laravel's existing `config/filesystems.php`.
