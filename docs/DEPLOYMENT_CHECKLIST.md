# Production Deployment Checklist

Before deploying VerityWeb to production (Render / Cloud container):

1. **Environment Variables:**
   - `APP_ENV=production`
   - `APP_DEBUG=false`
   - `APP_URL=https://verityweb.onrender.com`
   - `GEMINI_API_KEY`: Configured server-side in Render environment settings.
   - `DB_CONNECTION=pgsql`: Pointing to Supabase PostgreSQL with SSL mode enabled.
2. **Build Verification:**
   - Run `npx tsc --noEmit` and `npm run build`.
   - Verify all static chunks compile to `public/build/`.
3. **Database Migrations:**
   - Run `php artisan migrate --force`.
4. **Cache & Optimization:**
   - Run `php artisan config:cache`, `php artisan route:cache`, `php artisan view:cache`.
5. **Post-Deployment Sanity Check:**
   - Verify `GET /` redirects to `/login`.
   - Verify unauthenticated public site loads at `GET /sites/{slug}`.
