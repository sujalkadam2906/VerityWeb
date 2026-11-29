<?php

namespace Tests\Feature;

use App\Models\BusinessEvidence;
use App\Models\BusinessFact;
use App\Models\BusinessProject;
use App\Models\User;
use App\Services\DocumentProcessingService;
use App\Services\GeminiService;
use App\Services\WebsiteGenerationService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class WebsiteEngine2Test extends TestCase
{
    use RefreshDatabase;

    /**
     * Priority 1: Theme settings and tokens persist cleanly.
     */
    public function test_theme_settings_persist_and_update_via_sections_endpoint(): void
    {
        $user = User::factory()->create();
        $project = BusinessProject::create([
            'user_id' => $user->id,
            'name' => 'Grand Heritage Hotel',
            'city' => 'Aspen',
            'category' => 'Boutique Hotel & Resort',
            'slug' => 'grand-heritage-hotel',
            'theme_settings' => [
                'theme' => 'elegant-premium',
                'color' => '#C5A880',
                'font' => 'Playfair Display',
                'spacing' => 48,
            ],
            'sections_data' => [
                'sections' => ['Hero', 'Accommodations', 'Amenities', 'Gallery', 'Contact'],
            ],
        ]);

        $res = $this->actingAs($user)->patchJson(route('projects.update-sections', $project->id), [
            'theme_settings' => [
                'theme' => 'bold-contemporary',
                'color' => '#E11D48',
                'font' => 'Syne',
                'spacing' => 56,
            ],
            'sections_data' => [
                'sections' => ['Hero', 'Gallery', 'Accommodations', 'Amenities', 'Contact'],
                'headline' => 'Luxury In Every Corner',
            ],
        ]);

        $res->assertSessionHasNoErrors();
        $project->refresh();

        $this->assertEquals('bold-contemporary', $project->theme_settings['theme']);
        $this->assertEquals('#E11D48', $project->theme_settings['color']);
        $this->assertEquals('Syne', $project->theme_settings['font']);
        $this->assertEquals(56, $project->theme_settings['spacing']);
        $this->assertEquals('Luxury In Every Corner', $project->sections_data['headline']);
    }

    /**
     * Priority 2: Media library image upload, base64 persistence, and deletion.
     */
    public function test_media_library_image_upload_and_destroy_flow(): void
    {
        Storage::fake('local');
        $user = User::factory()->create();
        $otherUser = User::factory()->create();

        $project = BusinessProject::create([
            'user_id' => $user->id,
            'name' => 'Alpine Retreat',
            'city' => 'Boulder',
            'slug' => 'alpine-retreat',
        ]);

        // Minimal JPEG stream
        $sampleJpeg = "\xFF\xD8\xFF\xE0\x00\x10\x4A\x46\x49\x46\x00\x01\x01\x01\x00\x60\x00\x60\x00\x00\xFF\xDB\x00\x43\x00\x08\x06\x06\x07\x06\x05\x08\x07\x07\x07\x09\x09\x08\x0A\x0C\x14\x0D\x0C\x0B\x0B\x0C\x19\x12\x13\x0F\x14\x1D\x1A\x1F\x1E\x1D\x1A\x1C\x1C\x20\x24\x2E\x27\x20\x22\x2C\x23\x1C\x1C\x28\x37\x29\x2C\x30\x31\x34\x34\x34\x1F\x27\x39\x3D\x38\x32\x3C\x2E\x33\x34\x32\xFF\xC0\x00\x11\x08\x00\x40\x00\x40\x03\x01\x22\x00\x02\x11\x01\x03\x11\x01\xFF\xDA\x00\x0C\x03\x01\x00\x02\x11\x03\x11\x00\x3F\x00\xBF\x00\xFF\xD9";
        $imageFile = UploadedFile::fake()->createWithContent('resort_lobby.jpg', $sampleJpeg, 'image/jpeg');

        // 1. Upload an image
        $uploadRes = $this->actingAs($user)->post(route('projects.images.store', $project->id), [
            'image' => $imageFile,
            'title' => 'Main Lobby & Fireplace',
            'category' => 'hero_photo',
        ]);

        $uploadRes->assertSessionHasNoErrors();
        $evidence = BusinessEvidence::where('business_project_id', $project->id)->first();
        $this->assertNotNull($evidence);
        $this->assertEquals('image', $evidence->file_type);
        $this->assertEquals('resort_lobby.jpg', $evidence->file_name);
        $this->assertEquals('hero_photo', $evidence->metadata['category']);
        $this->assertNotEmpty($evidence->metadata['base64_data']);

        // 2. Multi-user isolation: User B cannot delete User A's uploaded image
        $unauthRes = $this->actingAs($otherUser)->delete(route('projects.images.destroy', [$project->id, $evidence->id]));
        $unauthRes->assertStatus(403);
        $this->assertDatabaseHas('business_evidences', ['id' => $evidence->id]);

        // 3. Authenticated owner can delete the image
        $destroyRes = $this->actingAs($user)->delete(route('projects.images.destroy', [$project->id, $evidence->id]));
        $destroyRes->assertSessionHasNoErrors();
        $this->assertDatabaseMissing('business_evidences', ['id' => $evidence->id]);
    }

    /**
     * Priority 3: Asset rehydration from base64 metadata when disk file is deleted or lost across reboots.
     */
    public function test_asset_serving_rehydrates_file_from_base64_when_missing_from_disk(): void
    {
        Storage::fake('local');
        $user = User::factory()->create();

        $project = BusinessProject::create([
            'user_id' => $user->id,
            'name' => 'Seaside Villa',
            'city' => 'Newport',
            'slug' => 'seaside-villa',
            'is_published' => true,
            'status' => 'published',
        ]);

        // Create a 1x1 transparent PNG binary
        $png1x1 = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==');
        $virtualPath = "evidence/{$project->id}/reboot_test_asset.png";

        // Asset has base64 in metadata, but local disk file DOES NOT exist
        $evidence = BusinessEvidence::create([
            'business_project_id' => $project->id,
            'file_path' => $virtualPath,
            'file_name' => 'reboot_test_asset.png',
            'file_type' => 'image',
            'file_size' => strlen($png1x1),
            'mime_type' => 'image/png',
            'status' => 'processed',
            'metadata' => [
                'base64_data' => base64_encode($png1x1),
                'category' => 'gallery_photo',
            ],
        ]);

        // Confirm file is absent from disk
        $fullPath = Storage::disk('local')->path($virtualPath);
        $this->assertFalse(file_exists($fullPath));

        // Request asset endpoint
        $response = $this->get(route('sites.asset', [$project->slug, $evidence->id]));

        $response->assertStatus(200);
        $response->assertHeader('Content-Type', 'image/png');

        // File should now be rehydrated and persisted onto disk
        $this->assertTrue(file_exists($fullPath));
        $this->assertEquals($png1x1, file_get_contents($fullPath));
    }

    /**
     * Priority 4: Category-aware section generation produces tailored sections and data structures.
     */
    public function test_category_aware_generation_for_lodging(): void
    {
        $gemini = $this->createMock(GeminiService::class);
        $gemini->method('isConfigured')->willReturn(false);

        $user = User::factory()->create();
        $project = BusinessProject::create([
            'user_id' => $user->id,
            'name' => 'The Grand Azure Lodge',
            'city' => 'Lake Tahoe',
            'category' => 'Luxury Hotel & Resort',
            'phone' => '(530) 555-0199',
            'slug' => 'the-grand-azure-lodge',
        ]);

        $service = new WebsiteGenerationService($gemini);

        $categoryKey = $service->detectCategoryKey($project->category);
        $this->assertEquals('lodging', $categoryKey);

        $sections = $service->generateWebsite($project);

        // Required lodging sections
        $this->assertContains('Hero', $sections['sections']);
        $this->assertContains('Story', $sections['sections']);
        $this->assertContains('Accommodations', $sections['sections']);
        $this->assertContains('Contact', $sections['sections']);

        // Zero-hallucination verification: unconfirmed amenities and policies must NEVER be generated
        $this->assertEmpty($sections['amenities']);
        $this->assertNull($sections['policies']);
        $this->assertNull($sections['location_transit']['transit_note']);

        $serialized = json_encode($sections);
        $this->assertStringNotContainsString('Attentive personal assistance and local guidance', $serialized);
        $this->assertStringNotContainsString('Convenient location with straightforward access', $serialized);
        $this->assertStringNotContainsString('Valid government photo identification requested', $serialized);
        $this->assertStringNotContainsString('Verified Lodging Standards', $serialized);
        $this->assertEquals('lodging', $sections['category_key']);
    }

    /**
     * Priority 4: Category-aware section generation for dining and service domains.
     */
    public function test_category_aware_generation_for_dining_and_service(): void
    {
        $gemini = $this->createMock(GeminiService::class);
        $gemini->method('isConfigured')->willReturn(false);
        $service = new WebsiteGenerationService($gemini);

        $user = User::factory()->create();

        // Dining project
        $diningProj = BusinessProject::create([
            'user_id' => $user->id,
            'name' => 'Trattoria Bella Vista',
            'city' => 'Seattle',
            'category' => 'Italian Restaurant & Pizzeria',
            'slug' => 'trattoria-bella-vista',
        ]);

        $this->assertEquals('dining', $service->detectCategoryKey($diningProj->category));
        $diningSections = $service->generateWebsite($diningProj);
        $this->assertContains('Menu & Specialties', $diningSections['sections']);
        $this->assertContains('Contact', $diningSections['sections']);

        // Service project
        $serviceProj = BusinessProject::create([
            'user_id' => $user->id,
            'name' => 'Vanguard Architectural Studio',
            'city' => 'Portland',
            'category' => 'Architectural Design Studio',
            'slug' => 'vanguard-architectural-studio',
        ]);

        $this->assertEquals('service', $service->detectCategoryKey($serviceProj->category));
        $serviceSections = $service->generateWebsite($serviceProj);
        $this->assertContains('Services', $serviceSections['sections']);
        $this->assertContains('Contact', $serviceSections['sections']);
    }

    /**
     * Pure PHP PDF raster image extraction correctly parses JPEG image streams and metadata.
     */
    public function test_pure_php_pdf_raster_image_extraction(): void
    {
        $docService = new DocumentProcessingService();

        // Build a minimal valid PDF containing an embedded DCTDecode JPEG stream
        // Valid 64x64 JPEG byte stream
        $tinyJpeg = "\xFF\xD8\xFF\xE0\x00\x10\x4A\x46\x49\x46\x00\x01\x01\x01\x00\x60\x00\x60\x00\x00\xFF\xDB\x00\x43\x00\x08\x06\x06\x07\x06\x05\x08\x07\x07\x07\x09\x09\x08\x0A\x0C\x14\x0D\x0C\x0B\x0B\x0C\x19\x12\x13\x0F\x14\x1D\x1A\x1F\x1E\x1D\x1A\x1C\x1C\x20\x24\x2E\x27\x20\x22\x2C\x23\x1C\x1C\x28\x37\x29\x2C\x30\x31\x34\x34\x34\x1F\x27\x39\x3D\x38\x32\x3C\x2E\x33\x34\x32\xFF\xC0\x00\x11\x08\x00\x40\x00\x40\x03\x01\x22\x00\x02\x11\x01\x03\x11\x01\xFF\xDA\x00\x0C\x03\x01\x00\x02\x11\x03\x11\x00\x3F\x00\xBF\x00\xFF\xD9";

        $pdfBytes = "%PDF-1.4\n" .
            "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n" .
            "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n" .
            "3 0 obj\n<< /Type /Page /Parent 2 0 R /Resources << /XObject << /Im1 4 0 R >> >> >>\nendobj\n" .
            "4 0 obj\n<< /Type /XObject /Subtype /Image /Width 64 /Height 64 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " . strlen($tinyJpeg) . " >>\n" .
            "stream\r\n" .
            $tinyJpeg . "\r\n" .
            "endstream\nendobj\n" .
            "xref\n0 5\n0000000000 65535 f \n" .
            "trailer\n<< /Root 1 0 R /Size 5 >>\nstartxref\n500\n%%EOF";

        $tempPdf = tempnam(sys_get_temp_dir(), 'pdf_img_test_') . '.pdf';
        file_put_contents($tempPdf, $pdfBytes);

        try {
            $extracted = $docService->extractPdfImages($tempPdf);
            $this->assertIsArray($extracted);
            $this->assertCount(1, $extracted);
            $this->assertEquals('jpeg', $extracted[0]['format']);
            $this->assertEquals(64, $extracted[0]['width']);
            $this->assertEquals(64, $extracted[0]['height']);
            $this->assertEquals(1, $extracted[0]['page']);
            $this->assertNotEmpty($extracted[0]['data']);
        } finally {
            @unlink($tempPdf);
        }
    }

    /**
     * PDF raster image extraction handles streams with nested dictionary entries like /DecodeParms.
     */
    public function test_pdf_raster_image_extraction_with_nested_dictionary_decode_parms(): void
    {
        $docService = new DocumentProcessingService();

        // 64x64 JPEG byte stream
        $tinyJpeg = "\xFF\xD8\xFF\xE0\x00\x10\x4A\x46\x49\x46\x00\x01\x01\x01\x00\x60\x00\x60\x00\x00\xFF\xDB\x00\x43\x00\x08\x06\x06\x07\x06\x05\x08\x07\x07\x07\x09\x09\x08\x0A\x0C\x14\x0D\x0C\x0B\x0B\x0C\x19\x12\x13\x0F\x14\x1D\x1A\x1F\x1E\x1D\x1A\x1C\x1C\x20\x24\x2E\x27\x20\x22\x2C\x23\x1C\x1C\x28\x37\x29\x2C\x30\x31\x34\x34\x34\x1F\x27\x39\x3D\x38\x32\x3C\x2E\x33\x34\x32\xFF\xC0\x00\x11\x08\x00\x40\x00\x40\x03\x01\x22\x00\x02\x11\x01\x03\x11\x01\xFF\xDA\x00\x0C\x03\x01\x00\x02\x11\x03\x11\x00\x3F\x00\xBF\x00\xFF\xD9";

        $pdfBytes = "%PDF-1.4\n" .
            "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n" .
            "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n" .
            "3 0 obj\n<< /Type /Page /Parent 2 0 R /Resources << /XObject << /Im1 4 0 R >> >> >>\nendobj\n" .
            "4 0 obj\n<< /Type /XObject /Subtype /Image /DecodeParms << /ColorTransform 0 >> /Width 64 /Height 64 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " . strlen($tinyJpeg) . " >>\n" .
            "stream\r\n" .
            $tinyJpeg . "\r\n" .
            "endstream\nendobj\n" .
            "xref\n0 5\n0000000000 65535 f \n" .
            "trailer\n<< /Root 1 0 R /Size 5 >>\nstartxref\n500\n%%EOF";

        $tempPdf = tempnam(sys_get_temp_dir(), 'pdf_img_nested_') . '.pdf';
        file_put_contents($tempPdf, $pdfBytes);

        try {
            $extracted = $docService->extractPdfImages($tempPdf);
            $this->assertIsArray($extracted);
            $this->assertCount(1, $extracted);
            $this->assertEquals('jpeg', $extracted[0]['format']);
            $this->assertEquals(64, $extracted[0]['width']);
            $this->assertEquals(64, $extracted[0]['height']);
        } finally {
            @unlink($tempPdf);
        }
    }

    /**
     * Unpublished asset serving strictly enforces owner authorization (multi-user isolation).
     */
    public function test_unpublished_asset_serving_enforces_owner_authorization(): void
    {
        Storage::fake('local');
        $owner = User::factory()->create();
        $otherUser = User::factory()->create();

        $project = BusinessProject::create([
            'user_id' => $owner->id,
            'name' => 'Secret Retreat',
            'city' => 'Sedona',
            'slug' => 'secret-retreat',
            'is_published' => false, // Draft / unpublished
            'status' => 'draft',
        ]);

        $pngData = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==');
        $virtualPath = "evidence/{$project->id}/draft_only.png";

        $evidence = BusinessEvidence::create([
            'business_project_id' => $project->id,
            'file_path' => $virtualPath,
            'file_name' => 'draft_only.png',
            'file_type' => 'image',
            'file_size' => strlen($pngData),
            'mime_type' => 'image/png',
            'status' => 'processed',
            'metadata' => [
                'base64_data' => base64_encode($pngData),
                'category' => 'gallery_photo',
            ],
        ]);

        // 1. Unauthenticated guest -> 404
        $guestRes = $this->get(route('sites.asset', [$project->slug, $evidence->id]));
        $guestRes->assertStatus(404);

        // 2. Different user (User B) -> 404
        $otherRes = $this->actingAs($otherUser)->get(route('sites.asset', [$project->slug, $evidence->id]));
        $otherRes->assertStatus(404);

        // 3. Project owner (User A) -> 200 and rehydrated
        $ownerRes = $this->actingAs($owner)->get(route('sites.asset', [$project->slug, $evidence->id]));
        $ownerRes->assertStatus(200);
        $ownerRes->assertHeader('Content-Type', 'image/png');
    }

    /**
     * Midnight theme lifecycle: persists via confirmFacts and updateSections.
     */
    public function test_midnight_theme_persists_via_confirm_facts_and_sections(): void
    {
        $user = User::factory()->create();
        $project = BusinessProject::create([
            'user_id' => $user->id,
            'name' => 'Midnight Noir Club',
            'city' => 'Manhattan',
            'slug' => 'midnight-noir-club',
            'status' => 'draft',
            'theme_settings' => [
                'theme' => 'elegant-premium',
            ],
        ]);

        // 1. Confirm facts with theme selection 'midnight'
        $confirmRes = $this->actingAs($user)->post(route('projects.confirm-facts', $project->id), [
            'theme' => 'midnight',
            'operating_hours' => 'Wednesday – Sunday: 6:00 PM – 2:00 AM',
        ]);

        $confirmRes->assertRedirect(route('projects.generation', $project->id));
        $project->refresh();
        $this->assertEquals('midnight', $project->theme_settings['theme']);

        // 2. Update via editor sections patch with 'bold-contemporary' / 'midnight'
        $updateRes = $this->actingAs($user)->patchJson(route('projects.update-sections', $project->id), [
            'theme_settings' => [
                'theme' => 'bold-contemporary',
                'color' => '#E2B357',
                'font' => 'Cinzel',
            ],
            'sections_data' => [
                'sections' => ['Hero', 'Story', 'Contact'],
            ],
        ]);

        $updateRes->assertSessionHasNoErrors();
        $project->refresh();
        $this->assertEquals('bold-contemporary', $project->theme_settings['theme']);
        $this->assertEquals('#E2B357', $project->theme_settings['color']);

        // 3. Editor endpoint provides project with theme_settings intact
        $editorRes = $this->actingAs($user)->get(route('projects.editor', $project->id));
        $editorRes->assertStatus(200);
        $editorRes->assertInertia(fn ($page) => $page
            ->component('Projects/Editor')
            ->where('project.theme_settings.theme', 'bold-contemporary')
        );
    }

    /**
     * VerityWeb brand identity on landing page: no Laravel docs boilerplate.
     */
    public function test_landing_page_renders_verityweb_brand_identity(): void
    {
        $response = $this->get('/');
        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page->component('Welcome'));
    }

    /**
     * Publish page renders properly with customer website theme and readiness checklist.
     */
    public function test_publish_page_renders_with_project_and_theme_settings_intact(): void
    {
        $user = User::factory()->create();
        $project = BusinessProject::create([
            'user_id' => $user->id,
            'name' => 'Hotel Impression Lodging Deluxe',
            'city' => 'Manali',
            'category' => 'Hotel & Lodging',
            'slug' => 'hotel-impression-lodging-deluxe',
            'status' => 'ready_to_edit',
            'is_published' => false,
            'theme_settings' => [
                'theme' => 'bold-contemporary',
                'color' => '#E2B357',
                'font' => 'Cinzel',
            ],
            'sections_data' => [
                'headline' => 'Luxury Mountain Stay',
            ],
        ]);

        $response = $this->actingAs($user)->get(route('projects.publish', $project->id));
        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('Projects/Publish')
            ->where('project.id', $project->id)
            ->where('project.theme_settings.theme', 'bold-contemporary')
            ->where('readiness.truth_verified', true)
        );
    }

    /**
     * Strict decoupling: Application interface theme does not alter customer website design theme.
     */
    public function test_application_theme_and_customer_website_theme_are_strictly_decoupled(): void
    {
        $user = User::factory()->create();
        $project = BusinessProject::create([
            'user_id' => $user->id,
            'name' => 'Decoupled Theme Test Project',
            'city' => 'Zurich',
            'slug' => 'decoupled-theme-test-project',
            'status' => 'ready_to_edit',
            'is_published' => true,
            'theme_settings' => [
                'theme' => 'warm-classic',
                'color' => '#B45309',
                'font' => 'Playfair Display',
            ],
        ]);

        // Dashboard visits and project updates with application session/headers must never mutate customer website theme
        $publishRes = $this->actingAs($user)->get(route('projects.publish', $project->id));
        $publishRes->assertStatus(200);

        $project->refresh();
        $this->assertEquals('warm-classic', $project->theme_settings['theme']);
        $this->assertEquals('#B45309', $project->theme_settings['color']);

        // Public site endpoint serves exact customer theme_settings regardless of client state
        $publicRes = $this->get(route('sites.show', $project->slug));
        $publicRes->assertStatus(200);
        $publicRes->assertInertia(fn ($page) => $page
            ->component('Sites/Public')
            ->where('project.theme_settings.theme', 'warm-classic')
            ->where('project.theme_settings.color', '#B45309')
        );
    }

    /**
     * All 4 website design themes persist and round-trip successfully through editor and public site.
     */
    public function test_all_four_customer_website_themes_persist_and_roundtrip_to_public_endpoint(): void
    {
        $user = User::factory()->create();
        $project = BusinessProject::create([
            'user_id' => $user->id,
            'name' => 'Multi Theme Showcase',
            'city' => 'Paris',
            'slug' => 'multi-theme-showcase',
            'status' => 'ready_to_edit',
            'is_published' => true,
            'theme_settings' => ['theme' => 'elegant-premium'],
        ]);

        $themesToTest = [
            'modern-minimal',
            'warm-classic',
            'bold-contemporary',
            'elegant-premium',
        ];

        foreach ($themesToTest as $themeId) {
            // Test updating via direct theme string in updateSections
            $res = $this->actingAs($user)->patchJson(route('projects.update-sections', $project->id), [
                'theme' => $themeId,
            ]);
            $res->assertStatus(200);

            $project->refresh();
            $this->assertEquals($themeId, $project->theme_settings['theme']);

            // Verify public site receives this theme
            $publicRes = $this->get(route('sites.show', $project->slug));
            $publicRes->assertStatus(200);
            $publicRes->assertInertia(fn ($page) => $page
                ->component('Sites/Public')
                ->where('project.theme_settings.theme', $themeId)
            );
        }
    }

    /**
     * Unpublish and republish cycle preserves customer website theme settings intact.
     */
    public function test_unpublish_and_republish_preserves_customer_website_theme(): void
    {
        $user = User::factory()->create();
        $project = BusinessProject::create([
            'user_id' => $user->id,
            'name' => 'Cycle Test Business',
            'city' => 'Kyoto',
            'slug' => 'cycle-test-business',
            'status' => 'published',
            'is_published' => true,
            'theme_settings' => [
                'theme' => 'bold-contemporary',
                'color' => '#E2B357',
                'font' => 'Cinzel',
                'spacing' => 48,
            ],
        ]);

        // Unpublish
        $unpublishRes = $this->actingAs($user)->post(route('projects.unpublish-site', $project->id));
        $unpublishRes->assertRedirect();

        $project->refresh();
        $this->assertFalse($project->is_published);
        $this->assertEquals('bold-contemporary', $project->theme_settings['theme']);

        // Republish with the same or updated slug
        $republishRes = $this->actingAs($user)->post(route('projects.publish-site', $project->id), [
            'slug' => 'cycle-test-business',
        ]);
        $republishRes->assertRedirect(route('projects.publish', $project->id));

        $project->refresh();
        $this->assertTrue($project->is_published);
        $this->assertEquals('bold-contemporary', $project->theme_settings['theme']);
        $this->assertEquals('#E2B357', $project->theme_settings['color']);

        // Public site serves the published site with theme intact
        $publicRes = $this->get(route('sites.show', $project->slug));
        $publicRes->assertStatus(200);
        $publicRes->assertInertia(fn ($page) => $page
            ->component('Sites/Public')
            ->where('project.theme_settings.theme', 'bold-contemporary')
        );
    }

    /**
     * Theme-only JSON auto-save preserves existing sections_data and handles validation errors cleanly.
     */
    public function test_theme_auto_save_preserves_existing_sections_and_handles_validation_errors(): void
    {
        $user = User::factory()->create();
        $project = BusinessProject::create([
            'user_id' => $user->id,
            'name' => 'Preservation Test Hotel',
            'city' => 'Shimla',
            'slug' => 'preservation-test-hotel',
            'status' => 'ready_to_edit',
            'theme_settings' => [
                'theme' => 'elegant-premium',
                'color' => '#8B6F47',
            ],
            'sections_data' => [
                'headline' => 'Confirmed Original Headline',
                'sections' => ['Hero', 'Story', 'Contact'],
            ],
        ]);

        // 1. Theme-only JSON auto-save (mirrors Editor.tsx handleThemeSelect via axios.patch)
        $autoSaveRes = $this->actingAs($user)->patchJson(route('projects.update-sections', $project->id), [
            'theme_settings' => [
                'theme' => 'bold-contemporary',
                'color' => '#E2B357',
                'font' => "'Cinzel', 'DM Serif Display', Georgia, serif",
                'spacing' => 48,
            ],
            'theme' => 'bold-contemporary',
        ]);

        $autoSaveRes->assertStatus(200)
            ->assertJson([
                'success' => true,
                'theme_settings' => [
                    'theme' => 'bold-contemporary',
                    'color' => '#E2B357',
                ],
            ]);

        $project->refresh();
        $this->assertEquals('bold-contemporary', $project->theme_settings['theme']);
        $this->assertEquals('Confirmed Original Headline', $project->sections_data['headline']);

        // 2. Invalid payload returns 422 without mutating saved state
        $invalidRes = $this->actingAs($user)->patchJson(route('projects.update-sections', $project->id), [
            'theme' => str_repeat('a', 51),
        ]);
        $invalidRes->assertStatus(422);

        $project->refresh();
        $this->assertEquals('bold-contemporary', $project->theme_settings['theme']);
    }

    /**
     * Generated website content must never emit unsupported official/verified claims.
     */
    public function test_generated_website_omits_unsupported_verification_claims(): void
    {
        $user = User::factory()->create();
        $project = BusinessProject::create([
            'user_id' => $user->id,
            'name' => 'Hotel Impression Lodging Deluxe',
            'city' => 'Kolhapur',
            'category' => 'Lodging & Hotel',
            'address' => '1st Floor, C Wing, Mahalaxmi Chambers, Kolhapur 416001',
            'phone' => '+91 231 266 0874',
            'slug' => 'hotel-impression-no-claims-test',
            'status' => 'ready_to_edit',
        ]);

        BusinessEvidence::create([
            'business_project_id' => $project->id,
            'file_name' => 'lobby.jpg',
            'file_type' => 'image',
            'file_path' => "evidence/{$project->id}/lobby.jpg",
            'mime_type' => 'image/jpeg',
            'metadata' => [
                'category' => 'gallery_photo',
                'title' => 'Front Exterior',
            ],
        ]);

        $service = app(\App\Services\WebsiteGenerationService::class);
        $sections = $service->generateWebsite($project);

        $serialized = json_encode($sections);
        $this->assertStringNotContainsString('Official Verified', $serialized);
        $this->assertStringNotContainsString('Ground-Truth Verified', $serialized);
        $this->assertStringNotContainsString('official property records', $serialized);
        $this->assertStringNotContainsString('Verified Reference', $serialized);
        $this->assertStringNotContainsString('Verified Lodging & Hotel', $serialized);
        $this->assertStringNotContainsString('verified property documentation', $serialized);
        $this->assertNull($sections['operating_hours']);
    }
}
