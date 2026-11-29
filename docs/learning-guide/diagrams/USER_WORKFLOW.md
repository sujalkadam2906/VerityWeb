# Complete User Workflow Diagram

This diagram maps every user action and system response from project creation to live website publishing.

```mermaid
sequenceDiagram
    autonumber
    actor Owner as Business Owner
    participant Browser as React / Inertia SPA
    participant Server as Laravel Controller
    participant Service as Ingestion & Fact Service
    participant DB as PostgreSQL Database
    participant AI as Gemini 1.5 Flash
    actor Visitor as Public Customer

    Owner->>Browser: Fill Intake Form (Name, Category, URL, PDF)
    Browser->>Server: POST /projects (Multipart Form Data)
    Server->>DB: INSERT into business_projects (status: draft)
    Server->>Service: Trigger Source Research & Document Extraction
    Service->>DB: INSERT into business_evidences
    Service->>DB: INSERT into business_facts (with confidence scores)
    Server-->>Browser: Redirect to /projects/{id}/review

    Owner->>Browser: Review Facts (Confirm truth, resolve conflicting hours)
    Browser->>Server: POST /projects/{id}/confirm-facts
    Server->>DB: UPDATE business_facts (is_confirmed: true)
    Server-->>Browser: Redirect to /projects/{id}/generation

    Owner->>Browser: Click "Generate Website"
    Browser->>Server: POST /projects/{id}/generate-site
    Server->>AI: Send Confirmed Facts + Strict Grounding Prompt
    alt Gemini API Healthy
        AI-->>Server: Return Structured JSON Sections
    else Gemini Offline or Rate Limited
        Server->>Server: Execute Deterministic Fallback Engine
    end
    Server->>DB: UPDATE business_projects (sections_data: JSON)
    Server-->>Browser: Redirect to /projects/{id}/editor

    Owner->>Browser: Edit Headline, Toggle Sections, Live Preview
    Browser->>Server: PATCH /projects/{id}/sections (Save Edits)
    Server->>DB: UPDATE business_projects (sections_data)
    
    Owner->>Browser: Click "Publish Website"
    Browser->>Server: POST /projects/{id}/publish
    Server->>DB: UPDATE business_projects (is_published: true)
    Server-->>Browser: Display Live Public URL (/sites/slug)

    Visitor->>Server: GET /sites/slug
    Server->>DB: SELECT * FROM business_projects WHERE is_published = true
    Server-->>Visitor: Render Clean, Fast Public Website (Public.tsx)
```
