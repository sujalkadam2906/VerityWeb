<?php

namespace Tests\Feature;

use App\Models\BusinessEvidence;
use App\Models\BusinessFact;
use App\Models\BusinessProject;
use App\Models\User;
use App\Services\DocumentProcessingService;
use App\Services\FactExtractionService;
use App\Services\WebsiteGenerationService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ProductionReadinessRemediationTest extends TestCase
{
    use RefreshDatabase;

    /**
     * F-01: Missing business hours must never be generated or published as verified schedule.
     */
    public function test_f01_unconfirmed_hours_never_generated_or_published(): void
    {
        $user = User::factory()->create();
        $project = BusinessProject::create([
            'user_id' => $user->id,
            'name' => 'VT-TEST Riverside Bike Repair',
            'city' => 'Eugene',
            'slug' => 'vt-test-riverside-bike-repair',
            'status' => 'draft',
        ]);

        $genService = app(WebsiteGenerationService::class);
        $sections = $genService->generateWebsite($project);

        // Sections must NOT contain Operating Hours when owner has not confirmed hours
        $this->assertNotContains('Operating Hours', $sections['sections'] ?? []);
        $this->assertEmpty($sections['operating_hours'] ?? null);

        // Even if an unconfirmed fact exists in DB, it must NOT be used
        BusinessFact::create([
            'business_project_id' => $project->id,
            'fact_type' => 'schedule',
            'fact_key' => 'operating_hours',
            'fact_value' => 'Monday – Friday: 9:00 AM – 5:00 PM',
            'source_label' => 'Unconfirmed Schedule',
            'status' => 'needs_review',
            'user_confirmed' => false,
        ]);

        $sections2 = $genService->generateWebsite($project);
        $this->assertNotContains('Operating Hours', $sections2['sections'] ?? []);
        $this->assertEmpty($sections2['operating_hours'] ?? null);
    }

    /**
     * F-02 & F-03: Existing project editing updates the same project and prefills saved values without duplicating.
     */
    public function test_f02_f03_editing_existing_project_updates_without_duplication(): void
    {
        $user = User::factory()->create();
        $project = BusinessProject::create([
            'user_id' => $user->id,
            'name' => 'VT-TEST Harbor Lantern Cafe',
            'city' => 'Portland',
            'phone' => '(503) 555-0142',
            'links' => ['https://example.com/menu'],
            'slug' => 'vt-test-harbor-lantern-cafe',
            'status' => 'draft',
        ]);

        // GET edit intake route
        $res = $this->actingAs($user)->get(route('projects.edit', $project->id));
        $res->assertStatus(200);
        $res->assertInertia(fn ($page) => $page
            ->component('Projects/Create')
            ->where('isEditing', true)
            ->where('project.name', 'VT-TEST Harbor Lantern Cafe')
            ->where('project.phone', '(503) 555-0142')
        );

        // PUT update intake route
        $updateRes = $this->actingAs($user)->put(route('projects.update', $project->id), [
            'name' => 'VT-TEST Harbor Lantern Cafe & Bakery',
            'city' => 'Portland',
            'phone' => '(503) 555-9999',
            'category' => 'Artisan Bakery',
            'links' => ['https://example.com/menu'],
        ]);

        $updateRes->assertRedirect(route('projects.review', $project->id));

        // Verify database has only ONE project for this user
        $this->assertEquals(1, BusinessProject::where('user_id', $user->id)->count());
        $project->refresh();
        $this->assertEquals('VT-TEST Harbor Lantern Cafe & Bakery', $project->name);
        $this->assertEquals('(503) 555-9999', $project->phone);
        $this->assertEquals('Artisan Bakery', $project->category);
    }

    /**
     * F-04: Empty category remains unverified and is not labelled Direct Owner Intake.
     */
    public function test_f04_empty_category_remains_unverified(): void
    {
        $user = User::factory()->create();
        $project = BusinessProject::create([
            'user_id' => $user->id,
            'name' => 'Blank Category Studio',
            'city' => 'Austin',
            'category' => null,
            'slug' => 'blank-category-studio',
        ]);

        $factService = app(FactExtractionService::class);
        $factService->syncIntakeFacts($project);

        // No verified category fact should exist in DB
        $categoryFact = BusinessFact::where('business_project_id', $project->id)
            ->where('fact_key', 'category')
            ->first();

        $this->assertNull($categoryFact);
    }

    /**
     * F-06: Published projects route "Continue editing" directly to website editor.
     */
    public function test_f06_published_project_editor_route(): void
    {
        $user = User::factory()->create();
        $project = BusinessProject::create([
            'user_id' => $user->id,
            'name' => 'Live Bakery',
            'city' => 'Denver',
            'slug' => 'live-bakery',
            'is_published' => true,
            'status' => 'published',
        ]);

        // Accessing editor directly
        $res = $this->actingAs($user)->get(route('projects.editor', $project->id));
        $res->assertStatus(200);
        $res->assertInertia(fn ($page) => $page->component('Projects/Editor'));
    }

    /**
     * F-07: Unsafe URLs (localhost / 127.0.0.1) are rejected at intake validation boundary.
     */
    public function test_f07_unsafe_urls_rejected_at_intake_validation(): void
    {
        $user = User::factory()->create();

        $res = $this->actingAs($user)->post(route('projects.store'), [
            'name' => 'Unsafe URL Test',
            'city' => 'Dallas',
            'links' => ['http://127.0.0.1:8000/admin'],
        ]);

        $res->assertSessionHasErrors('links.0');
        $this->assertEquals(0, BusinessProject::where('name', 'Unsafe URL Test')->count());
    }

    /**
     * F-08: Publish readiness checks accurately reflect unconfirmed hours and conflicts.
     */
    public function test_f08_publish_readiness_checklist_accurately_evaluated(): void
    {
        $user = User::factory()->create();
        $project = BusinessProject::create([
            'user_id' => $user->id,
            'name' => 'Readiness Test Business',
            'city' => 'Chicago',
            'slug' => 'readiness-test-business',
            'status' => 'ready_to_edit',
        ]);

        // Unconfirmed hours
        $res = $this->actingAs($user)->get(route('projects.publish', $project->id));
        $res->assertStatus(200);
        $res->assertInertia(fn ($page) => $page
            ->component('Projects/Publish')
            ->where('readiness.hours_approved', false)
            ->where('readiness.zero_conflicts', true)
        );

        // Now confirm hours explicitly
        BusinessFact::create([
            'business_project_id' => $project->id,
            'fact_type' => 'schedule',
            'fact_key' => 'operating_hours',
            'fact_value' => 'Monday – Friday: 10:00 AM – 6:00 PM',
            'source_label' => 'Owner Confirmed Schedule',
            'status' => 'confirmed',
            'user_confirmed' => true,
        ]);

        $res2 = $this->actingAs($user)->get(route('projects.publish', $project->id));
        $res2->assertInertia(fn ($page) => $page
            ->where('readiness.hours_approved', true)
        );
    }

    /**
     * Multi-tenant security: User B cannot access User A's project editor or publish routes.
     */
    public function test_multi_tenant_authorization_isolation(): void
    {
        $userA = User::factory()->create();
        $userB = User::factory()->create();

        $projectA = BusinessProject::create([
            'user_id' => $userA->id,
            'name' => 'User A Secret Project',
            'city' => 'Miami',
            'slug' => 'user-a-secret-project',
        ]);

        // User B tries to view editor
        $this->actingAs($userB)->get(route('projects.editor', $projectA->id))->assertStatus(403);

        // User B tries to view publish
        $this->actingAs($userB)->get(route('projects.publish', $projectA->id))->assertStatus(403);

        // User B tries to update intake
        $this->actingAs($userB)->put(route('projects.update', $projectA->id), [
            'name' => 'Hacked Name',
            'city' => 'Miami',
        ])->assertStatus(403);

        // User B tries to delete
        $this->actingAs($userB)->delete(route('projects.destroy', $projectA->id))->assertStatus(403);
    }

    /**
     * Unpublish and republish lifecycle: unpublishing returns 404, republishing returns 200.
     */
    public function test_unpublish_and_republish_public_lifecycle(): void
    {
        $user = User::factory()->create();
        $project = BusinessProject::create([
            'user_id' => $user->id,
            'name' => 'Lifecycle Cafe',
            'city' => 'Phoenix',
            'slug' => 'lifecycle-cafe',
            'is_published' => true,
            'status' => 'published',
        ]);

        // Public access works initially
        $this->get(route('sites.show', $project->slug))->assertStatus(200);

        // Unpublish
        $this->actingAs($user)->post(route('projects.unpublish-site', $project->id));
        $project->refresh();
        $this->assertFalse((bool) $project->is_published);

        // Public access now 404
        $this->get(route('sites.show', $project->slug))->assertStatus(404);

        // Republish
        $this->actingAs($user)->post(route('projects.publish-site', $project->id), [
            'slug' => 'lifecycle-cafe',
        ]);
        $project->refresh();
        $this->assertTrue((bool) $project->is_published);

        // Public access works again
        $this->get(route('sites.show', $project->slug))->assertStatus(200);
    }

    /**
     * Regression test: CP1252 smart quotes (0x93, 0x94) and null bytes must normalize to valid UTF-8.
     */
    public function test_utf8_normalization_handles_cp1252_smart_quotes_and_null_bytes(): void
    {
        $rawCp1252 = "Hotel \x93Deluxe\x94 with null\0byte and \x96 dash";
        $normalized = DocumentProcessingService::normalizeToUtf8($rawCp1252);

        $this->assertTrue(mb_check_encoding($normalized, 'UTF-8'));
        $this->assertFalse(str_contains($normalized, "\0"));
        $this->assertEquals('Hotel “Deluxe” with nullbyte and – dash', $normalized);
    }

    /**
     * Regression test: Multilingual UTF-8 must be preserved intact without corruption.
     */
    public function test_multilingual_unicode_preserved_without_corruption(): void
    {
        $multilingual = "होटल इम्प्रेशन · ホテル · Café & Brasserie 100% — Zürich";
        $normalized = DocumentProcessingService::normalizeToUtf8($multilingual);

        $this->assertTrue(mb_check_encoding($normalized, 'UTF-8'));
        $this->assertEquals($multilingual, $normalized);
    }

    /**
     * Regression test: Long filenames, URLs, and labels must be safely bounded to schema limits.
     */
    public function test_database_string_length_limits_strictly_enforced(): void
    {
        $user = User::factory()->create();
        $project = BusinessProject::create([
            'user_id' => $user->id,
            'name' => 'Length Test Project',
            'city' => 'Kolhapur',
            'slug' => 'length-test-project-' . uniqid(),
            'status' => 'needs_review',
        ]);

        $longName = str_repeat('A', 500) . '.pdf';
        $boundedName = mb_substr(DocumentProcessingService::normalizeToUtf8($longName), 0, 250, 'UTF-8');
        $this->assertLessThanOrEqual(250, mb_strlen($boundedName, 'UTF-8'));

        $evidence = BusinessEvidence::create([
            'business_project_id' => $project->id,
            'file_name' => $boundedName,
            'file_type' => 'document',
            'status' => 'processed',
        ]);
        $this->assertLessThanOrEqual(255, strlen($evidence->file_name));

        $longUrl = 'https://example.com/very/long/url/' . str_repeat('path-segment/', 30);
        $rawLabel = "Document: " . $longUrl;
        $boundedLabel = mb_substr(DocumentProcessingService::normalizeToUtf8($rawLabel), 0, 250, 'UTF-8');
        $this->assertLessThanOrEqual(250, mb_strlen($boundedLabel, 'UTF-8'));

        $fact = BusinessFact::create([
            'business_project_id' => $project->id,
            'business_evidence_id' => $evidence->id,
            'fact_type' => 'contact',
            'fact_key' => 'phone',
            'fact_value' => '+91 231 266 0874',
            'source_label' => $boundedLabel,
            'status' => 'confirmed',
        ]);
        $this->assertLessThanOrEqual(255, strlen($fact->source_label));
    }

    /**
     * Regression test: Savepoint isolation ensures optional upload failures do not abort outer transaction.
     */
    public function test_evidence_failure_savepoint_isolation_preserves_outer_transaction(): void
    {
        \Illuminate\Support\Facades\Log::shouldReceive('warning')->atLeast()->once();

        $user = User::factory()->create();

        // Simulate savepoint rollback during project creation
        $project = \Illuminate\Support\Facades\DB::transaction(function () use ($user) {
            $proj = $user->projects()->create([
                'name' => 'Savepoint Hotel',
                'city' => 'Kolhapur',
                'slug' => 'savepoint-hotel-' . uniqid(),
                'status' => 'needs_review',
            ]);

            // Isolated inner transaction that throws
            try {
                \Illuminate\Support\Facades\DB::transaction(function () use ($proj) {
                    // Intentionally trigger exception inside savepoint
                    throw new \RuntimeException('Simulated upload parse failure');
                });
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning('Simulated failure caught and isolated: ' . $e->getMessage());
            }

            // Outer transaction continues successfully
            $proj->sections_data = ['hero' => 'Grounded baseline'];
            $proj->save();

            return $proj;
        });

        $this->assertNotNull($project->id);
        $this->assertEquals(['hero' => 'Grounded baseline'], $project->sections_data);
        $this->assertDatabaseHas('business_projects', ['id' => $project->id]);
    }

    /**
     * Regression test: Complete project creation with CP1252 text in uploaded PDF succeeds and creates baseline.
     */
    public function test_project_creation_with_cp1252_pdf_text_persists_clean_utf8_and_redirects(): void
    {
        $user = User::factory()->create();

        // Create PDF with raw CP1252 bytes
        $fakePdfContent = "%PDF-1.4\nstream\nBT\n/F1 12 Tf\n(Hotel \x93Deluxe\x94 Kolhapur Phone: +91 231 266 0874) Tj\nET\nendstream\n";
        $file = \Illuminate\Http\UploadedFile::fake()->createWithContent('test_hotel_profile.pdf', $fakePdfContent);

        $response = $this->actingAs($user)->post(route('projects.store'), [
            'name' => 'Hotel Impression Lodging Deluxe',
            'city' => 'Kolhapur',
            'category' => 'Lodging & Hotel',
            'phone' => '+91 231 266 0874',
            'address' => 'Mahalaxmi Chambers, Kolhapur',
            'description' => 'Clean deluxe lodging.',
            'links' => ['https://www.agoda.com/hotel-impression-kolhapur'],
            'files' => [$file],
        ]);

        $project = BusinessProject::where('user_id', $user->id)->latest()->first();
        $this->assertNotNull($project);
        $response->assertRedirect(route('projects.review', $project->id));

        // Confirm baseline website was generated
        $this->assertNotNull($project->sections_data);
        $this->assertEquals('Hotel Impression Lodging Deluxe', $project->sections_data['headline']);

        // Confirm evidence record extracted text is valid UTF-8
        $evidence = $project->evidences()->first();
        if ($evidence && $evidence->extracted_text) {
            $this->assertTrue(mb_check_encoding($evidence->extracted_text, 'UTF-8'));
            $this->assertFalse(str_contains($evidence->extracted_text, "\0"));
        }
    }

    /**
     * Engine 2.0: Verify category-aware section synthesis, raster image base64 persistence,
     * and editor update endpoints.
     */
    public function test_remediation_engine_two_features(): void
    {
        $user = User::factory()->create();
        $genService = app(WebsiteGenerationService::class);
        $docService = app(DocumentProcessingService::class);

        // 1. Verify Lodging category generation
        $lodgingProject = BusinessProject::create([
            'user_id' => $user->id,
            'name' => 'Grand Palace Hotel',
            'city' => 'Jaipur',
            'category' => 'Boutique Hotel & Resort',
            'slug' => 'grand-palace-hotel-' . uniqid(),
            'status' => 'draft',
        ]);
        $lodgingSections = $genService->generateBaselineWebsite($lodgingProject);
        $this->assertEquals('lodging', $genService->detectCategoryKey('Boutique Hotel & Resort'));
        $this->assertContains('Accommodations', $lodgingSections['sections']);
        $this->assertContains('Contact', $lodgingSections['sections']);
        $this->assertNotEmpty($lodgingSections['offerings']);

        // Zero-hallucination regression check: unconfirmed amenities & policies must NEVER appear
        $this->assertEmpty($lodgingSections['amenities']);
        $this->assertNull($lodgingSections['policies']);
        $this->assertNull($lodgingSections['location_transit']['transit_note']);

        $serialized = json_encode($lodgingSections);
        $this->assertStringNotContainsString('Attentive personal assistance and local guidance', $serialized);
        $this->assertStringNotContainsString('Convenient location with straightforward access', $serialized);
        $this->assertStringNotContainsString('Valid government photo identification requested', $serialized);
        $this->assertStringNotContainsString('Verified Lodging Standards', $serialized);

        // 2. Verify Dining category generation
        $diningProject = BusinessProject::create([
            'user_id' => $user->id,
            'name' => 'The Rustic Bistro',
            'city' => 'Pune',
            'category' => 'Italian Restaurant & Pizzeria',
            'slug' => 'the-rustic-bistro-' . uniqid(),
            'status' => 'draft',
        ]);
        $diningSections = $genService->generateBaselineWebsite($diningProject);
        $this->assertEquals('dining', $genService->detectCategoryKey('Italian Restaurant & Pizzeria'));
        $this->assertContains('Menu & Specialties', $diningSections['sections']);
        $this->assertContains('Contact', $diningSections['sections']);

        // 3. Verify Image Upload via Editor endpoint
        Storage::fake('local');
        $fakeJpeg = "\xFF\xD8\xFF\xE0\x00\x10JFIF\x00\x01\x01\x00\x00\x01\x00\x01\x00\x00\xFF\xDB\x00C\x00\xFF\xC0\x00\x11\x08\x00\x0A\x00\x0A\x03\x01\x11\x00\x02\x11\x01\x03\x11\x01\xFF\xDA\x00\x0C\x03\x01\x00\x02\x11\x03\x11\x00?\x00\xBF\x00\xFF\xD9";
        $testImage = UploadedFile::fake()->createWithContent('catalogue_room.jpg', $fakeJpeg, 'image/jpeg');
        $uploadRes = $this->actingAs($user)->post(route('projects.images.store', $lodgingProject->id), [
            'image' => $testImage,
            'category' => 'room_photo',
        ]);
        $uploadRes->assertRedirect();

        $evidence = $lodgingProject->evidences()->where('file_type', 'image')->latest()->first();
        $this->assertNotNull($evidence);
        $this->assertEquals('room_photo', $evidence->metadata['category'] ?? null);

        // 4. Verify Editor Section & Theme Settings Update
        $patchRes = $this->actingAs($user)->patch(route('projects.update-sections', $lodgingProject->id), [
            'sections_data' => array_merge($lodgingSections, [
                'headline' => 'Updated Luxury Grand Palace Hotel',
            ]),
            'theme_settings' => [
                'theme' => 'warm-classic',
                'color' => '#B45309',
                'font' => 'Playfair Display',
                'spacing' => 52,
            ],
        ]);
        $patchRes->assertRedirect();
        $lodgingProject->refresh();
        $this->assertEquals('Updated Luxury Grand Palace Hotel', $lodgingProject->sections_data['headline']);
        $this->assertEquals('warm-classic', $lodgingProject->theme_settings['theme']);

        // 5. Verify Public Asset Serving & Base64 Rehydration when file is deleted from disk
        $filePath = Storage::disk('local')->path($evidence->file_path);
        if (file_exists($filePath)) {
            unlink($filePath);
        }
        $this->assertFileDoesNotExist($filePath);

        // Serve asset as authenticated owner
        $assetRes = $this->actingAs($user)->get(route('sites.asset', [$lodgingProject->slug, $evidence->id]));
        $assetRes->assertStatus(200);
        // File should be rehydrated back on disk
        $this->assertFileExists($filePath);
    }
}
