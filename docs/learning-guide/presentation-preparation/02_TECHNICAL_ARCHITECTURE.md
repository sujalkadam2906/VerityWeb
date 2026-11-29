# VerityWeb — Technical Architecture & System Design

**Author / Developer:** Sujal Kadam  
**Project:** VerityWeb — Truth-First AI Website Engine Grounded in Business Evidence  
**Stack:** Laravel 13, Inertia.js v2, React 18, TypeScript, Tailwind CSS, PostgreSQL (Supabase), Google Gemini 1.5 Flash, Docker  
**Production URL:** [https://verityweb.onrender.com](https://verityweb.onrender.com)  
**Repository:** [https://github.com/sujalkadam2906/VerityWeb](https://github.com/sujalkadam2906/VerityWeb)

---

## 1. System Architecture Overview

VerityWeb is engineered as a **Modular Monolith** pairing a robust Laravel 13 backend with an interactive React 18 + TypeScript frontend via the **Inertia.js v2** protocol.

The core design philosophy is **evidence-driven deterministic synthesis**: the system strictly enforces that no public marketing statement, facility, amenity, policy, or pricing tier is displayed without traceable evidence originating from an uploaded document (PDF/image), a researched external website, or explicit business owner confirmation.

### 1.1 Architectural Style: Modular Monolith vs. Distributed Microservices
Rather than splitting functionality across multiple independent microservices (e.g., separate Python PDF parser, Node.js API, and Go scraper), VerityWeb consolidates the entire domain within a high-cohesion Laravel application.
- **Benefits for VerityWeb:**
  1. **Zero Network Latency:** In-process method calls between the PDF extraction service, source research service, fact engine, and Gemini client eliminate HTTP serialization and network overhead.
  2. **ACID Transactional Guarantees:** Database modifications across project records, evidence artifacts, extracted images, and business facts execute within atomic database transactions (`DB::transaction`). If extraction or parsing fails, the system rolls back cleanly without leaving orphan records.
  3. **Simplified Cloud Infrastructure:** The entire application deploys as a single containerized Docker image running Nginx and PHP-FPM, minimizing operational complexity and cloud hosting costs.

### 1.2 System Layers
1. **Presentation Layer (React + Inertia.js v2):**
   - Single Page Application (SPA) user experience without client-side routing complexity.
   - Dual-use rendering architecture: `PublicSiteView.tsx` powers both the real-time interactive Studio Editor preview and the public visitor-facing site routes (`/sites/{slug}`).
   - Design Token Engine (`resources/js/types/theme.ts`) managing typography, palettes, borders, and shadows across 4 cohesive visual themes.
2. **Application & Routing Layer (Laravel Controllers & Form Requests):**
   - Route handling (`routes/web.php`) with authentication and authorization middleware (`auth`, `verified`).
   - Strict multi-tenant data isolation enforced by ownership verification (`authorizeOwner()`).
   - Transactional state updates for section content, ordering, and theme switching.
3. **Domain Service Layer (Dedicated Business Logic):**
   - `DocumentProcessingService.php`: Pure-PHP raster byte extraction (DCTDecode JPEG streams) and PDF text decoding with Windows-1252 to UTF-8 normalization.
   - `SourceResearchService.php`: Secure HTTP web crawling with DNS pre-resolution and CIDR denylisting to thwart Server-Side Request Forgery (SSRF).
   - `FactExtractionService.php`: Entity extraction, heuristic classification, and cross-source conflict detection.
   - `WebsiteGenerationService.php`: Evidence synthesis, schema compilation, and deterministic fallback generation.
   - `GeminiService.php`: Structured LLM interaction using Google Gemini 1.5 Flash in JSON mode.
4. **Data & Persistence Layer (PostgreSQL + Supabase / SQLite):**
   - Supabase PostgreSQL in production with connection pooling (`pgbouncer`) and JSONB indexing.
   - In-memory SQLite for instantaneous, isolated automated test runs.
   - Hybrid relational + document model: relational tables for business identity and evidence provenance; typed JSON columns (`sections_data`, `theme_settings`) for dynamic website section trees.
   - PostgreSQL Base64 image caching to survive ephemeral cloud filesystem wipes.

---

## 2. End-to-End Data Flow & Lifecycle

The lifecycle of a business website in VerityWeb flows through six distinct phases:

```
[Phase 1: Intake]       --> [Phase 2: Ingestion & Extraction] --> [Phase 3: Conflict Verification]
Business Profile            PDF Binary Decompression              Entity Classification
Target Research URL         Raster Image Byte Extraction          Cross-Source Discrepancy Gate
PDF Documents / Flyers      Hardened SSRF Web Crawl               Owner Discrepancy Resolution
         |                                                                   |
         v                                                                   v
[Phase 6: Public Site]  <-- [Phase 5: Studio Customization]    <-- [Phase 4: Grounded Synthesis]
SEO & Social Meta Tags      Live Responsive Viewports (390px)     Structured Gemini 1.5 Flash
Lazy Media Rehydration      4 Design Token Themes (Midnight)      Zero-Hallucination Grounding
Zero-Divergence UI          Atomic Section Reordering             Deterministic Fallback
```

### Phase 1: Intake & Evidence Submission
1. The user logs in and submits the project creation form (`/projects/create`).
2. Fields collected include business name, category (hotel, restaurant, clinic, service, retail), city, physical address, phone number, external website URL, and file attachments (PDF flyers, brochures, menus).
3. The request hits `ProjectController::store` inside a database transaction. A `BusinessProject` record is initialized with status `draft`.

### Phase 2: Multi-Source Evidence Ingestion
1. **Document Processing (`DocumentProcessingService.php`):**
   - Attached PDFs are saved to private storage (`storage/app/evidence/`).
   - The file is read as raw binary. The service executes `extractPdfText`, scanning for PDF text stream objects (`/Filter /FlateDecode`), decompressing zlib streams, and stripping PDF text operators (`BT`, `ET`, `Tj`, `TJ`).
   - Legacy character encodings (e.g., Windows-1252 smart quotes `0x93`, `0x94`) are sanitized and converted to strict UTF-8 to prevent database encoding exceptions.
   - Simultaneously, `extractPdfImages` scans for raster image streams (`/Subtype /Image /Filter /DCTDecode`), extracts raw JPEG byte markers (`0xFFD8` to `0xFFD9`), verifies image dimensions and aspect ratios, categorizes them (`hero_photo`, `room_photo`, `gallery_photo`), saves them to the public disk, and encodes a Base64 backup directly into `business_evidences.metadata`.
2. **Web Research (`SourceResearchService.php`):**
   - If an external URL is provided, it passes through `validateUrlSecurity`:
     - Scheme must be `http` or `https`.
     - Host is resolved to an IPv4/IPv6 address before making any HTTP request.
     - The IP is checked against private IP ranges (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`), loopback (`127.0.0.0/8`), link-local/cloud metadata (`169.254.169.254`), and multicast.
   - If valid, a non-blocking 5-second GET request fetches the HTML body, strips scripts/styles, and extracts relevant text.

### Phase 3: Fact Extraction & Conflict Verification
1. `FactExtractionService::extractAndStoreFacts` analyzes the intake inputs, PDF text, and scraped website content.
2. Discrete business entities are parsed:
   - Identity (Name, Category, Tagline)
   - Contact (Phone, Email, Physical Address, City, Postal Code)
   - Offerings (Room types, menu items, service packages)
   - Amenities (Wi-Fi, parking, breakfast, air conditioning)
   - Policies (Check-in/out hours, cancellation terms, payment methods)
3. **Cross-Source Conflict Detection (`detectConflicts`):**
   - If the intake form lists phone `+1 555-0100` but the uploaded PDF brochure lists `+1 555-0199`, the system flags a `conflict`.
   - The conflict is persisted on the `business_facts` record with `conflict_with_id` pointing to the conflicting fact and `status = 'pending_review'`.
   - The user is redirected to the Review screen (`/projects/{id}/review`), where conflicting facts are highlighted in an interactive resolution card. The user selects the canonical truth, which updates the fact status to `confirmed`.

### Phase 4: Grounded Website Synthesis
1. The user clicks **Generate Website** (`/projects/{id}/generate`), invoking `WebsiteGenerationService::generateWebsite`.
2. The service gathers all `confirmed` facts and extracted media assets.
3. It builds a structured Gemini prompt:
   - System instruction enforces: *"You are a precise, evidence-grounded website copywriter. You MUST ONLY use the provided facts. Do NOT invent amenities, policies, star ratings, fake customer reviews, or unverified claims. If an item is missing from the evidence, omit it."*
   - Requests a rigid JSON schema specifying sections: `hero`, `story`, `accommodations` (or `services`), `amenities`, `gallery`, `policies`, `faqs`, and `contact`.
4. `GeminiService::generateStructuredContent` sends the payload to Google Gemini 1.5 Flash via REST with temperature `0.2`.
5. **Deterministic Fallback Engine:**
   - If the Gemini API key is missing, network fails, or the response does not validate against the JSON schema, the system executes `generateBaselineWebsite`.
   - This offline synthesizer builds high-fidelity, verified sections directly from the confirmed facts database, guaranteeing zero downtime.
6. The resulting section hierarchy and default theme (`elegant-premium`) are saved into `business_projects.sections_data` and `business_projects.theme_settings`.

### Phase 5: Studio Editor Customization
1. The user accesses `/projects/{id}/editor`, rendering `Projects/Editor.tsx`.
2. The editor features:
   - **Dual-Pane Layout:** Left control drawer for section toggling, reordering, copy editing, and theme selection; right pane for real-time live preview.
   - **Responsive Viewport Controls:** Toggles between Desktop (full width), Tablet (768px), and Mobile (390px) simulation with realistic device frame containers.
   - **4 Design Token Themes:** Real-time theme switching between Elegant Premium, Modern Minimal, Warm Classic, and Bold Contemporary (Midnight).
   - **Media Library:** Allows replacing section hero photos and gallery items with extracted PDF photographs or newly uploaded images.
3. Edits are saved via atomic `PATCH /projects/{id}/sections` calls.

### Phase 6: Public Publishing
1. When the owner clicks **Publish Website**, `ProjectController::publish` validates that required identity facts exist, marks `is_published = true`, sets `published_at = now()`, and assigns a clean slug (e.g., `/sites/hotel-impression`).
2. Public visitors access `/sites/{slug}`, served by `PublicSiteController::show`.
3. The controller renders `PublicSiteView.tsx` with SEO meta tags, OpenGraph previews, and fast client hydration.
4. If an image file was wiped by a cloud container restart, `PublicSiteController::asset` intercepts the asset request and lazily rehydrates the binary from the PostgreSQL Base64 backup.

---

## 3. System Architecture & Sequence Diagrams

### 3.1 High-Level Architecture Diagram

```mermaid
flowchart TD
    subgraph ClientLayer ["Client Browser / Presentation"]
        OwnerBrowser["Business Owner (Admin Browser)"]
        VisitorBrowser["Public Visitor (Mobile / Desktop)"]
    end

    subgraph AppContainer ["Docker Container (Render.com)"]
        Nginx["Nginx Web Server (Port 80/443)"]
        PHPFPM["PHP-FPM (PHP 8.3 Runtime)"]
        
        subgraph LaravelApp ["Laravel 13 Application"]
            Router["Inertia / Web Routing Engine"]
            
            subgraph Controllers ["HTTP Controllers"]
                PC["ProjectController"]
                PSC["PublicSiteController"]
                DC["DashboardController"]
            end
            
            subgraph Services ["Domain Services"]
                DPS["DocumentProcessingService\n(Pure-PHP DCTDecode & Text)"]
                SRS["SourceResearchService\n(SSRF Pre-DNS & Scraper)"]
                FES["FactExtractionService\n(Entity & Conflict Engine)"]
                WGS["WebsiteGenerationService\n(Grounding & Section Compiler)"]
                GS["GeminiService\n(Gemini 1.5 Flash Client)"]
            end
            
            subgraph ViewLayer ["Inertia React View Layer"]
                EditorView["Projects/Editor.tsx\n(Studio Editor)"]
                PublicView["Components/PublicSiteView.tsx\n(Unified Site Renderer)"]
                ThemeTokens["types/theme.ts\n(4 Design Token Themes)"]
            end
        end
        
        subgraph LocalDisk ["Ephemeral Local Storage"]
            PublicStorage["storage/app/public/media/"]
            EvidenceStorage["storage/app/evidence/"]
        end
    end

    subgraph ExternalServices ["External Cloud Services"]
        SupabaseDB[("PostgreSQL 15 (Supabase)\n- users & projects\n- evidences & facts\n- Base64 Media Backups")]
        GeminiAPI["Google Gemini 1.5 Flash API\n(Structured JSON Mode)"]
        TargetWeb["External Business Website\n(Target Scrape Source)"]
    end

    %% Connections
    OwnerBrowser -->|HTTPS Requests| Nginx
    VisitorBrowser -->|HTTPS Requests| Nginx
    Nginx -->|FastCGI| PHPFPM
    PHPFPM --> Router
    Router --> Controllers
    
    PC --> DPS
    PC --> SRS
    PC --> FES
    PC --> WGS
    WGS --> GS
    GS -->|REST API (Bearer Key)| GeminiAPI
    SRS -->|Hardened HTTP GET| TargetWeb
    
    Controllers --> ViewLayer
    ViewLayer -->|Inertia Page Props| ClientLayer
    
    DPS -->|Store Extracted JPEGs| PublicStorage
    DPS -->|Store Raw Uploads| EvidenceStorage
    
    Controllers -->|Eloquent ORM / ACID Trans| SupabaseDB
    PSC -->|Lazy Asset Rehydration| SupabaseDB
    PSC -->|Stream Asset| VisitorBrowser
```

---

### 3.2 End-to-End Generation & Publishing Sequence Diagram

```mermaid
sequenceDiagram
    autonumber
    actor Owner as Business Owner
    participant Web as Inertia/React Frontend
    participant PC as ProjectController
    participant DPS as DocumentProcessingService
    participant SRS as SourceResearchService
    participant FES as FactExtractionService
    participant DB as PostgreSQL (Supabase)
    participant WGS as WebsiteGenerationService
    participant Gemini as Google Gemini 1.5 Flash
    actor Visitor as Public Visitor
    participant PSC as PublicSiteController

    %% Step 1: Intake
    Owner->>Web: Submit Business Profile, PDF & URL
    Web->>PC: POST /projects (multipart/form-data)
    activate PC
    PC->>DB: BEGIN Transaction
    PC->>DB: INSERT business_projects (status: 'draft')
    PC->>DPS: processUpload(PDF file)
    activate DPS
    DPS->>DPS: extractPdfText() (FlateDecode decompression)
    DPS->>DPS: extractPdfImages() (DCTDecode JPEG extraction)
    DPS->>DB: INSERT business_evidences (text, metadata, base64_data)
    deactivate DPS
    
    alt Target URL Provided
        PC->>SRS: fetchAndResearch(url)
        activate SRS
        SRS->>SRS: validateUrlSecurity() (DNS check against CIDR blocks)
        SRS->>SRS: HTTP GET & HTML Text Extraction
        SRS->>DB: INSERT business_evidences (type: 'url', text)
        deactivate SRS
    end
    
    PC->>FES: extractAndStoreFacts(project, evidences)
    activate FES
    FES->>FES: Classify Entities & Detect Cross-Source Conflicts
    FES->>DB: INSERT business_facts (status: 'pending' or 'conflict')
    deactivate FES
    PC->>DB: COMMIT Transaction
    PC-->>Web: Redirect to /projects/{id}/review
    deactivate PC

    %% Step 2: Review & Resolution
    Owner->>Web: Confirm Canonical Phone Number (Resolves Conflict)
    Web->>PC: POST /projects/{id}/facts/confirm
    PC->>DB: UPDATE business_facts SET status='confirmed'
    PC-->>Web: Redirect to /projects/{id}/generation

    %% Step 3: Synthesis
    Owner->>Web: Click "Generate Website"
    Web->>PC: POST /projects/{id}/generate
    activate PC
    PC->>WGS: generateWebsite(project)
    activate WGS
    WGS->>DB: SELECT confirmed facts & extracted images
    WGS->>WGS: buildSynthesisPrompt(strict grounding rules)
    WGS->>Gemini: POST /v1beta/models/gemini-1.5-flash:generateContent (JSON Schema)
    activate Gemini
    Gemini-->>WGS: JSON Response (Hero, Story, Amenities, Policies, FAQs)
    deactivate Gemini
    WGS->>DB: UPDATE business_projects (sections_data, theme_settings)
    deactivate WGS
    PC-->>Web: Redirect to /projects/{id}/editor
    deactivate PC

    %% Step 4: Customization & Publish
    Owner->>Web: Select "Midnight" Theme, Reorder Sections, Click "Publish"
    Web->>PC: POST /projects/{id}/publish
    PC->>DB: UPDATE business_projects SET is_published=true, slug='hotel-impression'
    PC-->>Web: Return Live Public URL (/sites/hotel-impression)

    %% Step 5: Visitor Access & Rehydration
    Visitor->>PSC: GET /sites/hotel-impression
    activate PSC
    PSC->>DB: SELECT * FROM business_projects WHERE slug='hotel-impression'
    PSC-->>Visitor: Render PublicSiteView.tsx (HTML + Inertia Props)
    deactivate PSC
    
    Visitor->>PSC: GET /sites/hotel-impression/assets/{id}
    activate PSC
    alt Local File Missing on Ephemeral Disk
        PSC->>DB: SELECT metadata->>'base64_data' FROM business_evidences
        PSC->>PSC: file_put_contents(local disk) [Lazy Rehydration]
    end
    PSC-->>Visitor: 200 OK (image/jpeg binary stream)
    deactivate PSC
```

---

## 4. Codebase Directory Structure & File Mapping

The application follows standard Laravel conventions enhanced with domain services and an Inertia React frontend.

```
VerityWeb/
├── app/
│   ├── Http/
│   │   ├── Controllers/
│   │   │   ├── ProjectController.php          # Intake, Review, Generation, Editor, Publish
│   │   │   ├── PublicSiteController.php       # Public site rendering & lazy asset rehydration
│   │   │   ├── DashboardController.php        # Owner project overview and metrics
│   │   │   └── ProfileController.php          # User profile and account settings
│   │   └── Requests/
│   │       ├── StoreProjectRequest.php        # Non-blocking intake validation
│   │       └── UpdateSectionsRequest.php      # Atomic editor section updates
│   ├── Models/
│   │   ├── User.php                           # Multi-tenant account model
│   │   ├── BusinessProject.php                # Canonical project entity & JSONB columns
│   │   ├── BusinessEvidence.php               # Raw evidence records & Base64 cache
│   │   └── BusinessFact.php                   # Granular verified facts & conflict tracking
│   └── Services/
│       ├── DocumentProcessingService.php      # Pure-PHP JPEG extraction & PDF text decoding
│       ├── SourceResearchService.php          # Hardened SSRF crawler & metadata extractor
│       ├── FactExtractionService.php          # Heuristic entity classifier & conflict detector
│       ├── WebsiteGenerationService.php       # Grounding synthesis & deterministic fallback
│       └── GeminiService.php                  # Google Gemini 1.5 Flash client (REST/JSON)
├── config/
│   ├── app.php                                # Application configuration & service providers
│   ├── database.php                           # PostgreSQL, SQLite, and connection pooling
│   └── services.php                           # Gemini API key and model definitions
├── database/
│   └── migrations/
│       ├── 2026_03_28_000001_create_business_projects_table.php
│       ├── 2026_03_28_000002_create_business_evidences_table.php
│       └── 2026_03_28_000003_create_business_facts_table.php
├── resources/
│   └── js/
│       ├── Components/
│       │   ├── PublicSiteView.tsx             # Shared high-fidelity website renderer
│       │   ├── BrandLogo.tsx                  # Geometric SVG VerityWeb verification symbol
│       │   ├── ResponsiveNavbar.tsx           # Mobile-responsive navigation header
│       │   └── Modal.tsx                      # Accessible modal dialogs
│       ├── Pages/
│       │   ├── Welcome.tsx                    # Public marketing homepage
│       │   ├── Dashboard.tsx                  # Project management dashboard
│       │   ├── Projects/
│       │   │   ├── Create.tsx                 # Intake form (profile, files, URL)
│       │   │   ├── Review.tsx                 # Fact review & conflict resolution UI
│       │   │   ├── Generation.tsx             # Generation progress & status indicator
│       │   │   ├── Editor.tsx                 # Studio Editor (dual-pane, themes, viewports)
│       │   │   └── Publish.tsx                # Publishing confirmation & public URL share
│       │   └── Sites/
│       │       └── Public.tsx                 # Public website wrapper (SEO meta tags)
│       └── types/
│           ├── index.d.ts                     # Core TypeScript interfaces (User, PageProps)
│           ├── project.ts                     # BusinessProject, Section, and Fact types
│           └── theme.ts                       # 4 Design Token Themes & token definitions
├── routes/
│   ├── web.php                                # Application web routes & auth middleware
│   └── auth.php                               # Breeze authentication routes
├── tests/
│   ├── Feature/
│   │   ├── WebsiteEngine2Test.php             # Core Engine 2.0 verification suite
│   │   ├── ProductionReadinessRemediationTest.php # Factual accuracy & regression suite
│   │   └── EvidenceAndFactTest.php            # PDF ingestion & SSRF security tests
│   └── TestCase.php                           # Base test case with SQLite in-memory setup
├── Dockerfile                                 # Multi-stage Docker build (Alpine, Nginx, PHP-FPM)
├── docker-compose.yml                         # Local container orchestration
└── vite.config.js                             # Vite bundler configuration with React plugin
```

### 4.1 Detailed Method & Responsibility Mapping

| File Path | Key Methods | Core Responsibility |
| :--- | :--- | :--- |
| `app/Http/Controllers/ProjectController.php` | `store`, `review`, `confirmFacts`, `generateSite`, `editor`, `updateSections`, `publish`, `authorizeOwner` | Orchestrates the business lifecycle; validates inputs; enforces multi-tenant ownership security. |
| `app/Http/Controllers/PublicSiteController.php` | `show`, `asset` | Serves public websites by slug; streams media assets; performs on-demand Base64 lazy rehydration. |
| `app/Services/DocumentProcessingService.php` | `processUpload`, `extractPdfText`, `extractPdfImages`, `normalizeToUtf8` | Decompresses PDF FlateDecode streams; extracts DCTDecode JPEG byte markers; categorizes photo dimensions. |
| `app/Services/SourceResearchService.php` | `fetchAndResearch`, `validateUrlSecurity`, `extractMetadataAndText` | Validates URLs against SSRF CIDR blocks; performs non-blocking HTTP fetch; cleans HTML into text. |
| `app/Services/FactExtractionService.php` | `extractAndStoreFacts`, `detectConflicts`, `resolveConflict` | Parses discrete entities (identity, contact, amenities); flags contradictory claims across sources. |
| `app/Services/WebsiteGenerationService.php` | `generateWebsite`, `generateBaselineWebsite`, `buildSynthesisPrompt` | Constructs strict grounding prompt; synthesizes 8 structured sections; executes deterministic offline fallback. |
| `app/Services/GeminiService.php` | `generateStructuredContent`, `regenerateSectionContent` | Calls Google Gemini 1.5 Flash via REST; parses structured JSON output; enforces timeout safety. |
| `resources/js/Components/PublicSiteView.tsx` | Functional React Component | Renders all 8 website sections; handles mobile hamburger menus, interactive FAQ toggles, and inquiry forms. |
| `resources/js/types/theme.ts` | `WEBSITE_THEMES`, `getThemeTokens` | Defines design tokens (fonts, colors, radii, shadows) across 4 themes: Elegant, Modern, Warm, Bold/Midnight. |

---

## 5. Database Schema & Data Models

VerityWeb uses a **hybrid relational-document model** implemented in PostgreSQL. Relational columns provide ACID guarantees, foreign-key cascade integrity, and indexed lookups, while JSONB columns store dynamic section hierarchies and theme tokens.

```mermaid
erDiagram
    users ||--o{ business_projects : "owns"
    business_projects ||--o{ business_evidences : "contains"
    business_projects ||--o{ business_facts : "grounds"
    business_facts ||--o| business_evidences : "originates_from"
    business_facts ||--o| business_facts : "conflicts_with"

    users {
        bigint id PK
        string name
        string email UK
        string password
        timestamp created_at
    }

    business_projects {
        bigint id PK
        bigint user_id FK
        string name
        string slug UK
        string category
        string city
        string address
        string phone
        string website_url
        string status
        boolean is_published
        timestamp published_at
        jsonb sections_data
        jsonb theme_settings
        timestamp created_at
    }

    business_evidences {
        bigint id PK
        bigint business_project_id FK
        string type "pdf | url | intake"
        string source_name
        string file_path
        text extracted_text
        jsonb metadata "dimensions, base64_data"
        timestamp created_at
    }

    business_facts {
        bigint id PK
        bigint business_project_id FK
        bigint business_evidence_id FK
        bigint conflict_with_id FK
        string category "identity | contact | amenity | policy"
        string key
        text value
        jsonb structured_value
        float confidence_score
        string status "confirmed | pending | conflict"
        text conflict_explanation
        timestamp created_at
    }
```

### 5.1 Deep Schema Analysis

1. **`business_projects.sections_data` (JSONB):**
   - Stores the structured array of website sections (`hero`, `story`, `accommodations`, `amenities`, `gallery`, `policies`, `faqs`, `contact`).
   - Each section object contains:
     ```json
     {
       "id": "hero-section-1",
       "type": "hero",
       "title": "Hotel Impression Lodging Deluxe",
       "subtitle": "Comfortable lodging in the historic heart of the city",
       "visible": true,
       "order": 1,
       "content": {
         "badge": "Verified Lodging",
         "cta_text": "Inquire Today",
         "cta_link": "#contact",
         "background_image": "/sites/hotel-impression/assets/12"
       }
     }
     ```
   - **Why JSONB?** Avoids maintaining 8 distinct normalized section tables. Allows the Studio Editor to reorder, add, or toggle sections with a single atomic update.

2. **`business_evidences.metadata` (JSONB):**
   - For raster images extracted from PDFs, stores metadata including width, height, aspect ratio, image category, and the complete `base64_data` string.
   - Example:
     ```json
     {
       "width": 1200,
       "height": 800,
       "aspect_ratio": 1.5,
       "encoding": "DCTDecode",
       "category": "hero_photo",
       "base64_data": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2w..."
     }
     ```

3. **`business_facts` (Self-Referencing Conflict Tracking):**
   - The foreign key `conflict_with_id` references another row in `business_facts`.
   - When a discrepancy is detected between intake and a PDF, both rows are flagged with `status = 'conflict'`, and `conflict_explanation` describes the discrepancy (e.g., *"Phone number in PDF (+1 555-0199) differs from intake form (+1 555-0100)"*).
   - Once the owner selects the correct value, the chosen record updates to `status = 'confirmed'`, while the invalid record is set to `status = 'rejected'`.

---

## 6. Security Architecture & Threat Modeling

VerityWeb processes untrusted user uploads (PDFs) and untrusted external web resources (URLs). Security is implemented with defense-in-depth principles across five layers:

```
[Layer 1: Network & SSRF Defense]  --> Pre-request DNS resolution + CIDR denylisting
[Layer 2: Multi-Tenant Access]      --> Strict ownership gating via $this->authorizeOwner()
[Layer 3: File & Binary Security]   --> Pure-PHP in-memory stream parsing (no shell execution)
[Layer 4: Database Injection]       --> Parameterized PDO queries + Eloquent ORM
[Layer 5: Client-Side Escaping]     --> React JSX automatic contextual HTML entity encoding
```

### 6.1 Server-Side Request Forgery (SSRF) Hardening
When crawling user-supplied URLs, malicious actors often attempt SSRF attacks to probe internal networks, read local services (`127.0.0.1:6379`), or steal cloud credentials via the AWS/GCP metadata service (`169.254.169.254`).

`SourceResearchService::validateUrlSecurity` prevents SSRF by:
1. **Scheme Validation:** Enforcing `http` or `https` schemes; rejecting `file://`, `gopher://`, or `dict://`.
2. **Pre-Request DNS Resolution:** Resolving the hostname to an IP address using PHP's `dns_get_record()` before initiating any connection.
3. **CIDR Range Rejection:**
   - `127.0.0.0/8` (Loopback)
   - `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16` (Private RFC 1918 networks)
   - `169.254.0.0/16` (Link-local and cloud provider instance metadata services)
   - `0.0.0.0/8` (Broadcast)
   - `224.0.0.0/4` (Multicast)
4. **Connection Timeout:** Enforcing a strict 5-second socket timeout to prevent Slowloris resource exhaustion.

### 6.2 Binary File Parsing Security (Pure-PHP vs. Shell Executables)
Many web applications use CLI wrappers around external tools like `pdftotext` or `pdfimages`. Spawning subshells via `shell_exec` introduces major vulnerabilities:
- Shell argument injection if filenames contain shell metacharacters (`$(rm -rf /)`).
- Memory-corruption vulnerabilities in legacy C/C++ image libraries.
- Missing binary dependencies on minimalist Docker containers.

**VerityWeb's Defense:**
- Text decompression and raster image extraction are implemented in **pure PHP** using native string operations and PHP's compiled `zlib` / `gd` extensions.
- Binary boundaries (`0xFFD8` to `0xFFD9` for JPEGs) are located using byte-offset substring searches (`strpos`).
- No shell subprocesses are spawned during standard execution.

### 6.3 Multi-Tenant Isolation & Authorization
Every state-mutating route in `ProjectController.php` invokes `$this->authorizeOwner($project)`.
```php
protected function authorizeOwner(BusinessProject $project): void
{
    if ($project->user_id !== Auth::id()) {
        abort(403, 'Unauthorized access to this business project.');
    }
}
```
This guarantees that authenticated users cannot view, edit, regenerate, or delete projects belonging to other accounts, preventing Insecure Direct Object Reference (IDOR) attacks.

---

## 7. Performance, Reliability & Cloud Durability

### 7.1 Ephemeral Filesystem Durability
VerityWeb is hosted on Render's containerized infrastructure. Cloud platform containers have **ephemeral filesystems**: every code deployment or instance restart completely rebuilds the container from its Docker image, wiping files saved in `storage/app/public/`.

**The Durability Problem:**
If a business owner uploads a brochure, extracts photos, and publishes a website, a subsequent deployment restart wipes the local `/media/` folder, resulting in broken image icons across all public websites.

**VerityWeb's Dual-Store Solution:**
1. **Primary Store:** High-performance local disk storage (`storage/app/public/media/`) for sub-millisecond static file serving by Nginx.
2. **Durability Cache:** When an image is extracted or uploaded, its binary is Base64-encoded and persisted in the `business_evidences.metadata['base64_data']` JSONB column in PostgreSQL.
3. **Lazy Disk Rehydration:** When `PublicSiteController::asset($projectSlug, $evidenceId)` receives an image request, it first checks if the local file exists. If missing, it fetches the Base64 string from PostgreSQL, executes `file_put_contents` to restore the physical file, and streams the binary. Subsequent requests hit the physical file instantly.

### 7.2 Sub-Second Public Website Performance
- **Zero Database JOIN Overhead:** Public websites load via a single query: `BusinessProject::where('slug', $slug)->firstOrFail()`. All section content and theme tokens reside inside pre-compiled JSONB columns.
- **Inertia Client Caching:** Inertia maintains client-side page state, eliminating full HTML document re-parsing when navigating between pages.
- **Vite Production Bundling:** Assets are pre-compiled and compressed using Vite with code splitting, keeping initial JavaScript payloads under 90KB gzipped.

---

## 8. Summary of Technical Architecture Verification

| Architectural Invariant | Requirement | Verified Mechanism in Code |
| :--- | :--- | :--- |
| **Grounded Copy** | No unverified claims or fake reviews | Gemini system prompt + `WebsiteGenerationService::buildSynthesisPrompt` |
| **SSRF Immune** | Reject private & metadata IP blocks | `SourceResearchService::validateUrlSecurity` CIDR filtering |
| **Cloud Durability** | Photos survive container restarts | `PublicSiteController::asset` lazy Base64 disk rehydration |
| **Visual Parity** | 100% fidelity between Editor and Public | Shared `PublicSiteView.tsx` component |
| **Multi-Tenant Security**| Zero cross-account data leakage | `$this->authorizeOwner()` on all controller actions |
| **Offline Resilience** | Website generation succeeds without AI key | `WebsiteGenerationService::generateBaselineWebsite` deterministic fallback |
