# Cloud Deployment & Container Lifecycle Diagram

This diagram visualizes how code is compiled, containerized, and deployed to Render's cloud infrastructure.

```mermaid
flowchart TD
    GitPush["Developer Pushes to GitHub (main branch)"] --> RenderWebhook["Render Detects Push via Webhook"]
    
    subgraph BuildStage ["Render Build Pipeline"]
        RenderWebhook --> DockerBuild["Execute Dockerfile Multi-Stage Build"]
        DockerBuild --> Stage1["Stage 1 (node:20-alpine)\nRun: npm install && npm run build\n(Vite bundles React/TypeScript)"]
        Stage1 --> Stage2["Stage 2 (alpine:3.20)\nInstall PHP 8.3, Extensions, Nginx, Supervisord\nCopy compiled assets to public/build/"]
    end

    subgraph RuntimeStage ["Container Boot & Startup"]
        Stage2 --> Entrypoint["Run docker/entrypoint.sh"]
        Entrypoint --> Envsubst["Inject Render $PORT into default.conf"]
        Envsubst --> Migrate["Run: php artisan migrate --force\n(Applies any pending Supabase migrations)"]
        Migrate --> CacheWarming["Run: php artisan config:cache && route:cache"]
        CacheWarming --> LaunchSupervisor["Launch Supervisord (PID 1)"]
        LaunchSupervisor --> StartNginx["Start Nginx (Port $PORT)"]
        LaunchSupervisor --> StartFPM["Start PHP-FPM (127.0.0.1:9000)"]
    end

    subgraph HealthCheck ["Render Health Monitoring"]
        StartNginx --> CheckUp{"Probe HTTP GET /up"}
        CheckUp -->|200 OK| MarkLive["Service Marked as LIVE\nTraffic routed to new container"]
        CheckUp -->|Timeout / 500| Rollback["Deployment Fails / Old container kept"]
    end
```
