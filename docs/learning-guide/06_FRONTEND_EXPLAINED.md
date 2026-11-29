# Chapter 06 — The Frontend Explained (React, TypeScript & Inertia)

## Learning Objective
Understand how VerityWeb's frontend is structured. Learn how React 18 components, TypeScript types, Inertia.js v2 page props, and Tailwind CSS work together to create an interactive, responsive Single Page Application.

---

## 1. Frontend Directory Structure

All frontend source code lives in `resources/js/`:

```
resources/js/
├── app.tsx                 <- Application entry point (initializes Inertia & React)
├── bootstrap.ts           <- Sets up Axios HTTP library defaults
├── Components/            <- Reusable UI elements (Buttons, Badges, Modals, Inputs)
│   ├── ApplicationLogo.tsx
│   ├── Badge.tsx
│   ├── DangerButton.tsx
│   ├── Modal.tsx
│   ├── PrimaryButton.tsx
│   ├── TextInput.tsx
│   └── Thumbnail.tsx
├── Layouts/               <- Wrapper layouts providing navigation bars and page framing
│   ├── AppLayout.tsx      <- Main layout for authenticated application pages
│   ├── AuthenticatedLayout.tsx
│   └── GuestLayout.tsx    <- Centered card layout for Login and Register pages
├── Pages/                 <- Full page views rendered by Inertia
│   ├── Auth/              <- Login, Register, Forgot Password, Reset Password
│   ├── Dashboard.tsx      <- User project listing and management
│   ├── Projects/
│   │   ├── Create.tsx     <- Multi-source business intake form
│   │   ├── Review.tsx     <- Fact verification and conflict resolution screen
│   │   ├── Generation.tsx <- AI synthesis progress screen
│   │   ├── Editor.tsx     <- Split-screen live website editor
│   │   └── Publish.tsx    <- Publishing confirmation and live link modal
│   ├── Sites/
│   │   └── Public.tsx     <- Public-facing generated website view (/sites/{slug})
│   └── Welcome.tsx        <- Landing page
└── types/                 <- TypeScript interface declarations
    ├── global.d.ts
    ├── index.d.ts         <- Data definitions (User, Project, Evidence, Fact)
    └── vite-env.d.ts
```

---

## 2. The Core Frontend Pages

### 1. `Dashboard.tsx`
- **Purpose:** Shows all projects owned by the logged-in user.
- **Props received from Laravel:** `projects: BusinessProject[]`.
- **Key Features:** Shows status badges (`draft`, `verified`, `published`), direct links to edit or review, and an "Unpublish" toggle.

### 2. `Create.tsx` (Intake Form)
- **Purpose:** Collects initial business data and evidence.
- **Form State:** Uses Inertia's `useForm` hook:
  ```tsx
  const { data, setData, post, processing, errors } = useForm({
      name: '',
      city: '',
      category: '',
      website_url: '',
      pdf_file: null as File | null,
      image_file: null as File | null,
  });
  ```
- **Why `useForm` is powerful:** It automatically handles CSRF tokens, serialization, file uploads (`multipart/form-data`), progress bars, and backend validation errors.

### 3. `Review.tsx` (Fact Verification Screen)
- **Purpose:** Displays all facts extracted from documents and websites.
- **UI Elements:**
  - Confidence indicators (Green badge for high confidence, Amber for unverified).
  - Source attribution pills (showing which file or URL produced each fact).
  - Conflict resolution cards (showing contradictory values with radio buttons to choose the winner).

### 4. `Editor.tsx` (Split-Screen Live Editor)
- **Purpose:** The most complex frontend component. Gives owners instant visual control over their site.
- **Layout:**
  - **Left Sidebar:** Tabbed panels for each section (`Hero`, `Story`, `Services`, `Operating Hours`, `Contact`).
  - **Right Viewport:** An interactive live preview of the website. As the user edits text in the sidebar, React updates the preview immediately via local state without sending network requests until "Save" is clicked.
  - **AI Regeneration Button:** Each section has a magic-wand button where the user can enter a prompt (e.g. *"Make our opening headline more welcoming"*) to invoke per-section AI regeneration.

### 5. `Public.tsx` (Public Website)
- **Purpose:** What real customers see when visiting `/sites/my-bakery`.
- **Features:** Clean, fast, mobile-friendly HTML. Does not load the heavy dashboard UI or editing controls.

---

## 3. Real Code Snippet: State & Form Handling in `Editor.tsx`

Here is a simplified look at how `Editor.tsx` manages live section updates:

```tsx
// 1. Initialize local React state with section data passed from Laravel
const [sections, setSections] = useState<Record<string, any>>(project.sections_data || {});
const [isSaving, setIsSaving] = useState(false);

// 2. Handle immediate keystroke updates in the preview
const handleFieldChange = (sectionName: string, field: string, value: string) => {
    setSections(prev => ({
        ...prev,
        [sectionName]: {
            ...prev[sectionName],
            [field]: value
        }
    }));
};

// 3. Persist changes to the database via Inertia
const saveAllSections = () => {
    setIsSaving(true);
    router.patch(route('projects.update-sections', project.id), {
        sections_data: sections
    }, {
        onFinish: () => setIsSaving(false)
    });
};
```

### Line-by-Line Explanation:
- **Line 2:** `useState(...)` holds the live website data in browser memory. When the user types, only local React memory changes—making typing instant with zero latency.
- **Lines 5–13:** `handleFieldChange` creates an immutable copy of the state using the JavaScript spread operator (`...prev`), updating only the edited field.
- **Lines 16–23:** `saveAllSections` calls `router.patch(...)`. Inertia sends an asynchronous HTTP PATCH request to Laravel. The database is updated, and the user receives a confirmation banner without a page refresh.

---

## 4. How Styling Works: Tailwind CSS

VerityWeb uses Tailwind CSS utility classes instead of separate `.css` files.
For example, a badge indicating a verified fact looks like this:
```tsx
<span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 border border-emerald-300">
    Verified Truth
</span>
```
- `inline-flex items-center`: Aligns text and icons nicely.
- `px-2.5 py-0.5`: Adds small padding horizontally and vertically.
- `rounded-full`: Gives the pill-shaped rounded border.
- `bg-emerald-100 text-emerald-800`: Uses Tailwind's calm green palette for high readability.

---

## 5. Key Takeaway

VerityWeb's frontend delivers a desktop-like experience using React 18 components, protected by TypeScript types, styled with Tailwind CSS, and seamlessly fed by Laravel through Inertia.js v2.

---

## 6. Quick Self-Check Questions

1. Why does `Editor.tsx` use local `useState` before calling `router.patch`?
2. What advantages does Inertia's `useForm` hook provide for file uploads?
3. Where are the TypeScript types for `BusinessProject` and `BusinessFact` defined?
4. How does `Public.tsx` differ from the authenticated dashboard pages?
