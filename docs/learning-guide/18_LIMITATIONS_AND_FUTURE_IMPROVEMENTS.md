# Chapter 18 — Limitations & Future Roadmap

## Learning Objective
Understand the real-world constraints of VerityWeb's current implementation, learn how to speak honestly about them in technical interviews, and explore the architectural roadmap for future enhancements.

---

## 1. Current Architectural Limitations

Being able to explain what your software **cannot** do is just as important as explaining what it can do. It demonstrates engineering maturity, transparency, and deep system understanding.

Here are the 5 verified limitations of VerityWeb:

### 1. Optical Character Recognition (OCR) is Not Implemented
- **Current State:** VerityWeb can only read digital text streams inside PDF files and HTML websites.
- **The Boundary:** If an owner uploads a smartphone photo of a handwritten chalkboard menu or a scanned PDF containing pure rasterized pixels, the document service cannot read the text.
- **The Workaround:** VerityWeb marks the evidence as `requires_manual_entry`. The owner can manually type their offerings on the Fact Review screen.

### 2. Ephemeral File Storage on Render Free Containers
- **Current State:** Uploaded files (`storage/app/public/evidences/`) are saved to the container's local disk.
- **The Boundary:** Render's free container runtime uses an ephemeral filesystem. When Render redeploys the application or restarts the container, local disk storage is reset.
- **The Workaround:** Database records (PostgreSQL on Supabase) persist permanently. However, raw uploaded PDF and image binaries do not survive redeployments unless backed by persistent object storage.

### 3. Anti-Bot and Authentication Gated Websites
- **Current State:** `SourceResearchService` uses standard HTTP GET requests with custom user agents.
- **The Boundary:** If a business website is behind a Cloudflare Turnstile CAPTCHA, an Instagram login wall, or a DDoS-protection challenge, the crawler is blocked.
- **The Workaround:** The crawler records a descriptive error in `business_evidences.metadata`, and the owner enters their business facts manually.

### 4. Production Email Delivery Requires SMTP Credentials
- **Current State:** Password resets and email verification use Laravel's standard mail driver.
- **The Boundary:** In `.env.example`, `MAIL_MAILER=log`. Emails are logged to server output rather than sent across the internet unless production SMTP credentials (e.g. Resend, Mailgun, or Amazon SES) are configured.

### 5. Gemini API Quotas & Rate Limits
- **Current State:** AI copywriting depends on Google AI Studio availability.
- **The Boundary:** Free-tier API keys have limits on requests-per-minute (RPM) and requests-per-day (RPD).
- **The Workaround:** VerityWeb's built-in deterministic fallback engine ensures that website generation never fails, even if the API quota is exhausted.

---

## 2. Future Architectural Improvements

If you were asked in an interview: *"How would you evolve VerityWeb into a commercial SaaS product?"*, here is the concrete engineering roadmap:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                                VerityWeb Future Roadmap                                │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ 1. Cloud Object Storage      │ Integrate AWS S3 or Cloudflare R2 for permanent file    │
│                              │ uploads that survive container redeployments.           │
├──────────────────────────────┼─────────────────────────────────────────────────────────┤
│ 2. Multimodal OCR Pipeline   │ Integrate Google Cloud Vision API or Tesseract OCR to   │
│                              │ automatically read text from smartphone photos of menus.│
├──────────────────────────────┼─────────────────────────────────────────────────────────┤
│ 3. Custom Domain Support     │ Allow business owners to connect their own domains      │
│                              │ (e.g. `www.goldencrustbakery.com`) via CNAME routing.   │
├──────────────────────────────┼─────────────────────────────────────────────────────────┤
│ 4. Asynchronous Queue Workers│ Move URL crawling and PDF processing to background      │
│                              │ jobs using Redis and Laravel Horizon.                   │
├──────────────────────────────┼─────────────────────────────────────────────────────────┤
│ 5. E-Commerce & Booking      │ Add Stripe integration for online ordering and          │
│                              │ appointment scheduling directly on the generated site.  │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Key Takeaway

VerityWeb has clear, honest boundaries: **No OCR for scanned photos**, **ephemeral local files on free hosting**, and **standard HTTP crawling boundaries**. These boundaries do not break the app; rather, graceful fallbacks ensure users can always complete their websites.

---

## 4. Quick Self-Check Questions

1. Why does VerityWeb fail to read text from a smartphone photo of a printed menu?
2. What happens to uploaded files on Render's ephemeral container when the container restarts?
3. How would you solve the ephemeral storage issue in a production enterprise upgrade?
4. What happens when an external business URL is protected by a Cloudflare Turnstile challenge?
