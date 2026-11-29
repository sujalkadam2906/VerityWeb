# Chapter 08 — Database & Data Flow (PostgreSQL & Supabase)

## Learning Objective
Understand how VerityWeb organizes, stores, and protects data. Learn the schema of all database tables, how Eloquent models map to PostgreSQL, and follow a concrete example of a bakery stored in the database.

---

## 1. What is a Relational Database?

A relational database is like a collection of digital spreadsheets (called **tables**). 
Each table has **columns** (attributes, like `name` or `email`) and **rows** (individual records, like a specific user).
Tables are connected to one another through **relationships** using special columns called **foreign keys**.

### Why PostgreSQL on Supabase?
- **Data Integrity:** PostgreSQL enforces strict data types, foreign key constraints, and ACID transactions, ensuring records are never partially saved or corrupted.
- **Native JSON Support (JSONB):** The generated website layout has dynamic sections (Hero, Story, Services, etc.). PostgreSQL can store this structured data in a `jsonb` column, allowing fast reading without requiring a separate table for every button or paragraph.
- **Supabase Cloud:** Provides managed, reliable cloud PostgreSQL hosting with automatic SSL, connection pooling, and automated backups.

---

## 2. Entity Relationship Diagram (ERD)

Here is the exact schema created by our migrations:

```mermaid
erDiagram
    USERS ||--o{ BUSINESS_PROJECTS : "owns (1 to many)"
    BUSINESS_PROJECTS ||--o{ BUSINESS_EVIDENCES : "has (1 to many)"
    BUSINESS_PROJECTS ||--o{ BUSINESS_FACTS : "has (1 to many)"
    BUSINESS_EVIDENCES ||--o{ BUSINESS_FACTS : "source of (optional 1 to many)"

    USERS {
        bigint id PK
        string name
        string email UK
        timestamp email_verified_at
        string password
        string remember_token
        timestamps created_at_updated_at
    }

    BUSINESS_PROJECTS {
        bigint id PK
        bigint user_id FK
        string name
        string city
        string category
        string slug UK
        string status
        jsonb sections_data
        boolean is_published
        timestamp published_at
        timestamps created_at_updated_at
    }

    BUSINESS_EVIDENCES {
        bigint id PK
        bigint business_project_id FK
        string file_name
        string file_type
        string file_path
        string source_url
        string status
        jsonb metadata
        timestamps created_at_updated_at
    }

    BUSINESS_FACTS {
        bigint id PK
        bigint business_project_id FK
        bigint business_evidence_id FK
        string key
        text value
        float confidence
        string status
        boolean is_confirmed
        jsonb metadata
        timestamps created_at_updated_at
    }
```

---

## 3. The 4 Core Tables Explained

### 1. `users` Table
- Stores user accounts.
- Created by: `database/migrations/0001_01_01_000000_create_users_table.php`.
- Key columns: `id`, `name`, `email`, `password`.

### 2. `business_projects` Table
- Represents a business website project.
- Created by: `database/migrations/2026_11_26_082030_create_business_projects_table.php`.
- Key columns:
  - `user_id`: Foreign key pointing to the owner in `users`.
  - `slug`: Unique URL identifier (e.g. `golden-crust-bakery`).
  - `status`: Lifecycle stage (`draft`, `verified`, `generated`, `published`).
  - `sections_data`: JSONB column storing the final copy and layout for all website sections.
  - `is_published`: Boolean (`true` = live to public, `false` = draft).

### 3. `business_evidences` Table
- Stores files, links, and documents uploaded by the user.
- Created by: `database/migrations/2026_11_27_100000_create_business_evidences_table.php`.
- Key columns:
  - `file_type`: Type of source (`url`, `pdf`, `image`).
  - `source_url`: External website address if type is `url`.
  - `file_path`: Storage location in `storage/app/public/` if type is `pdf` or `image`.
  - `metadata`: JSONB containing extracted title, description, or blocking errors.

### 4. `business_facts` Table
- Stores individual extracted facts about the business.
- Created by: `database/migrations/2026_11_27_100001_create_business_facts_table.php`.
- Key columns:
  - `key`: The fact category (`phone`, `address`, `hours`, `headline`, `service`).
  - `value`: The text of the fact (e.g. `(512) 555-0199`).
  - `confidence`: Decimal from `0.0` to `1.0` indicating extraction certainty.
  - `status`: State of the fact (`extracted`, `confirmed`, `conflicting`, `rejected`).
  - `is_confirmed`: Boolean. Only facts with `is_confirmed = true` are ever sent to Gemini.

---

## 4. Concrete Example: Maria's Bakery in the Database

Let us look at actual database rows for **"Golden Crust Bakery"**:

### `business_projects` Row:
| id | user_id | name | city | slug | status | is_published | sections_data |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **101** | **7** | Golden Crust Bakery | Austin, TX | golden-crust-bakery | published | true | `{"hero": {"headline": "Artisan Sourdough"}, "hours": {"text": "8am-4pm"}}` |

### `business_evidences` Rows:
| id | business_project_id | file_name | file_type | source_url | status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **501** | **101** | menu.pdf | pdf | NULL | processed |
| **502** | **101** | goldencrustbakery.com | url | `https://goldencrustbakery.com` | processed |

### `business_facts` Rows:
| id | business_project_id | business_evidence_id | key | value | confidence | status | is_confirmed |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **901** | **101** | 502 | phone | (512) 555-0199 | 0.95 | confirmed | **true** |
| **902** | **101** | 501 | hours | Wed-Sun: 8am-4pm | 0.90 | confirmed | **true** |
| **903** | **101** | 501 | product | Country Sourdough Loaf | 0.92 | confirmed | **true** |

---

## 5. Key Takeaway

VerityWeb's database schema guarantees **traceability**: every business fact links back to the specific piece of evidence from which it was extracted, and every project strictly belongs to its owner.

---

## 6. Quick Self-Check Questions

1. Which table links directly to `users` via a foreign key?
2. Why is `sections_data` stored as a JSONB column rather than separate database tables?
3. What column in `business_facts` determines whether a fact is allowed to be sent to Gemini AI?
4. What happens to the `slug` column if two businesses have the same name?
