# Chapter 02 — What VerityWeb Does (and What It Never Does)

## Learning Objective
Learn the exact responsibilities, rules, and boundaries of VerityWeb, how it categorizes business facts into four distinct states, and what features it intentionally excludes to preserve data truthfulness.

---

## 1. The Four States of Business Information

To ensure 100% accuracy, VerityWeb sorts every piece of business data into one of **four specific states**:

```
                              ┌──────────────────────────────────┐
                              │     All Business Information     │
                              └────────────────┬─────────────────┘
                                               │
             ┌──────────────────┬──────────────┴─────┬──────────────────┐
             ▼                  ▼                    ▼                  ▼
      [ Verified ]       [ Conflicting ]       [ Unverified ]       [ Missing ]
      (Owner approved)   (Contradiction found) (Low confidence)     (Not provided)
```

### 1. Verified Information
- **Definition:** Facts that have been extracted from trusted sources and explicitly approved by the business owner.
- **Example:** The business name is *"Austin Artisan Roasters"*, located at *"104 E 5th St, Austin, TX"*. The owner clicked "Accept".
- **Action:** Sent directly to the AI generation prompt to be included in the website copy.

### 2. Conflicting Information
- **Definition:** Different sources say contradictory things.
- **Example:** The business's Facebook page says they close at *8:00 PM*, but their PDF menu says they close at *10:00 PM*.
- **Action:** VerityWeb flags this with a visual warning badge. The owner is prompted: *"Which closing time is correct?"* The AI will not build the operating hours section until the owner chooses the canonical truth.

### 3. Unverified Information
- **Definition:** Facts extracted heuristically or with lower confidence that have not yet been approved.
- **Example:** An extracted phrase that might be a slogan, but isn't marked clearly.
- **Action:** Highlighted in amber on the review screen for the owner to accept, edit, or reject.

### 4. Missing Information
- **Definition:** A piece of information that simply does not exist in any provided evidence.
- **Example:** The owner did not provide a customer service email address or parking information.
- **Action:** **VerityWeb deliberately leaves it out.** The website layout automatically adapts to hide the missing element, rather than displaying fake text like `info@yourbusiness.com`.

---

## 2. What VerityWeb Does

1. **Accepts Multiple Evidence Formats:** URLs (public business sites), digital PDF files (menus, price lists), and image assets (logos, shop photos).
2. **Defends Against Cyber Attacks:** Verifies URLs using strict Server-Side Request Forgery (SSRF) filters, rejecting private internal IP addresses and cloud metadata endpoints.
3. **Extracts Clean Text & Metadata:** Parses titles, phone numbers, email addresses, and text blocks from HTML and PDFs.
4. **Surfaces an Interactive Fact Verification Screen:** Provides business owners with confidence scores, source links, and one-click accept/edit/reject controls.
5. **Generates Grounded Copy Using Gemini 1.5 Flash:** Instructs Google Gemini via structured JSON schema to generate engaging headlines, hero sections, and about-us stories strictly using confirmed facts.
6. **Provides a Deterministic Backup Engine:** If Gemini API is offline, rate-limited, or unconfigured, VerityWeb automatically generates a clean, complete website deterministically without failing.
7. **Includes a Live Visual Website Editor:** Allows business owners to tune headlines, change descriptions, toggle section visibility, reorder sections, and regenerate individual blocks.
8. **Publishes to a Fast Public URL:** Generates public websites at `/sites/{slug}` with responsive design and instant unpublish controls.

---

## 3. What VerityWeb Deliberately NEVER Does (Important Limitations)

To speak accurately about VerityWeb in an interview or video presentation, you must be 100% clear about its boundaries:

1. **It Never Invents Fake Facts:** No fake phone numbers, fake reviews, fake opening hours, or fake pricing.
2. **No Optical Character Recognition (OCR):** If an owner uploads a photograph of a printed menu taken with a smartphone, or a scanned PDF containing pure images with no selectable digital text, VerityWeb's document service cannot read the pixels. The owner must enter those details manually.
3. **No Bypassing of Anti-Bot Security:** If an external URL is protected by Cloudflare Turnstile, CAPTCHAs, or a login screen, VerityWeb cannot scrape it. It gracefully records a warning.
4. **Ephemeral Local Files on Free Render Hosting:** On Render's standard web container, files stored on local disk are reset when the container restarts. Permanent storage would require connecting an S3-compatible cloud bucket.

---

## 4. Analogy: The Court Reporter vs. The Creative Novelist

Think of VerityWeb as a **strict court reporter**, not a creative novelist.
- A creative novelist embellishes the story to make it sound exciting: *"The defendant was wearing a sparkly cape and arrived on a dragon!"*
- A court reporter records strictly what was spoken: *"The defendant entered the room."* If someone did not speak, the reporter does not invent dialogue.

VerityWeb is the court reporter. It ensures that every word on the website is legally and factually defensible.

---

## 5. Key Takeaway

VerityWeb guarantees accuracy by separating facts into 4 states (Verified, Conflicting, Unverified, Missing). It generates structured, grounded websites while intentionally omitting missing information rather than fabricating details.

---

## 6. Quick Self-Check Questions

1. Name the four states of business information in VerityWeb.
2. What happens when VerityWeb finds conflicting opening hours across two sources?
3. Can VerityWeb read text from a photo of a restaurant chalkboard? Why or why not?
4. What happens if a business owner provides no phone number?
