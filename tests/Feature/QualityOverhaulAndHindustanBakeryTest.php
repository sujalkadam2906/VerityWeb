<?php

namespace Tests\Feature;

use App\Models\BusinessEvidence;
use App\Models\BusinessProject;
use App\Models\User;
use App\Services\DocumentProcessingService;
use App\Services\ImageClassificationService;
use App\Services\WebsiteGenerationService;
use App\Services\WebsiteValidationService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class QualityOverhaulAndHindustanBakeryTest extends TestCase
{
    use RefreshDatabase;

    protected User $user;
    protected ImageClassificationService $classifier;
    protected WebsiteValidationService $validator;
    protected WebsiteGenerationService $generator;
    protected DocumentProcessingService $docService;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('local');

        $this->user = User::factory()->create();
        $this->classifier = app(ImageClassificationService::class);
        $this->validator = app(WebsiteValidationService::class);
        $this->generator = app(WebsiteGenerationService::class);
        $this->docService = app(DocumentProcessingService::class);
    }

    protected function getDatasetPhotosPath(): string
    {
        $primary = base_path('testing_data/1. Hindustan_Bakery_VerityWeb_Dataset/06_Real_Business_Photographs');
        if (file_exists($primary)) {
            return $primary;
        }
        return base_path('Hindustan_Bakery_VerityWeb_Dataset/06_Real_Business_Photographs');
    }

    /**
     * Test 1: Image classification correctly identifies business logo, founder, food categories, and leadership.
     */
    public function test_image_classification_identifies_key_assets_accurately(): void
    {
        $datasetPath = $this->getDatasetPhotosPath();

        // Test Logo Classification
        $logoFile = "{$datasetPath}/hindustan-bakery-1.webp";
        if (file_exists($logoFile)) {
            $class = $this->classifier->classify(
                $logoFile,
                base64_encode(file_get_contents($logoFile)),
                'hindustan-bakery-1.webp',
                'image/webp',
                400,
                120,
                ['description' => 'Homepage header official brand logo']
            );
            $this->assertEquals('logo', $class['category']);
            $this->assertGreaterThanOrEqual(0.85, $class['confidence']);
        }

        // Test Founder Classification
        $founderFile = "{$datasetPath}/ffffffiiiii.webp";
        if (file_exists($founderFile)) {
            $class = $this->classifier->classify(
                $founderFile,
                base64_encode(file_get_contents($founderFile)),
                'ffffffiiiii.webp',
                'image/webp',
                250,
                350,
                ['description' => 'Homepage portrait of founder Late Mr. Mahamad R Shaikh']
            );
            $this->assertEquals('founder', $class['category']);
        }

        // Test Cake / Food Category
        $cakeFile = "{$datasetPath}/njdcfdv-100.webp";
        if (file_exists($cakeFile)) {
            $class = $this->classifier->classify(
                $cakeFile,
                base64_encode(file_get_contents($cakeFile)),
                'njdcfdv-100.webp',
                'image/webp',
                300,
                300,
                ['description' => 'Homepage category showcase CAKES']
            );
            $this->assertEquals('food', $class['category']);
        }

        // Test Breads Category
        $breadFile = "{$datasetPath}/vffdvfvf-100.webp";
        if (file_exists($breadFile)) {
            $class = $this->classifier->classify(
                $breadFile,
                base64_encode(file_get_contents($breadFile)),
                'vffdvfvf-100.webp',
                'image/webp',
                300,
                300,
                ['description' => 'Homepage category showcase BREADS']
            );
            $this->assertEquals('food', $class['category']);
        }
    }

    /**
     * Test 2: Save Draft API persists partial business data across all intake steps without creating duplicate projects.
     */
    public function test_save_draft_creates_and_updates_draft_without_duplicates(): void
    {
        $this->actingAs($this->user);

        // Step 1: Save draft with just business name
        $response1 = $this->postJson(route('projects.save-draft'), [
            'name' => 'Hindustan Bakery Draft',
            'city' => 'Kolhapur',
            'category' => 'Bakery & Confectionery',
        ]);

        $response1->assertOk();
        $response1->assertJson(['success' => true]);
        $data1 = $response1->json();
        $projectId = $data1['project_id'];

        $this->assertNotNull($projectId);
        $this->assertDatabaseHas('business_projects', [
            'id' => $projectId,
            'name' => 'Hindustan Bakery Draft',
            'status' => 'draft',
        ]);

        // Step 2: Update same draft on next step (adding address, phone, links)
        $response2 = $this->postJson(route('projects.save-draft'), [
            'project_id' => $projectId,
            'name' => 'Hindustan Bakery Draft',
            'city' => 'Kolhapur',
            'category' => 'Bakery & Confectionery',
            'address' => 'Tarabai Road, Near Mahalaxmi Temple',
            'phone' => '+91 94220 45678',
            'links' => ['https://thehindustanbakery.com'],
        ]);

        $response2->assertOk();
        $this->assertEquals($projectId, $response2->json('project_id'));

        // Verify count of projects is still exactly 1
        $this->assertEquals(1, BusinessProject::where('user_id', $this->user->id)->count());

        $project = BusinessProject::find($projectId);
        $this->assertEquals('Tarabai Road, Near Mahalaxmi Temple', $project->address);
        $this->assertEquals('+91 94220 45678', $project->phone);
    }

    /**
     * Test 3: Website validation engine repairs invalid hero images, strips unverified claims, and trims headlines.
     */
    public function test_website_validation_engine_auto_repairs_structural_issues(): void
    {
        $project = BusinessProject::create([
            'user_id' => $this->user->id,
            'name' => 'Hindustan Bakery',
            'city' => 'Kolhapur',
            'slug' => 'hindustan-bakery-test',
        ]);

        $bogusData = [
            'brand_identity' => [
                'business_name' => 'Hindustan Bakery',
                'logo_url' => 'https://example.com/logo.png',
            ],
            'hero' => [
                // Excessively long heading (full paragraph)
                'heading' => 'Hindustan Bakery is Kolhapur\'s oldest traditional wood-fired oven bakery producing freshly baked breads and celebrating six decades of authentic culinary craftsmanship across Maharashtra.',
                'subheading' => 'Duplicate Subheading',
                // Logo wrongly assigned as hero image
                'image' => 'https://example.com/logo.png',
            ],
            'gallery' => [
                ['url' => 'https://example.com/photo1.jpg', 'title' => 'Cake 1'],
                ['url' => 'https://example.com/photo1.jpg', 'title' => 'Cake 1 Duplicate'], // duplicate
            ],
            'offerings' => [
                [
                    'title' => 'Official Verified Website Special',
                    'desc' => 'Ground-truth verified by VerityWeb daily breads.',
                ],
            ],
        ];

        $repaired = $this->validator->validateAndRepair($bogusData, $project);

        $this->assertTrue($repaired['is_valid']);
        $this->assertNotEmpty($repaired['repairs_applied']);

        // Check heading was trimmed to <= 120 chars
        $this->assertLessThanOrEqual(120, mb_strlen($repaired['data']['hero']['heading']));

        // Check logo was removed as hero image
        $this->assertNotEquals('https://example.com/logo.png', $repaired['data']['hero']['image']);

        // Check duplicate gallery item was removed
        $this->assertCount(1, $repaired['data']['gallery']);

        // Check unverified claims were stripped
        $this->assertStringNotContainsString('Official Verified Website', $repaired['data']['offerings'][0]['title']);
        $this->assertStringNotContainsString('Ground-truth verified', $repaired['data']['offerings'][0]['desc']);
    }

    /**
     * Test 4: End-to-end generation from Hindustan Bakery dataset.
     */
    public function test_end_to_end_generation_for_hindustan_bakery(): void
    {
        $project = BusinessProject::create([
            'user_id' => $this->user->id,
            'name' => 'Hindustan Bakery',
            'city' => 'Kolhapur',
            'category' => 'Bakery & Confectionery',
            'address' => 'Tarabai Road, Near Mahalaxmi Temple, Kolhapur',
            'phone' => '+91 94220 45678',
            'description' => 'Established in 1959 by Late Mr. Mahamad R Shaikh, Hindustan Bakery is Kolhapur\'s beloved heritage bakery crafting daily fresh breads, maske khari, butter cookies, and custom celebratory cakes across three branches on Tarabai Road, Rankala Lake, and Mahaveer College.',
            'status' => 'ready',
            'kind' => 'dining',
            'slug' => 'hindustan-bakery-kolhapur',
        ]);

        $datasetPath = $this->getDatasetPhotosPath();

        // Attach genuine images
        $sampleImages = [
            'hindustan-bakery-1.webp' => 'logo',
            'ffffffiiiii.webp' => 'founder',
            'njdcfdv-100.webp' => 'food',
            'vffdvfvf-100.webp' => 'food',
            'vfdvfdv-100.webp' => 'food',
            '523B9518-2A6D-4576-8E0C-0820B56A75A5_1_201_a-1-scaled.webp' => 'team',
        ];

        foreach ($sampleImages as $fileName => $cat) {
            $fullPath = "{$datasetPath}/{$fileName}";
            if (file_exists($fullPath)) {
                $raw = file_get_contents($fullPath);
                $relPath = "evidence/{$project->id}/{$fileName}";
                Storage::disk('local')->put($relPath, $raw);

                BusinessEvidence::create([
                    'business_project_id' => $project->id,
                    'file_path' => $relPath,
                    'file_name' => $fileName,
                    'file_type' => 'image',
                    'file_size' => strlen($raw),
                    'mime_type' => 'image/webp',
                    'status' => 'processed',
                    'metadata' => [
                        'category' => $cat,
                        'confidence' => 0.95,
                        'label' => ucwords(str_replace(['_', '-'], ' ', pathinfo($fileName, PATHINFO_FILENAME))),
                        'width' => 400,
                        'height' => 300,
                        'base64_data' => base64_encode($raw),
                    ],
                ]);
            }
        }

        // Run website generation
        $sections = $this->generator->generateWebsite($project);

        // 1. Verify Brand Identity
        $this->assertNotEmpty($sections['brand_identity']);
        $this->assertEquals('Hindustan Bakery', $sections['brand_identity']['business_name']);
        $this->assertNotNull($sections['brand_identity']['logo_url']);
        $this->assertStringContainsString('assets/', $sections['brand_identity']['logo_url']);

        // 2. Verify Hero Section (Hero image must NOT be the logo)
        $this->assertNotEmpty($sections['hero']);
        $this->assertNotEmpty($sections['hero']['heading']);
        $this->assertNotEquals($sections['brand_identity']['logo_url'], $sections['hero']['image']);

        // 3. Verify About Section
        $this->assertNotEmpty($sections['about']);
        $this->assertStringContainsString('Mahamad', $sections['about']['founder_name']);
        $this->assertNotNull($sections['about']['founder_image_url']);
        $this->assertNotEmpty($sections['about']['stats_strip']);

        // 4. Verify Product Showcase
        $this->assertNotEmpty($sections['product_showcase']);
        $this->assertNotEmpty($sections['product_showcase']['categories']);
        $categoryNames = array_column($sections['product_showcase']['categories'], 'category_name');
        $this->assertContains('Breads & Pav', $categoryNames);
        $this->assertContains('Crispy Khari & Toast', $categoryNames);

        // 5. Verify Branches
        $this->assertNotEmpty($sections['branches']);
        $branchNames = array_column($sections['branches'], 'name');
        $this->assertTrue(collect($branchNames)->some(fn($n) => str_contains($n, 'Tarabai')));

        // 6. Verify zero unverified claims
        $serialized = json_encode($sections);
        $this->assertStringNotContainsString('Official Verified Website', $serialized);
        $this->assertStringNotContainsString('Ground-truth verified', $serialized);
    }
}
