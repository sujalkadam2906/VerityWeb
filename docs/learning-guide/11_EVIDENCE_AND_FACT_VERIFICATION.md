# Chapter 11 — Evidence & Fact Verification Engine

## Learning Objective
Understand how VerityWeb bridges messy source evidence and grounded website generation. Learn how `FactExtractionService` turns raw text into structured facts, calculates confidence scores, detects contradictions across sources, and empowers the owner to resolve conflicts.

---

## 1. Evidence vs. Fact: The Fundamental Distinction

In VerityWeb, **Evidence** and **Fact** are two distinct database models:

```
┌───────────────────────────────────────┐          ┌──────────────────────────────────────┐
│           Business Evidence           │          │            Business Fact             │
│            (The Source)               │          │         (The Discrete Truth)         │
├───────────────────────────────────────┤          ├──────────────────────────────────────┤
│ - A 10-page PDF menu                  │ ───────▶ │ - Fact 1: Phone = "(512) 555-0199"   │
│ - An Instagram website URL            │          │ - Fact 2: Sourdough Loaf = "$9.50"   │
│ - An intake form submission           │          │ - Fact 3: Closed on Mondays          │
└───────────────────────────────────────┘          └──────────────────────────────────────┘
```

- **Evidence** is the raw, unedited source material (a file or web page).
- **Fact** is an atomic, structured claim extracted from that evidence (e.g., a specific phone number, address, product, or hour of operation).

---

## 2. Automated Fact Extraction (`FactExtractionService.php`)

Once evidence is ingested, `FactExtractionService` scans the content:

### Fact Extraction Rules:
1. **Core Identity:** Extracts the business name, category, and city from the project intake form.
2. **Contact Details:** Extracts phone numbers and email addresses found in web pages or PDF footers.
3. **Hours of Operation:** Scans for time ranges (e.g. `8:00 AM - 4:00 PM`, `Mon-Fri: 9am to 6pm`).
4. **Offerings & Services:** Extracts distinct product names, services, and price listings from digital menus.

### Confidence Scoring:
Every extracted fact is assigned a confidence score between `0.0` and `1.0`:
- **1.0 (Highest):** Explicitly typed by the business owner in the initial intake form.
- **0.90 – 0.95 (High):** Clear regex match in a structured context (e.g. standard phone number in the footer of the business's official website).
- **0.60 – 0.75 (Moderate):** Inferred phrase or paragraph that appears to be an about-us story or mission statement.
- **< 0.60 (Low):** Ambiguous text. Flagged as unverified.

---

## 3. Detecting and Handling Conflicts Across Sources

Small businesses frequently have outdated information online. 
For example:
- **Evidence 1 (Old Facebook page):** *"Open Tuesday – Sunday, 8 AM – 8 PM"*
- **Evidence 2 (New PDF Menu):** *"Open Wednesday – Sunday, 8 AM – 4 PM"*

### How VerityWeb Detects the Conflict:
`FactExtractionService` groups facts by their key (`hours`). If two pieces of evidence provide different values for the same key, VerityWeb:
1. Marks both facts with `status = 'conflicting'`.
2. Automatically pairs them together into a Conflict Resolution item.
3. Renders a prominent amber alert card on the Fact Review screen.

### Resolving the Conflict in `ProjectController.php@resolveFact`:
The owner is presented with the competing choices:
- Option A: *Tue–Sun, 8 AM – 8 PM (from Facebook)*
- Option B: *Wed–Sun, 8 AM – 4 PM (from menu.pdf)*
- Option C: *Type custom opening hours*

When the owner selects Option B and clicks "Resolve":
- Option B's status is set to `confirmed` and `is_confirmed = true`.
- Option A is archived as `rejected`.
- The conflict badge disappears, and the system is ready for generation.

---

## 4. The Human-in-the-Loop Gate

Why not send extracted facts directly to the AI without asking the owner?

Because **automated extraction is never 100% perfect**:
- A PDF might contain an old coupon phone number.
- A website might list the web developer's email address in the footer instead of the bakery's email.
- The owner might want to update their prices before building the new site.

By requiring the owner to click **"Confirm Facts"**, VerityWeb enforces a **Human-in-the-Loop** verification gate. Only facts with `is_confirmed = true` are ever passed to the AI copywriting engine.

---

## 5. Key Takeaway

VerityWeb decomposes raw files into atomic facts, attaches confidence scores, detects cross-source discrepancies, and requires human confirmation before any copy is generated.

---

## 6. Quick Self-Check Questions

1. What is the difference between `BusinessEvidence` and `BusinessFact`?
2. How does VerityWeb detect a conflict in business operating hours?
3. What is a "Human-in-the-Loop" gate, and why is it essential for fact verification?
4. What happens to a fact if the business owner clicks "Reject"?
