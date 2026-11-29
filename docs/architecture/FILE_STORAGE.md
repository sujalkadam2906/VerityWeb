# File Storage & Asset Serving Architecture

## 1. Storage Abstraction
- Uploaded evidence (PDFs, images) are stored locally in `storage/app/evidence/{project_id}/` via Laravel's local filesystem disk.
- Database records (`business_evidences`) track metadata: `file_name`, `mime_type`, `file_size`, and extraction status.

## 2. Public Asset Serving
- To prevent path traversal and arbitrary file reads, public assets are served via a controlled controller route:
  `GET /sites/{slug}/assets/{evidence}`
- The route checks that:
  1. The project with `{slug}` is published (`is_published = true`).
  2. The evidence belongs to that project and is of type `image`.
  3. The local file exists on disk.
- Returns a `BinaryFileResponse` with appropriate `Cache-Control` headers.

## 3. Ephemeral Cloud Filesystem Considerations
- On Render free web services, the container disk is ephemeral.
- PostgreSQL database records on Supabase are 100% persistent.
- For enterprise-grade permanent asset durability across container redeployments, an S3-compatible driver (Cloudflare R2 or AWS S3) can be configured in `config/filesystems.php`.
