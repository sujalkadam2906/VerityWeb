# VerityWeb — Video Recording & Demonstration Checklist

**Author / Presenter:** Sujal Kadam  
**Project:** VerityWeb — Truth-First AI Website Engine Grounded in Business Evidence  
**Target Duration:** 8 to 12 Minutes  
**Video Resolution:** 1080p (1920x1080) at 60 FPS  
**Target Platform:** YouTube / Loom / Technical Portfolio Submission

---

## 1. Technical & Software Environment Setup

### 1.1 Recording Software (OBS Studio / ScreenFlow)
- **Resolution:** Base (Canvas) `1920x1080`, Output (Scaled) `1920x1080`.
- **Framerate:** `60 FPS` (ensures fluid live preview transitions and viewport toggling).
- **Video Encoder:** Hardware NVENC (NVIDIA) or Apple Silicon Hardware Encoder; Rate Control: `CBR`; Bitrate: `8000–10000 Kbps`.
- **Audio Configuration:**
  - Dedicated USB condenser or dynamic microphone (avoid laptop built-in mic).
  - Apply Noise Suppression filter (RNNoise / Krisp) and a gentle Compressor filter.
  - Target audio levels: `-12 dB` to `-6 dB` (clear, zero clipping, zero background hiss).
- **Scene Setup (2 Scenes Required):**
  1. `Scene 1: Facecam Full + Lower Third`: For Intro (Part 1) and Conclusion (Part 7).
  2. `Scene 2: Screen Capture (1080p) + Picture-in-Picture Facecam (Bottom Right)`: For live demo, code walkthrough, and architecture slides.

### 1.2 Display & OS Environment
- **Screen Resolution:** Set primary display to clean `1920x1080` (or 200% scaled 4K).
- **Notifications:** Enable **Do Not Disturb** / Focus Assist on Windows/macOS.
- **Desktop Clutter:** Hide all desktop icons; use a neutral, professional wallpaper.
- **System Tray / Taskbar:** Auto-hide taskbar or keep it clean of messaging apps (Slack, Discord, WhatsApp).

---

## 2. Browser Environment & Pre-Arranged Tabs

Use a **clean, dedicated Chrome/Brave profile** without personal bookmarks or browser extensions (disable ad blockers that could interfere with script execution). Set browser zoom to **100% or 110%** for optimal readability on video.

### Open Tabs in Exact Order (Left to Right):
1. **Tab 1 — Production Landing Page:**  
   `https://verityweb.onrender.com` (or local `http://127.0.0.1:8000`)  
   *State:* Logged out, ready to show the Hero banner, brand logo, and value proposition.
2. **Tab 2 — User Dashboard (Pre-Logged In):**  
   `http://127.0.0.1:8000/dashboard`  
   *State:* Logged in as test user (`test@example.com`), showing 1 or 2 existing projects.
3. **Tab 3 — Project Intake Form:**  
   `http://127.0.0.1:8000/projects/create`  
   *State:* Fresh intake form ready for quick input.
4. **Tab 4 — GitHub Repository:**  
   `https://github.com/sujalkadam2906/VerityWeb`  
   *State:* Open to the README with badge indicators, ready for quick display during the conclusion.

---

## 3. Demo Dataset & Test Asset Preparation

> [!NOTE]  
> Always clearly state during the demo that **Hotel Impression Lodging Deluxe** is a realistic **test demonstration dataset** used to showcase the extraction and grounding pipeline.

### 3.1 Demo Dataset Inputs
Keep these values copied in a scratchpad or sticky note on a secondary monitor for rapid pasting:
- **Business Name:** `Hotel Impression Lodging Deluxe`
- **Category:** `Hotel / Lodging`
- **City:** `Aurangabad`
- **Physical Address:** `Station Road, Near Railway Station, Aurangabad`
- **Phone Number:** `+91 98220 12345` *(Notice: The intake phone number deliberately differs from the brochure phone number to demonstrate conflict detection!)*
- **External URL:** `https://hotel-impression.example.com` *(or leave blank if testing offline)*

### 3.2 Test Files on Desktop
- Have a clean, verified test PDF file placed directly on your desktop:  
  `~/Desktop/hotel_impression_brochure.pdf`
- Verify that this PDF contains:
  - Text mentioning amenities (Wi-Fi, 24-hr front desk, AC).
  - Conflicting phone number (`+91 98220 99999`) to trigger the Discrepancy Card on the Review screen.
  - At least 2 embedded raster JPEG photographs (>600px wide) to demonstrate automated image extraction.

---

## 4. IDE (VS Code) & Terminal Setup

### 4.1 VS Code Configuration
- **Editor Font Size:** Set to **16px or 18px** (`"editor.fontSize": 17`).
- **Line Height:** Set to **26px** for effortless visual reading.
- **Theme:** Clean, high-contrast theme (e.g., GitHub Dark Default, One Dark Pro, or Tokyo Night).
- **Sidebar:** Closed by default (`Ctrl+B` / `Cmd+B`) to maximize code view area.
- **Minimap:** Disabled (`"editor.minimap.enabled": false`).

### 4.2 Pre-Opened Files in VS Code Tabs (Left to Right):
1. `app/Services/DocumentProcessingService.php` (Scroll to line 140: `extractPdfImages`)
2. `app/Services/SourceResearchService.php` (Scroll to line 55: `validateUrlSecurity`)
3. `app/Services/WebsiteGenerationService.php` (Scroll to line 95: `buildSynthesisPrompt`)
4. `resources/js/types/theme.ts` (Scroll to line 25: `WEBSITE_THEMES`)
5. `resources/js/Components/PublicSiteView.tsx` (Scroll to line 80: Viewport and responsive layout)

### 4.3 Pre-Arranged Terminal Tab
Have a terminal window open inside VS Code or in a clean PowerShell / iTerm window:
- Working directory: Application root.
- Pre-typed command (ready to press Enter):
  ```bash
  php artisan test tests/Feature/WebsiteEngine2Test.php
  ```
- Terminal font size: **15px**. Clear previous terminal clutter with `clear` or `cls`.

---

## 5. Live Recording Step-by-Step Flowchart

```
[00:00 - 01:30] PART 1: Camera on Face -> Problem Statement -> Show Landing Page
      |
[01:30 - 02:45] PART 2: Show PRD / User Flow Diagram -> Functional & NFR Requirements
      |
[02:45 - 04:15] PART 3: Show Architecture Diagram -> Monolith, Inertia, JSONB, Pure-PHP
      |
[04:15 - 05:25] PART 4A: Browser Demo -> Create Project -> Paste Info -> Upload PDF
      |
[05:25 - 06:05] PART 4B: Fact Review Screen -> Point out Discrepancy Card -> Resolve Conflict
      |
[06:05 - 06:40] PART 4C: Generation Screen -> Click Generate -> Grounded Gemini Synthesis
      |
[06:40 - 07:15] PART 4D: Studio Editor -> Point out Grounded Sections -> Toggle Viewports
      |
[07:15 - 07:55] PART 4E: Switch to Midnight Theme -> Click Publish -> Show Public Website
      |
[07:55 - 09:30] PART 5: Switch to VS Code -> Walk through 4 Core Code Files
      |
[09:30 - 10:45] PART 6: Terminal Test Execution -> Ephemeral Disk Durability -> Limitations
      |
[10:45 - 12:00] PART 7: Camera on Face -> Summary of Learnings -> Show GitHub Repo -> Sign-off
```

---

## 6. Contingency & Failure Recovery Plans

In a live video demonstration, technical glitches can occur. Follow these pre-planned recovery tactics:

| Scenario / Glitch | Immediate Recovery Action |
| :--- | :--- |
| **Gemini API Times Out or Fails** | **Do NOT panic.** Point out that VerityWeb features a built-in deterministic fallback compiler. Show how `generateBaselineWebsite` seamlessly synthesizes the website directly from database facts, proving system resilience. |
| **Local Port Conflict (8000 busy)** | Run `php artisan serve --port=8080` or use the live production URL `https://verityweb.onrender.com`. |
| **PDF Extraction Takes > 5 Seconds** | Explain during the processing animation: *"Right now, the server is reading the raw binary, locating DCTDecode byte streams, and calculating aspect ratios..."* Fill the 3 seconds with technical insight. |
| **Browser Form Validation Error** | Keep phone number and name pre-copied. If a field is missed, calmly fill it and explain the validation rule. |
| **Accidental Flub or Speech Stumble** | Pause for 3 seconds of silence (which creates a clean waveform cut point in your video editing software), then restart that specific sentence. |

---

## 7. Vocal Delivery, Body Language & Presentation Tips

### 7.1 Vocal Delivery
- **Tone:** Confident, enthusiastic, and authoritative. Speak like a lead software architect presenting to their engineering team.
- **Pacing:** Aim for approximately **130 to 140 words per minute**. Slow down deliberately when introducing architectural terms (e.g., *"Modular Monolith"*, *"Inertia protocol"*, *"Pre-request DNS resolution"*).
- **Filler Words:** Consciously eliminate "um", "ah", "like", and "basically". When thinking, pause silently rather than filling the space with vocal pauses.

### 7.2 Physical Framing & Eye Contact
- **Camera Height:** Position your webcam or camera at **eye level** (place books or a stand under your laptop if necessary).
- **Eye Contact:** Look directly into the camera lens during the introduction and conclusion, not at your own preview on the screen.
- **Posture:** Sit up straight or use a standing desk. Good posture naturally projects more vocal energy and confidence.

### 7.3 Cursor & Mouse Etiquette
- **Deliberate Movement:** Move the mouse smoothly to the element you are discussing. Never swirl the mouse cursor in frantic circles.
- **Hover & Hold:** When highlighting a UI element (like the Discrepancy Alert badge or the Mobile Viewport button), hover over it and hold still for 2 seconds.

---

## 8. Final Pre-Recording Sanity Checklist

Before pressing the **Record** button, verify each item:

- [ ] OBS microphone audio meter fluctuates cleanly between `-12 dB` and `-6 dB`.
- [ ] Test recording taken (10 seconds), audio played back through headphones to confirm zero echo or clipping.
- [ ] Do Not Disturb / Focus Assist enabled on operating system.
- [ ] Browser tabs opened in correct order; clean profile with zero bookmarks bar clutter.
- [ ] Test PDF brochure located on desktop and ready to drag-and-drop.
- [ ] VS Code open with 5 designated code tabs, font size set to 17px, minimap disabled.
- [ ] Terminal open with `php artisan test tests/Feature/WebsiteEngine2Test.php` pre-typed.
- [ ] Script (`04_COMPLETE_VIDEO_SCRIPT.md`) open on secondary monitor or tablet for reference.
- [ ] Glass of water within arm's reach.
- [ ] Take a deep breath, smile, and hit **Record**!
