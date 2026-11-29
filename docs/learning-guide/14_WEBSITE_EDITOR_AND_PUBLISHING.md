# Chapter 14 — Website Editor, Section Regeneration & Publishing

## Learning Objective
Understand how the live visual editor works, how users can edit copy, toggle visibility, and reorder sections, how single-section AI regeneration functions, and how websites are published to public URLs.

---

## 1. The Live Visual Editor (`Editor.tsx`)

The website editor provides an intuitive split-screen workspace:

```
┌───────────────────────────────────────────────┬───────────────────────────────────────────────┐
│              Left Control Sidebar             │              Right Live Preview               │
├───────────────────────────────────────────────┼───────────────────────────────────────────────┤
│ [ Tabs: Hero | Story | Services | Contact ]   │                                               │
│                                               │         GOLDEN CRUST BAKERY                   │
│ Headline:                                     │         Austin's Morning Ritual               │
│ [ Austin's Morning Ritual               ]     │                                               │
│                                               │         [ Call (512) 555-0199 ]               │
│ Subheadline:                                  │                                               │
│ [ Handcrafted organic sourdough...      ]     │         ─────────────────────────             │
│                                               │         OUR STORY                             │
│ [ Toggle Visibility: ON ]                     │         Dedicated to quality heirloom...      │
│                                               │                                               │
│ [ Magic Wand: Regenerate Section with AI ]    │                                               │
└───────────────────────────────────────────────┴───────────────────────────────────────────────┘
```

### Key Capabilities:
1. **Real-time Local Preview:** Modifying any input field immediately updates the live preview panel on the right using React state, without waiting for a server roundtrip.
2. **Section Visibility Toggles:** If a bakery does not want to display an "About Story" section, the owner clicks "Hide Section". In `sections_data`, `story.is_visible` is set to `false`, and the preview hides it instantly.
3. **Save Button:** When the user is happy with their edits, they click "Save Changes". Inertia sends an HTTP PATCH request to `/projects/{id}/sections`, writing the updated JSON into the database.

---

## 2. Single-Section AI Regeneration

What if the user loves their entire site, but feels the Hero headline is too boring?
They do not need to re-generate the entire website. They can regenerate **just that specific section**!

### How It Works:
1. The user opens the Hero section panel.
2. They click the **"Regenerate with AI"** button.
3. A modal opens asking: *"What instructions do you have for the AI?"*
   - Example prompt: *"Make the headline punchier and emphasize that our sourdough is 100% organic."*
4. When submitted, `ProjectController@regenerateSection` receives:
   - `section_name`: `"Hero"`
   - `prompt`: `"Make the headline punchier and emphasize organic sourdough"`
5. `GeminiService@regenerateSection` executes with the confirmed facts and the user instruction.
6. Gemini returns updated Hero fields:
   ```json
   {
     "headline": "100% Organic Sourdough · Austin, TX",
     "subheadline": "Slow fermented, wood-fired artisan loaves baked fresh every dawn.",
     "cta_text": "Call (512) 555-0199"
   }
   ```
7. Only the Hero section in `sections_data` is replaced; the Story, Services, and Hours remain completely untouched!

---

## 3. Public Slugs & Publishing Flow

### 1. Unique Slug Generation
When a project is created, Laravel generates a clean URL slug from the business name using `Str::slug($name)`:
- Business name: *"Golden Crust Bakery"* -> Slug: `golden-crust-bakery`.
- If another business with the same name exists, Laravel appends a unique random suffix: `golden-crust-bakery-2`.

### 2. Publishing (`Publish.tsx`)
When the owner clicks **"Publish Website"**:
1. `ProjectController@publishSite` updates the record:
   ```php
   $project->update([
       'is_published' => true,
       'published_at' => now(),
       'status' => 'published',
   ]);
   ```
2. The site is now live at:
   `https://verityweb.onrender.com/sites/golden-crust-bakery`

### 3. Public Website Rendering (`Public.tsx`)
When any customer in the world visits `/sites/golden-crust-bakery`:
- `PublicSiteController@show` executes.
- It finds the project where `slug = 'golden-crust-bakery'` and `is_published = true`.
- It passes the `sections_data` to `resources/js/Pages/Sites/Public.tsx`.
- React renders a fast, responsive, mobile-first website with clean typography, telephone click-to-call buttons, and address navigation links.
- **No authentication is required for public visitors.**

### 4. Instant Unpublishing
If the business owner needs to temporarily close or remodel:
- They click "Unpublish" on their dashboard.
- `is_published` becomes `false`.
- Future visits to `/sites/golden-crust-bakery` immediately return an **HTTP 404 Not Found** until republished.

---

## 4. Key Takeaway

VerityWeb provides granular editing control: **Live split-screen editing**, **per-section AI regeneration**, and **one-click instant publishing/unpublishing** to unique, SEO-friendly public slugs.

---

## 5. Quick Self-Check Questions

1. How does single-section regeneration differ from full website generation?
2. What happens to the other website sections when a user regenerates the Hero section?
3. What database column determines whether a website is visible to public visitors?
4. How does VerityWeb generate a URL slug if two projects have the same business name?
