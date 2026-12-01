<?php

namespace Tests\Feature;

use App\Models\BusinessEvidence;
use App\Models\BusinessProject;
use App\Models\User;
use App\Services\GeminiService;
use App\Services\ImageClassificationService;
use App\Services\WebsiteGenerationService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ImageAssignmentReliabilityTest extends TestCase
{
    use RefreshDatabase;

    protected User $user;
    protected ImageClassificationService $classifier;
    protected WebsiteGenerationService $generator;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('local');

        $this->user = User::factory()->create();
        $this->classifier = app(ImageClassificationService::class);
        $this->generator = app(WebsiteGenerationService::class);
    }

    /**
     * Helper to create an image evidence record with metadata.
     */
    protected function createImageEvidence(
        BusinessProject $project,
        string $fileName,
        string $category,
        ?string $subCategory = null,
        array $tags = [],
        string $label = '',
        int $width = 600,
        int $height = 400
    ): BusinessEvidence {
        $path = "evidence/{$project->id}/{$fileName}";
        Storage::disk('local')->put($path, 'fake_image_content');

        return BusinessEvidence::create([
            'business_project_id' => $project->id,
            'file_path' => $path,
            'file_name' => $fileName,
            'file_type' => 'image',
            'file_size' => 12345,
            'mime_type' => 'image/jpeg',
            'status' => 'processed',
            'metadata' => [
                'category' => $category,
                'sub_category' => $subCategory,
                'tags' => $tags,
                'label' => $label ?: ucwords(str_replace(['_', '-'], ' ', pathinfo($fileName, PATHINFO_FILENAME))),
                'width' => $width,
                'height' => $height,
                'confidence' => 0.90,
                'quality_score' => 0.85,
            ],
        ]);
    }

    /**
     * Test 1: Cake image must NOT be assigned to bread category, and bread must NOT be assigned to cake.
     */
    public function test_cake_and_bread_are_not_cross_assigned(): void
    {
        $project = BusinessProject::create([
            'user_id' => $this->user->id,
            'name' => 'Hindustan Bakery',
            'city' => 'Kolhapur',
            'category' => 'Bakery & Confectionery',
            'slug' => 'hindustan-bakery-test-1',
            'description' => 'Traditional bakery in Kolhapur offering fresh bread, pav, and cakes.',
        ]);

        // Create 1 cake and 1 bread image
        $cakeEv = $this->createImageEvidence(
            $project,
            'chocolate_truffle_cake.jpg',
            'food',
            'cake_pastry',
            ['cake', 'pastry', 'chocolate', 'celebration'],
            'Dutch Chocolate Truffle Cake'
        );

        $breadEv = $this->createImageEvidence(
            $project,
            'fresh_milk_bread_loaf.jpg',
            'food',
            'bread',
            ['bread', 'pav', 'loaf', 'sliced', 'baked'],
            'Fresh Milk Bread'
        );

        $siteData = $this->generator->generateWebsite($project);

        $categories = $siteData['product_showcase']['categories'] ?? [];
        $this->assertNotEmpty($categories);

        $breadCard = null;
        $cakeCard = null;

        foreach ($categories as $cat) {
            if ($cat['category_name'] === 'Breads & Pav') {
                $breadCard = $cat;
            }
            if ($cat['category_name'] === 'Celebration & Custom Cakes') {
                $cakeCard = $cat;
            }
        }

        $this->assertNotNull($breadCard);
        $this->assertNotNull($cakeCard);

        $cakeUrl = route('sites.asset', [$project->slug, $cakeEv->id]);
        $breadUrl = route('sites.asset', [$project->slug, $breadEv->id]);

        // Bread card MUST have the bread URL, NOT the cake URL
        $this->assertEquals($breadUrl, $breadCard['image_url']);
        $this->assertNotEquals($cakeUrl, $breadCard['image_url']);

        // Cake card MUST have the cake URL, NOT the bread URL
        $this->assertEquals($cakeUrl, $cakeCard['image_url']);
        $this->assertNotEquals($breadUrl, $cakeCard['image_url']);
    }

    /**
     * Test 2: When no bread image is uploaded, bread category receives null rather than falling back to cake.
     */
    public function test_missing_bread_image_does_not_fall_back_to_cake(): void
    {
        $project = BusinessProject::create([
            'user_id' => $this->user->id,
            'name' => 'Hindustan Bakery',
            'city' => 'Kolhapur',
            'category' => 'Bakery & Confectionery',
            'slug' => 'hindustan-bakery-test-2',
            'description' => 'Bakery offering custom birthday cakes.',
        ]);

        // ONLY cake images uploaded
        $cakeEv = $this->createImageEvidence(
            $project,
            'pineapple_cake.jpg',
            'food',
            'cake_pastry',
            ['cake', 'pastry', 'pineapple'],
            'Fresh Pineapple Cake'
        );

        $siteData = $this->generator->generateWebsite($project);

        $categories = $siteData['product_showcase']['categories'] ?? [];
        $breadCard = collect($categories)->firstWhere('category_name', 'Breads & Pav');

        $this->assertNotNull($breadCard);
        // Bread card image MUST be null (neutral unassigned), NEVER the cake URL
        $cakeUrl = route('sites.asset', [$project->slug, $cakeEv->id]);
        $this->assertNull($breadCard['image_url']);
        $this->assertNotEquals($cakeUrl, $breadCard['image_url']);
    }

    /**
     * Test 3: Duplicate images do NOT appear across hero, product cards, and offerings.
     */
    public function test_no_duplicate_images_across_distinct_sections(): void
    {
        $project = BusinessProject::create([
            'user_id' => $this->user->id,
            'name' => 'Hindustan Bakery',
            'city' => 'Kolhapur',
            'category' => 'Bakery & Confectionery',
            'slug' => 'hindustan-bakery-test-3',
            'description' => 'Artisanal bakery producing fresh breads, butter khari, cookies, and celebration cakes.',
        ]);

        $exterior = $this->createImageEvidence($project, 'bakery_storefront.jpg', 'exterior', 'facade_exterior', ['storefront'], 'Main Storefront', 1200, 800);
        $bread = $this->createImageEvidence($project, 'milk_bread.jpg', 'food', 'bread', ['bread', 'loaf'], 'Milk Bread', 600, 400);
        $khari = $this->createImageEvidence($project, 'maske_khari.jpg', 'food', 'khari_toast', ['khari', 'puff'], 'Maske Khari', 600, 400);
        $cookie = $this->createImageEvidence($project, 'nankhatai_cookie.jpg', 'food', 'cookie_biscuit', ['cookie', 'nankhatai'], 'Nankhatai Cookies', 600, 400);
        $cake = $this->createImageEvidence($project, 'celebration_cake.jpg', 'food', 'cake_pastry', ['cake', 'celebration'], 'Celebration Cake', 600, 400);

        $siteData = $this->generator->generateWebsite($project);

        $heroUrl = $siteData['hero']['image'] ?? null;
        $productUrls = array_filter(array_column($siteData['product_showcase']['categories'] ?? [], 'image_url'));

        // Hero should be exterior, not duplicated in products
        $this->assertNotNull($heroUrl);
        $this->assertNotContains($heroUrl, $productUrls);

        // All assigned product card images must be unique
        $this->assertCount(count($productUrls), array_unique($productUrls));
    }

    /**
     * Test 4: Gallery entries have distinct authentic titles and are not all called "Specialty Cake Showcase".
     */
    public function test_gallery_titles_are_authentic_and_deduplicated(): void
    {
        $project = BusinessProject::create([
            'user_id' => $this->user->id,
            'name' => 'Hindustan Bakery',
            'city' => 'Kolhapur',
            'category' => 'Bakery & Confectionery',
            'slug' => 'hindustan-bakery-test-4',
            'description' => 'Oldest bakery in Kolhapur.',
        ]);

        $this->createImageEvidence($project, 'ezy-watermark-bread-100.jpg', 'food', 'bread', ['bread'], 'Fresh White Bread');
        $this->createImageEvidence($project, 'ezy-watermark-khari-100.jpg', 'food', 'khari_toast', ['khari'], 'Butter Maske Khari');
        $this->createImageEvidence($project, 'ezy-watermark-store-100.jpg', 'branch', null, ['storefront'], 'Tarabai Road Branch');
        $this->createImageEvidence($project, 'ezy-watermark-counter-100.jpg', 'gallery', null, ['counter'], 'Bakery Counter Display');

        $siteData = $this->generator->generateWebsite($project);
        $gallery = $siteData['gallery'] ?? [];

        $this->assertNotEmpty($gallery);

        $titles = array_column($gallery, 'title');
        // None should be "Specialty Cake Showcase" since none are cakes
        foreach ($titles as $t) {
            $this->assertStringNotContainsString('Specialty Cake Showcase', $t);
        }

        // URLs in gallery must be unique
        $urls = array_column($gallery, 'url');
        $this->assertCount(count($urls), array_unique($urls));
    }

    /**
     * Test 5: Lodging project correctly assigns room photos to accommodations offerings.
     */
    public function test_lodging_assigns_room_photos_to_room_offerings(): void
    {
        $project = BusinessProject::create([
            'user_id' => $this->user->id,
            'name' => 'Hotel Impression',
            'city' => 'Kolhapur',
            'category' => 'Hotel & Lodging',
            'slug' => 'hotel-impression-test-5',
            'description' => 'Luxury hotel with deluxe rooms and presidential suites.',
        ]);

        $deluxeRoom = $this->createImageEvidence($project, 'deluxe_double_bed.jpg', 'room', 'room_double', ['deluxe', 'double', 'bed'], 'Deluxe Double Bedroom');
        $suiteRoom = $this->createImageEvidence($project, 'presidential_suite.jpg', 'room', 'room_suite', ['suite', 'presidential'], 'Presidential Suite');

        $siteData = $this->generator->generateWebsite($project);
        $offerings = $siteData['offerings'] ?? [];

        $deluxeOffering = collect($offerings)->firstWhere('title', 'Deluxe Double Bedroom');
        $suiteOffering = collect($offerings)->firstWhere('title', 'Luxury Presidential Suite');

        $this->assertNotNull($deluxeOffering);
        $this->assertNotNull($suiteOffering);

        $deluxeUrl = route('sites.asset', [$project->slug, $deluxeRoom->id]);
        $suiteUrl = route('sites.asset', [$project->slug, $suiteRoom->id]);

        $this->assertEquals($deluxeUrl, $deluxeOffering['image']);
        $this->assertEquals($suiteUrl, $suiteOffering['image']);
    }

    /**
     * Test 6: ImageClassificationService strips watermark strings without misclassifying files as cakes.
     */
    public function test_watermark_in_filename_does_not_tag_non_cake_as_cake(): void
    {
        $classification = $this->classifier->classify(
            null,
            null,
            'eZy-Watermark_bread_pav_loaf.jpg',
            'image/jpeg'
        );

        $this->assertEquals('food', $classification['category']);
        $this->assertEquals('bread', $classification['sub_category']);
        $this->assertNotEquals('cake_pastry', $classification['sub_category']);
        $this->assertStringNotContainsString('Cake', $classification['label']);
    }

    /**
     * Test 7: Gemini API failures gracefully fall back without fatal error or invalid assignment.
     */
    public function test_gemini_failure_gracefully_falls_back(): void
    {
        // Mock GeminiService to simulate API outage / exception
        $mockGemini = $this->createMock(GeminiService::class);
        $mockGemini->method('isConfigured')->willReturn(true);
        $mockGemini->method('generateStructuredContent')->willThrowException(new \RuntimeException('Gemini API quota exhausted (503 Service Unavailable)'));

        $classifier = new ImageClassificationService($mockGemini);

        $result = $classifier->classify(
            null,
            base64_encode('fake_bytes'),
            'unnamed_asset_098.jpg',
            'image/jpeg'
        );

        // Classification must not throw exception, must return safe fallback
        $this->assertIsArray($result);
        $this->assertNotEmpty($result['category']);
        $this->assertNotEmpty($result['label']);
    }

    /**
     * Test 8: Scrambled CDN filenames and assets with null sub_category are accurately resolved.
     */
    public function test_scrambled_cdn_filenames_and_retroactive_metadata(): void
    {
        $project = BusinessProject::create([
            'user_id' => $this->user->id,
            'name' => 'The Hindustan Bakery',
            'city' => 'Kolhapur',
            'category' => 'Bakery & Confectionery',
            'slug' => 'hindustan-bakery-scrambled-test',
            'description' => 'Fresh breads, khari, cookies, cakes, and muffins.',
        ]);

        // Create assets with scrambled names and empty sub_category in metadata (simulating old uploads)
        $bread = $this->createImageEvidence($project, 'vffdvfvf-100.webp', 'food', null);
        $cake = $this->createImageEvidence($project, 'njdcfdv-100.webp', 'food', null);
        $khari = $this->createImageEvidence($project, 'vfdvfdv-100.webp', 'food', null);
        $cookies = $this->createImageEvidence($project, 'fdvfdvdf-100.webp', 'food', null);
        $muffins = $this->createImageEvidence($project, 'vdfvfv-100.webp', 'food', null);

        $organized = $this->classifier->organizeProjectAssets($project);
        $site = $this->generator->generateBaselineWebsite($project);

        $productShowcase = $site['product_showcase'] ?? [];
        $this->assertNotEmpty($productShowcase);
        $categories = $productShowcase['categories'] ?? [];
        $this->assertCount(5, $categories);

        $cardImages = [];
        foreach ($categories as $cat) {
            if (!empty($cat['image_url'])) {
                $cardImages[] = $cat['image_url'];
            }
        }

        // Each category must have received its unique image with no duplicates
        $this->assertCount(5, $cardImages);
        $this->assertEquals(count($cardImages), count(array_unique($cardImages)));

        // Verify correct files assigned: bread → vffdvfvf, khari → vfdvfdv, cookies → fdvfdvdf, cake → njdcfdv, muffins → vdfvfv
        $this->assertStringContainsString((string)$bread->id, $categories[0]['image_url']);
        $this->assertStringContainsString((string)$khari->id, $categories[1]['image_url']);
        $this->assertStringContainsString((string)$cookies->id, $categories[2]['image_url']);
        $this->assertStringContainsString((string)$cake->id, $categories[3]['image_url']);
        $this->assertStringContainsString((string)$muffins->id, $categories[4]['image_url']);
    }

    /**
     * Test 9: Lodging with guided products_services assigns room photos uniquely and generates lodging FAQs.
     */
    public function test_lodging_guided_rooms_get_unique_room_images_and_lodging_faqs(): void
    {
        $project = BusinessProject::create([
            'user_id' => $this->user->id,
            'name' => 'Hotel Impression Lodging Deluxe',
            'city' => 'Kolhapur',
            'category' => 'Hotel & Lodging',
            'slug' => 'hotel-impression-unique-test',
            'address' => 'Near Station Road, Kolhapur',
            'phone' => '+91-231-2641642',
            'description' => 'Comfortable lodging in Kolhapur with standard and triple rooms.',
        ]);

        \App\Models\BusinessFact::create([
            'business_project_id' => $project->id,
            'fact_key' => 'products_services',
            'fact_type' => 'structured',
            'source_label' => 'Guided Onboarding',
            'fact_value' => json_encode([
                ['name' => 'Standard Room', 'category' => 'Room', 'desc' => 'Double bed room with attached bathroom.'],
                ['name' => 'Triple Room', 'category' => 'Room', 'desc' => 'Three single beds for families or groups.'],
            ]),
            'status' => 'confirmed',
            'user_confirmed' => true,
        ]);

        $reception = $this->createImageEvidence($project, '01_reception_desk_hotel_impression_signage.jpg', 'interior', 'reception', ['reception', 'desk'], 'Reception Desk');
        $double = $this->createImageEvidence($project, '03_room_double_bed.jpg', 'room', 'room_double', ['double', 'bed'], 'Standard Double Room');
        $triple = $this->createImageEvidence($project, '04_room_three_beds_impression_pillowcases.jpg', 'room', 'room_triple', ['triple', 'three', 'beds'], 'Triple Room');
        $bath = $this->createImageEvidence($project, '05_bathroom.jpg', 'facility', 'bathroom', ['bathroom'], 'Attached Bathroom');
        $corridor = $this->createImageEvidence($project, '06_corridor_room_101.jpg', 'gallery', null, ['corridor'], 'Hotel Corridor');

        $site = $this->generator->generateBaselineWebsite($project);

        // Hero gets reception, Standard Room gets double, Triple Room gets triple, Gallery gets remaining only
        $this->assertEquals(route('sites.asset', [$project->slug, $reception->id]), $site['hero']['image']);
        $this->assertCount(2, $site['offerings']);
        $this->assertEquals(route('sites.asset', [$project->slug, $double->id]), $site['offerings'][0]['image']);
        $this->assertEquals(route('sites.asset', [$project->slug, $triple->id]), $site['offerings'][1]['image']);

        $allUsedUrls = array_filter([
            $site['hero']['image'],
            $site['offerings'][0]['image'],
            $site['offerings'][1]['image'],
            ...array_column($site['gallery'] ?? [], 'url'),
        ]);
        $this->assertCount(count($allUsedUrls), array_unique($allUsedUrls), 'No image URL may be reused across sections.');

        // FAQs must be lodging-specific, never bakery-hardcoded
        $faqText = json_encode($site['faqs'] ?? []);
        $this->assertStringNotContainsString('eggless', strtolower($faqText));
        $this->assertStringNotContainsString('rankala', strtolower($faqText));
    }
}
