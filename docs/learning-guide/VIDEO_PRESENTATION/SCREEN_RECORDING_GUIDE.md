# Screen Recording Guide: Exact Click Order

Follow this step-by-step navigation map while recording your screen. It guarantees a smooth, professional video without awkward pauses or navigation mistakes.

---

## Pre-Recording Checklist

1. [ ] Log in to `https://verityweb.onrender.com` in Google Chrome (1080p, 100% zoom).
2. [ ] Ensure you have at least one completed sample project (e.g. *"Golden Crust Bakery"*) on your dashboard.
3. [ ] Have a sample PDF file (`menu.pdf`) ready on your desktop for the upload demo.
4. [ ] Close all personal messaging apps (Discord, WhatsApp, Slack, Telegram).
5. [ ] Open `COMPLETE_VIDEO_SCRIPT.md` or `SHORT_VIDEO_SCRIPT.md` on a second monitor or mobile phone.

---

## Step-by-Step Recording Actions

### Step 1: Login & Dashboard (Seconds 0–90)
1. Start recording on the Login page (`/login`) or Dashboard (`/dashboard`).
2. Show your project cards with status badges (`published`, `verified`, `draft`).
3. Hover over the "Create New Website" button.

### Step 2: Intake Form & File Upload (Seconds 90–180)
1. Click **"Create New Website"** (`/projects/create`).
2. Type:
   - Business Name: `Golden Crust Bakery`
   - Location: `Austin, TX`
   - Category: `Artisan Bakery & Café`
   - Website URL: `https://goldencrustbakery.com`
3. Drag and drop `menu.pdf` into the document upload field.
4. Click **"Save & Analyze Sources"**.

### Step 3: Fact Review & Conflict Resolution (Seconds 180–300)
1. The browser transitions to `/projects/{id}/review`.
2. Scroll through the extracted facts:
   - Point out the confidence score badge (e.g. `95% Confidence`).
   - Point out the source pill (e.g. `Source: goldencrustbakery.com`).
3. Scroll to the **Conflict Resolution Card**:
   - Show the competing closing times (8:00 PM vs. 9:00 PM).
   - Click the radio button for `9:00 PM`.
   - Click **"Confirm & Proceed"**.

### Step 4: AI Generation & Live Editor (Seconds 300–450)
1. On the generation screen, click **"Generate Website with Gemini"**.
2. If generation completes in 1–2 seconds: proceed to the editor!
   *(Fallback tip: If Gemini takes longer than 5 seconds, switch to your pre-seeded project in your other tab and continue smoothly).*
3. On `/projects/{id}/editor`:
   - Click the "Hero" tab in the left sidebar.
   - Type a new headline in the input field: *"Austin's Premier Sourdough Bakery"*.
   - Watch the right preview update in real time with zero lag!
   - Toggle visibility of one section (e.g. Story) on and off.
   - Click **"Save Changes"**.

### Step 5: Publishing & Live Site (Seconds 450–540)
1. Click the **"Publish Website"** button at the top right.
2. The celebration modal appears with your live public link: `/sites/golden-crust-bakery`.
3. Click the link to open the public site in a new tab.
4. Scroll through the finished public site, pointing out the clean design, verified phone number, and mobile responsiveness.

### Step 6: Codebase & Test Suite (Final 60 Seconds)
1. Switch to your terminal window or GitHub repository.
2. Show `php artisan test` passing 61 tests with 223 assertions.
3. Thank the viewer and conclude!
