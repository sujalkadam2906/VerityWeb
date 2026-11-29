# Chapter 16 — Testing & Quality Assurance

## Learning Objective
Understand how VerityWeb is verified. Learn the difference between Unit, Feature, and Integration tests, how external APIs like Google Gemini are mocked during testing, and why static typing and build checks are essential for high reliability.

---

## 1. The Verification Pyramid

VerityWeb's quality assurance relies on four complementary testing layers:

```
                  / \
                 /   \      Layer 4: Cloud E2E & Browser Verification (Live on Render)
                /-----\
               /       \    Layer 3: Feature & Integration Tests (PHPUnit: 61 tests, 223 assertions)
              /---------\
             /           \  Layer 2: TypeScript Static Analysis (`npx tsc --noEmit`)
            /-------------\
           /               \ Layer 1: Frontend Production Asset Compilation (`npm run build`)
          /─────────────────\
```

---

## 2. The Automated Test Suite (PHPUnit)

VerityWeb features **61 automated tests and 223 assertions** with a **100% pass rate** in under 6 seconds:

```bash
php artisan test
```

### Breakdown of Test Suites in `tests/Feature/`:

| Test File | Focus Area | What It Proves |
| :--- | :--- | :--- |
| `ExampleTest.php` | Root URL & Guest Redirection | Proves guests are redirected to `/login` and authenticated users go to `/dashboard`. |
| `MultiUserSecurityTest.php`| Tenant Isolation & Security | Proves User A cannot view, edit, or delete User B's projects or evidence (asserts 403 / 404). |
| `EvidenceAndFactTest.php` | Intake & Fact Resolution | Proves URL research, PDF extraction, conflict detection, and fact resolution work accurately. |
| `GeminiIntegrationTest.php`| AI Mocking & Exponential Backoff| Proves Gemini JSON parsing, retry logic on 429 errors, and fallback generation function properly. |
| `WebsiteGenerationAndEditorTest.php`| Section Editing & Publishing | Proves section updates persist to JSONB, slugs are created, and publishing toggles public access. |
| `UserFlowTest.php` | End-to-End User Flow | Simulates a full user journey from registration to website publishing. |
| `Auth/*Test.php` | Breeze Authentication | Covers login, registration, password resets, email verification, and session invalidation. |

---

## 3. How External AI is Mocked (`Http::fake()`)

When running automated tests, you **should never make live calls to Google Gemini**:
- Live calls cost money.
- They depend on an active internet connection.
- They are slow (1–3 seconds per test).
- If Google's API is temporarily rate-limited, your test suite would fail even if your code is perfect.

Instead, we use Laravel's `Http::fake()` to simulate Gemini responses in `GeminiIntegrationTest.php`:

```php
public function test_gemini_service_handles_successful_structured_json(): void
{
    Config::set('services.gemini.api_key', 'AIzaSyFakeKeyForTesting1234567890');

    // Simulate Google Gemini returning a valid JSON payload
    Http::fake([
        'generativelanguage.googleapis.com/*' => Http::response([
            'candidates' => [
                [
                    'content' => [
                        'parts' => [
                            [
                                'text' => json_encode([
                                    'headline' => 'Artisan Roasts Crafted in Seattle',
                                    'subheadline' => 'Specialty beans roasted fresh daily.',
                                    'cta' => 'Order Beans',
                                ]),
                            ],
                        ],
                    ],
                ],
            ],
        ], 200),
    ]);

    $service = new GeminiService();
    $result = $service->generateStructuredContent('System instructions', 'User prompt');

    $this->assertIsArray($result);
    $this->assertEquals('Artisan Roasts Crafted in Seattle', $result['headline']);
}
```
This tests our JSON parsing, prompt assembly, and error handling with 100% reliability in milliseconds.

---

## 4. Frontend Type Checking & Compilation

Before deploying to production, we run two automated frontend checks:

1. **TypeScript Type Check:**
   ```bash
   npx tsc --noEmit
   ```
   Scans every `.ts` and `.tsx` file in `resources/js/` to verify that all prop types, state variables, and function arguments are completely type-safe with **0 errors**.

2. **Production Asset Build:**
   ```bash
   npm run build
   ```
   Runs Vite 6 to bundle, tree-shake, and minify all React components into optimized production assets, writing the manifest to `public/build/manifest.json`.

---

## 5. Important Testing Reality: Automated Tests vs. Live E2E

In professional software engineering, you must remember this truth:
> **A passing automated test suite does not guarantee that every live production workflow is perfect.**

Why?
- Automated tests run with simulated database states and mocked HTTP clients.
- In production, real network latencies, reverse proxies (like Render's edge router), browser cache quirks, and real third-party API quotas come into play.
- This is why running automated tests locally and performing live browser checks in production are both necessary.

---

## 6. Key Takeaway

VerityWeb maintains high engineering standards through a **61-test backend suite with HTTP faking**, **strict TypeScript type checking**, and **automated Vite compilation**.

---

## 7. Quick Self-Check Questions

1. How many automated tests and assertions exist in VerityWeb?
2. Why should automated tests use `Http::fake()` instead of calling live Google Gemini endpoints?
3. What does `npx tsc --noEmit` do?
4. Why does a 100% passing test suite not completely eliminate the need for production verification?
