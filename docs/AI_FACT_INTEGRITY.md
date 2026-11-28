# AI Fact Integrity & Provenance Architecture

VerityWeb enforces a core product invariant: **Never invent business facts.**

---

## 1. Provenance Lifecycle

Every fact in VerityWeb transitions through an explicit state machine:
- `source_extracted`: Automatically extracted from uploaded evidence (PDF, image, web crawl). Requires human review.
- `needs_review`: Flagged due to missing attributes, low confidence, or ambiguity.
- `confirmed` / `owner_confirmed`: Directly provided or confirmed by the project owner.
- `conflicting`: Multiple sources contradict each other (e.g., competing phone numbers or matching names). Requires resolution.
- `rejected`: Explicitly declined by the business owner.

---

## 2. Invariants Enforced in Code

1. **Operating Hours (F-01):**
   - The generation engine (`WebsiteGenerationService`) queries `BusinessFact` for `operating_hours` with `status = 'confirmed'` and `user_confirmed = true`.
   - If unconfirmed or absent, `Operating Hours` is completely excluded from eligible sections and the live site displays a neutral `"Contact the business for operating hours"` only if the section was manually added.
   - Zero hardcoded fallback schedules are used.

2. **Category Handling (F-04):**
   - An empty category remains empty. It is never defaulted to `"Local business"` with a false `"Direct Owner Intake"` citation.

3. **Grounded Copywriting (F-05):**
   - Gemini 1.5 Flash is strictly constrained by negative prompt instructions prohibiting ungrounded marketing assertions (`"Personalized Consultations"`, `"Community Care & Reliability"`).
   - The deterministic fallback generates neutral, fact-grounded copy based on verified city and category data.
