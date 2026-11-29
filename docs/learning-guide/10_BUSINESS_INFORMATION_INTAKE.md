# Chapter 10 — Business Information Intake Pipeline

## Learning Objective
Understand how VerityWeb ingests external websites, digital PDFs, and business images. Learn how text is extracted, how file uploads are validated, and the technical boundaries of document processing (including why OCR is not supported).

---

## 1. Multi-Source Ingestion Architecture

A business owner rarely has their business information neatly arranged in a database. Instead, their details are scattered across different media:
- A printed menu saved as a PDF.
- A basic Facebook page or old website URL.
- A shop sign photo or logo image.

VerityWeb's intake pipeline converts these messy sources into clean, structured digital evidence:

```
[ Business Owner Input ]
        │
        ├──▶ 1. External URL  ──▶ SourceResearchService     ──▶ Clean HTML, Title, Text, Phone
        ├──▶ 2. Digital PDF   ──▶ DocumentProcessingService ──▶ Raw Text Blocks & Pages
        └──▶ 3. Image Upload  ──▶ File Storage & Validation ──▶ Asset Path & Dimensions
```

---

## 2. URL Research & Web Extraction (`SourceResearchService.php`)

When an owner inputs `https://goldencrustbakery.com`, `SourceResearchService` executes the following sequence:

1. **URL Normalization:** Ensures the URL starts with `https://` or `http://`.
2. **SSRF Safety Check:** Resolves the domain's IP and rejects private/metadata IPs.
3. **HTTP Fetch:** Sends an HTTP GET request with a custom user-agent:
   `Mozilla/5.0 ... VerityWeb-Verifier/1.0`
4. **HTML Content Parsing:**
   - **Title:** Extracted from `<title>...</title>`.
   - **Meta Description:** Extracted from `<meta name="description" content="...">`.
   - **Phone Numbers:** Scanned using regex: `/(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/`
   - **Email Addresses:** Scanned using email regex: `/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/`
   - **Clean Text:** Strips out `<script>`, `<style>`, `<nav>`, and `<footer>` tags, leaving only readable body text (truncated to 8,000 characters).

### What Happens if a URL Fails or is Bot-Gated?
If a website is down (HTTP 500), does not exist (DNS failure), or is protected by Cloudflare Turnstile anti-bot checks:
- The service catches the exception gracefully.
- It records a row in `business_evidences` with `status = 'failed'` and an explanation in `metadata`:
  `{"error": "Could not connect to host. Website may be offline or blocking automated requests."}`
- **The application does not crash.** The user is simply notified, and generation continues with the other provided sources.

---

## 3. PDF Extraction (`DocumentProcessingService.php`)

Small businesses frequently have digital menus, price lists, or service brochures in PDF format.
When an owner uploads a PDF:
1. **Validation:** Laravel verifies the MIME type is `application/pdf` and file size does not exceed 10MB.
2. **Storage:** The file is stored securely in `storage/app/public/evidences/` with an unguessable unique hash filename (e.g. `evidences/a8f9c1b2.pdf`).
3. **Text Parsing:** The service parses the internal stream objects of the PDF to extract digital text strings, headings, and bullet points.

---

## 4. The Critical Limitation: No Optical Character Recognition (OCR)

To maintain absolute technical truthfulness, you must understand this boundary:

### Digital PDF vs. Scanned PDF
- **Digital PDF (Supported):** Created using Word, Canva, or Google Docs. The letters exist as digital character codes inside the file. VerityWeb can read this effortlessly.
- **Scanned PDF or Photograph (Not Supported):** Created by placing a piece of paper on a scanner, or taking a photo of a menu with an iPhone. The file contains only a **grid of colored pixels (an image)**, not character text.

VerityWeb **does not have an OCR engine** (such as Tesseract or AWS Textract) installed.
If a user uploads a photo of a chalkboard menu, VerityWeb cannot read the text. It marks the evidence status as `requires_manual_entry`. The user must confirm their menu items manually on the fact verification screen.

---

## 5. Key Takeaway

VerityWeb's intake pipeline safely extracts text, contact details, and metadata from live URLs and digital PDFs while providing clean error handling for offline sites and clear boundaries for scanned documents.

---

## 6. Quick Self-Check Questions

1. How does `SourceResearchService` strip unwanted navigation bars from web pages?
2. What happens if a user submits a URL that cannot be reached?
3. What is the difference between a digital PDF and a scanned PDF?
4. Can VerityWeb extract text from a smartphone photo of a handwritten receipt? Why or why not?
