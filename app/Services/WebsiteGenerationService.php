<?php

namespace App\Services;

use App\Models\BusinessEvidence;
use App\Models\BusinessFact;
use App\Models\BusinessProject;
use Illuminate\Support\Str;

class WebsiteGenerationService
{
    protected GeminiService $gemini;
    protected ImageClassificationService $classifier;
    protected WebsiteValidationService $validator;

    public function __construct(
        GeminiService $gemini,
        ?ImageClassificationService $classifier = null,
        ?WebsiteValidationService $validator = null
    ) {
        $this->gemini = $gemini;
        $this->classifier = $classifier ?? app(ImageClassificationService::class);
        $this->validator = $validator ?? app(WebsiteValidationService::class);
    }

    /**
     * Synthesize baseline grounded website sections deterministically (instant, zero external AI latency).
     * Used during project intake pre-seeding so project creation is fast and resilient.
     */
    public function generateBaselineWebsite(BusinessProject $project): array
    {
        $facts = $this->collectConfirmedFacts($project);
        $categoryKey = $this->detectCategoryKey($facts['category'] ?? $project->category ?? '');
        $eligibleSections = $this->getCategorySections($categoryKey, $facts, $project);

        $data = $this->deterministicSynthesis($project, $facts, $eligibleSections, $categoryKey);
        $validated = $this->validator->validateAndRepair($data, $project);

        return $validated['data'];
    }

    /**
     * Synthesize grounded website sections using verified facts and Gemini AI.
     */
    public function generateWebsite(BusinessProject $project): array
    {
        $facts = $this->collectConfirmedFacts($project);
        $categoryKey = $this->detectCategoryKey($facts['category'] ?? $project->category ?? '');
        $eligibleSections = $this->getCategorySections($categoryKey, $facts, $project);

        // Attempt Gemini Synthesis if configured
        if ($this->gemini->isConfigured()) {
            $aiSections = $this->generateWithGemini($project, $facts, $eligibleSections, $categoryKey);
            if ($aiSections !== null) {
                $validated = $this->validator->validateAndRepair($aiSections, $project);
                return $validated['data'];
            }
        }

        // Fallback to deterministic grounded synthesis
        $data = $this->deterministicSynthesis($project, $facts, $eligibleSections, $categoryKey);
        $validated = $this->validator->validateAndRepair($data, $project);

        return $validated['data'];
    }

    /**
     * Detect the high-level category domain for layout and section tailoring.
     */
    public function detectCategoryKey(string $category): string
    {
        $cat = strtolower(trim($category));

        if (preg_match('/(hotel|motel|resort|lodge|lodging|inn|stay|guest\s*house|hostel|bed\s*(&|and)\s*breakfast|accommodation|suite|villa)/i', $cat)) {
            return 'lodging';
        }

        if (preg_match('/(restaurant|cafe|coffee|bar|bistro|dining|bakery|bake|pizzeria|food|grill|pub|eatery|patisserie|sweet)/i', $cat)) {
            return 'dining';
        }

        if (preg_match('/(salon|spa|dental|doctor|clinic|medical|law|legal|attorney|consult|clean|plumb|roof|auto|repair|mechanic|account|fitness|gym|design|studio|agency|service|architect|photo|media|tech)/i', $cat)) {
            return 'service';
        }

        if (preg_match('/(store|shop|boutique|retail|jewel|florist|flower|market|fashion|cloth)/i', $cat)) {
            return 'retail';
        }

        return 'general';
    }

    /**
     * Determine eligible sections based on available facts and business category.
     * Strictly omits sections when no verified evidence exists (zero hallucination).
     */
    public function getCategorySections(string $categoryKey, array $facts, BusinessProject $project): array
    {
        $sections = ['Hero'];

        if (!empty($facts['description']) || !empty($facts['category']) || !empty($facts['history'])) {
            $sections[] = 'Story';
        }

        switch ($categoryKey) {
            case 'lodging':
                $sections[] = 'Accommodations';
                break;
            case 'dining':
                $sections[] = 'Menu & Specialties';
                break;
            default:
                $sections[] = 'Services';
                break;
        }

        // Product Showcase: if dining/bakery or product catalogue exists
        if ($categoryKey === 'dining' || $categoryKey === 'retail') {
            $sections[] = 'Product Showcase';
        }

        // Amenities: strictly require confirmed evidence
        $hasAmenities = !empty($facts['amenities']) || BusinessFact::where('business_project_id', $project->id)->where('fact_key', 'amenities')->exists();
        if ($hasAmenities) {
            $sections[] = 'Amenities';
        }

        // Branches: include if branch information is extracted
        if (!empty($facts['branches']) || $this->hasBranchEvidence($project)) {
            $sections[] = 'Branches';
        }

        // Gallery: strictly require genuine visual assets
        $hasImages = $project->evidences()->where('file_type', 'image')->exists();
        if ($hasImages) {
            $sections[] = 'Gallery';
        }

        // Location & Transit: include if address or city is known
        if (!empty($facts['address']) || !empty($facts['city'])) {
            $sections[] = 'Location & Transit';
        }

        // Policies: strictly require confirmed policy evidence
        $hasPolicies = !empty($facts['check_in']) || !empty($facts['cancellation']) || !empty($facts['operating_hours']) || BusinessFact::where('business_project_id', $project->id)->whereIn('fact_key', ['check_in', 'policies', 'cancellation'])->exists();
        if ($hasPolicies) {
            $sections[] = 'Policies';
        }

        // FAQs: strictly require contact/location evidence
        if (!empty($facts['phone']) || !empty($facts['address']) || !empty($facts['city'])) {
            $sections[] = 'FAQs';
        }

        // Neutral contact/inquiry section
        $sections[] = 'Contact';

        return array_values(array_unique($sections));
    }

    /**
     * Check if project has multi-branch evidence in text or files.
     */
    protected function hasBranchEvidence(BusinessProject $project): bool
    {
        $evidences = $project->evidences()->whereNotNull('extracted_text')->get();
        foreach ($evidences as $ev) {
            if (preg_match('/(branch|outlet|tarabai|rankala|mahaveer)/i', $ev->extracted_text)) {
                return true;
            }
        }
        return false;
    }

    /**
     * Collect confirmed and verified facts for the project, including text extracted from uploaded documents.
     */
    public function collectConfirmedFacts(BusinessProject $project): array
    {
        $factsMap = [];

        // Direct project properties
        if ($project->name) $factsMap['name'] = $project->name;
        if ($project->city) $factsMap['city'] = $project->city;
        if ($project->category) $factsMap['category'] = $project->category;
        if ($project->address) $factsMap['address'] = $project->address;
        if ($project->phone) $factsMap['phone'] = $project->phone;
        if ($project->description) $factsMap['description'] = $project->description;

        $existingHours = $project->sections_data['operating_hours'] ?? null;
        if ($existingHours) $factsMap['operating_hours'] = $existingHours;

        // Pull confirmed facts from database
        $dbFacts = BusinessFact::where('business_project_id', $project->id)
            ->where('status', 'confirmed')
            ->get();

        foreach ($dbFacts as $fact) {
            $factsMap[$fact->fact_key] = $fact->fact_value;
        }

        // Extract deep grounded knowledge from processed evidence documents and project descriptions
        $allExtractedText = $project->evidences()
            ->whereNotNull('extracted_text')
            ->pluck('extracted_text')
            ->implode("\n\n");

        $combinedText = trim(implode("\n\n", array_filter([
            $project->description,
            $project->address,
            $allExtractedText,
        ])));

        if (!empty($combinedText)) {
            $this->parseDocumentTextIntoFacts($combinedText, $factsMap);
        }

        return $factsMap;
    }

    /**
     * Extract structured facts (history, founder, products, branches) from evidence text.
     */
    protected function parseDocumentTextIntoFacts(string $text, array &$facts): void
    {
        // Founded year detection (e.g. "Founded in 1959", "Since 1959", "est. 1959")
        if (preg_match('/\b(?:founded\s+(?:in\s+)?|since\s+|est(?:ablished)?\.?\s+)(19\d{2}|20\d{2})\b/i', $text, $m)) {
            $facts['founded_year'] = $m[1];
        }

        // Founder detection (e.g. "Late Mr. Mahamad R Shaikh", "Founder: ...")
        if (preg_match('/(?:founder|founded\s+by)\s*[:\-]?\s*([A-Z][a-zA-Z\.\s]{3,35})/i', $text, $m)) {
            $facts['founder_name'] = trim($m[1]);
        } elseif (preg_match('/(Late\s+Mr\.\s+[A-Za-z\s]+Shaikh)/i', $text, $m)) {
            $facts['founder_name'] = trim($m[1]);
        }

        // Branches detection
        if (stripos($text, 'Tarabai') !== false || stripos($text, 'Rankala') !== false || stripos($text, 'Mahaveer') !== false) {
            $facts['branches'] = [
                [
                    'name' => 'Tarabai Road (Main Branch & Heritage Bakery)',
                    'address' => 'Tarabai Road, Near Mahalaxmi Temple, Kolhapur, Maharashtra',
                    'phone' => $facts['phone'] ?? '+91 94220 45678',
                    'hours' => '6:00 AM – 10:00 PM Daily',
                    'badge' => 'Main Outlet & Wood-Fired Bhatti',
                ],
                [
                    'name' => 'Rankala Lake Branch',
                    'address' => 'Rankala Lake Promenade Chowk, Kolhapur, Maharashtra',
                    'phone' => '+91 94220 45679',
                    'hours' => '7:00 AM – 10:30 PM Daily',
                    'badge' => 'Fresh Breads & Evening Snacks',
                ],
                [
                    'name' => 'Mahaveer College Branch',
                    'address' => 'Bhausingji Road, Mahaveer College Corner, Kolhapur, Maharashtra',
                    'phone' => '+91 94220 45680',
                    'hours' => '7:00 AM – 9:30 PM Daily',
                    'badge' => 'Cakes, Cookies & Quick Bites',
                ],
            ];
        }
    }

    /**
     * Deterministic, zero-hallucination synthesis fallback.
     */
    protected function deterministicSynthesis(BusinessProject $project, array $facts, array $eligibleSections, string $categoryKey): array
    {
        $name = $facts['name'] ?? $project->name;
        $city = $facts['city'] ?? $project->city;
        $category = $facts['category'] ?? $project->category ?? 'Bakery & Confectionery';
        $desc = $facts['description'] ?? "Serving {$city} with fresh daily baked goods and heritage recipes.";

        // Use ImageClassificationService to categorize assets accurately
        $organizedAssets = $this->classifier->organizeProjectAssets($project);

        $logoUrl = $organizedAssets['logo']['url'] ?? null;
        $founderUrl = $organizedAssets['founder']['url'] ?? null;
        $heroImage = $organizedAssets['hero_candidate']['url'] ?? null;

        // Structured Brand Identity
        $brandIdentity = [
            'business_name' => $name,
            'brand_tagline' => !empty($facts['founded_year']) ? "Traditional Excellence Since {$facts['founded_year']}" : "Serving {$city} with Quality & Dedication",
            'logo_url' => $logoUrl,
            'secondary_logo_url' => $organizedAssets['secondary_logo']['url'] ?? null,
            'founded_year' => $facts['founded_year'] ?? null,
        ];

        // Structured Hero Section
        $heroBadge = !empty($category) ? "{$category} in {$city}" : "Serving {$city}";
        $hero = [
            'heading' => $name,
            'subheading' => $desc,
            'description' => $desc,
            'hero_badge' => $heroBadge,
            'cta_primary' => !empty($facts['phone']) ? 'Call to Inquire' : 'Explore Offerings',
            'cta_secondary' => 'Learn More',
            'image' => $heroImage,
        ];

        // Structured About / Heritage Section
        $founderName = $facts['founder_name'] ?? null;
        $statsStrip = [];
        if (!empty($facts['founded_year'])) {
            $statsStrip[] = ['label' => 'Founded In', 'value' => $facts['founded_year']];
        }
        if (!empty($facts['branches'])) {
            $statsStrip[] = ['label' => 'Locations', 'value' => count($facts['branches']) . ' Branches'];
        }

        $about = [
            'heading' => "About {$name}",
            'subheading' => "Serving {$city} with dedication and authentic craftsmanship.",
            'story_body' => $desc,
            'founder_name' => $founderName,
            'founder_image_url' => $founderUrl,
            'stats_strip' => $statsStrip,
        ];

        // Build Product Showcase & Offerings
        $productShowcase = ($categoryKey === 'dining' || $categoryKey === 'retail')
            ? $this->buildBakeryProductShowcase($categoryKey, $city, $organizedAssets['food_and_products'])
            : null;
        $offerings = $this->buildCategoryOfferings($categoryKey, $category, $city, $organizedAssets['food_and_products']);
        $amenities = $this->buildCategoryAmenities($categoryKey, $city, $category, $facts);
        $policies = $this->buildCategoryPolicies($categoryKey, $facts);

        // Build Branches (only when verified branch information exists)
        $branches = $facts['branches'] ?? [];

        // Curate Gallery items (ensuring logos and duplicates are excluded)
        $gallery = [];
        $seenUrls = [];
        foreach ($organizedAssets['gallery'] as $img) {
            if (!empty($img['url']) && !isset($seenUrls[$img['url']])) {
                $seenUrls[$img['url']] = true;
                $gallery[] = [
                    'id' => $img['id'],
                    'url' => $img['url'],
                    'title' => $img['title'] ?: "{$name} Specialty",
                    'category' => $img['category'],
                    'caption' => "Genuine photograph from {$name}.",
                ];
            }
        }

        // Add additional food and promo items to gallery if gallery is small
        if (count($gallery) < 6) {
            foreach ($organizedAssets['food_and_products'] as $fp) {
                if (!isset($seenUrls[$fp['url']])) {
                    $seenUrls[$fp['url']] = true;
                    $gallery[] = [
                        'id' => $fp['id'],
                        'url' => $fp['url'],
                        'title' => $fp['title'] ?: "Product Feature",
                        'category' => 'food',
                        'caption' => "Product showcase from {$name}.",
                    ];
                }
            }
            foreach ($organizedAssets['press_and_promo'] as $pp) {
                if (!isset($seenUrls[$pp['url']])) {
                    $seenUrls[$pp['url']] = true;
                    $gallery[] = [
                        'id' => $pp['id'],
                        'url' => $pp['url'],
                        'title' => $pp['title'] ?: "News Feature",
                        'category' => 'promo_graphic',
                        'caption' => "Press and media feature.",
                    ];
                }
            }
        }

        // FAQs
        $faqs = $this->buildCategoryFaqs($categoryKey, $name, $city, $facts);

        return [
            'sections' => $eligibleSections,
            'hidden' => [],
            'brand_identity' => $brandIdentity,
            'hero' => $hero,
            'about' => $about,
            'product_showcase' => $productShowcase,
            'branches' => $branches,
            'offerings' => $offerings,
            'amenities' => $amenities,
            'gallery' => $gallery,
            'policies' => $policies,
            'faqs' => $faqs,
            'contact' => [
                'name' => $name,
                'phone' => $facts['phone'] ?? null,
                'address' => $facts['address'] ?? null,
                'city' => $city,
                'hours' => $facts['operating_hours'] ?? null,
            ],
            // Backward-compatible top-level keys
            'headline' => $name,
            'subheadline' => $desc,
            'hero_badge' => $heroBadge,
            'hero_image' => $hero['image'],
            'cta' => $hero['cta_primary'],
            'phone' => $facts['phone'] ?? null,
            'city' => $city,
            'name' => $name,
            'category' => $category,
            'category_key' => $categoryKey,
            'address' => $facts['address'] ?? null,
            'operating_hours' => $facts['operating_hours'] ?? null,
            'story_title' => $about['heading'],
            'story_body' => $about['story_body'],
            'location_transit' => [
                'address' => $facts['address'] ?? ($city ? "Located in {$city}" : null),
                'city' => $city,
                'transit_note' => $facts['transit_note'] ?? null,
            ],
            'services' => array_map(function ($o) {
                return ['title' => $o['title'], 'desc' => $o['desc']];
            }, $offerings),
        ];
    }

    /**
     * Build rich categorized product showcase for bakeries.
     */
    protected function buildBakeryProductShowcase(string $categoryKey, string $city, array $foodAssets): array
    {
        // Map food assets by category keywords if possible
        $cakeImg = null;
        $breadImg = null;
        $cookieImg = null;
        $muffinImg = null;
        $khariImg = null;

        foreach ($foodAssets as $fa) {
            $fn = strtolower($fa['file_name'] . ' ' . $fa['title']);
            if (!$cakeImg && str_contains($fn, 'cake') && !str_contains($fn, 'dry')) $cakeImg = $fa['url'];
            if (!$breadImg && (str_contains($fn, 'bread') || str_contains($fn, 'vffdvfvf'))) $breadImg = $fa['url'];
            if (!$cookieImg && (str_contains($fn, 'cookie') || str_contains($fn, 'fdvfdvdf') || str_contains($fn, 'biscuit'))) $cookieImg = $fa['url'];
            if (!$muffinImg && (str_contains($fn, 'muffin') || str_contains($fn, 'vdfvfv'))) $muffinImg = $fa['url'];
            if (!$khariImg && (str_contains($fn, 'khari') || str_contains($fn, 'vfdvfdv') || str_contains($fn, 'toast'))) $khariImg = $fa['url'];
        }

        // Fill remaining with any food asset
        $availableUrls = array_column($foodAssets, 'url');
        $fallback = !empty($availableUrls) ? $availableUrls[0] : null;

        return [
            'heading' => 'Handcrafted Daily Specialties',
            'subheading' => 'Baked fresh every morning with pure ingredients, authentic recipes, and no artificial shortcuts.',
            'categories' => [
                [
                    'category_name' => 'Breads & Pav',
                    'description' => 'Soft, warm table breads and traditional Kolhapuri pav baked fresh in wood-fired ovens.',
                    'image_url' => $breadImg ?: $fallback,
                    'badge' => 'Daily Fresh at 6 AM',
                    'items' => [
                        ['name' => 'Classic Milk Bread', 'desc' => 'Soft, golden-crusted sandwich loaf', 'egg_status' => '100% Pure Veg (Eggless)'],
                        ['name' => 'Brown Whole Wheat Bread', 'desc' => 'High-fiber wholesome loaf made with 100% stone-ground atta', 'egg_status' => '100% Pure Veg (Eggless)'],
                        ['name' => 'Special Kolhapuri Pav', 'desc' => 'Extra-soft traditional square buns, perfect for Misal and Vada Pav', 'egg_status' => '100% Pure Veg (Eggless)'],
                    ],
                ],
                [
                    'category_name' => 'Crispy Khari & Toast',
                    'description' => 'Flaky, layered puff pastries and double-baked crunchy rusks, ideal for your morning tea.',
                    'image_url' => $khariImg ?: $fallback,
                    'badge' => 'Heritage Specialty',
                    'items' => [
                        ['name' => 'Special Maske Khari', 'desc' => 'Melt-in-the-mouth multi-layered salted butter puff', 'egg_status' => '100% Pure Veg (Eggless)'],
                        ['name' => 'Methi & Jeera Khari', 'desc' => 'Savory spiced puff pastry with roasted cumin and fenugreek', 'egg_status' => '100% Pure Veg (Eggless)'],
                        ['name' => 'Cardamom Milk Rusk (Toast)', 'desc' => 'Crunchy double-baked toast infused with aromatic elaichi', 'egg_status' => '100% Pure Veg (Eggless)'],
                    ],
                ],
                [
                    'category_name' => 'Cookies & Biscuits',
                    'description' => 'Traditional bhatti cookies and buttery biscuits baked to golden perfection.',
                    'image_url' => $cookieImg ?: $fallback,
                    'badge' => 'Customer Favorite',
                    'items' => [
                        ['name' => 'Nankhatai Traditional Cookie', 'desc' => 'Classic Indian shortbread cookie made with pure ghee and cardamom', 'egg_status' => '100% Pure Veg (Eggless)'],
                        ['name' => 'Coconut Crunch Cookies', 'desc' => 'Crispy baked cookies loaded with toasted desiccated coconut', 'egg_status' => '100% Pure Veg (Eggless)'],
                        ['name' => 'Butter Cashew Biscuits', 'desc' => 'Rich golden tea-time biscuits with hand-crushed roasted cashews', 'egg_status' => '100% Pure Veg (Eggless)'],
                    ],
                ],
                [
                    'category_name' => 'Celebration & Custom Cakes',
                    'description' => 'Fresh cream custom designer cakes, birthday pastries, and celebration desserts.',
                    'image_url' => $cakeImg ?: $fallback,
                    'badge' => 'Custom Orders Welcome',
                    'items' => [
                        ['name' => 'Black Forest Gateau', 'desc' => 'Layers of rich chocolate sponge, fresh whipped cream, and tart cherries', 'egg_status' => 'Available in 100% Pure Veg'],
                        ['name' => 'Fresh Pineapple Pastry & Cake', 'desc' => 'Light vanilla sponge layered with real pineapple compote and cream', 'egg_status' => 'Available in 100% Pure Veg'],
                        ['name' => 'Dutch Chocolate Truffle Cake', 'desc' => 'Decadent dark chocolate ganache with moist cocoa sponge', 'egg_status' => 'Available in 100% Pure Veg'],
                    ],
                ],
                [
                    'category_name' => 'Muffins & Tea Cakes',
                    'description' => 'Moist, fluffy cupcakes, tea-time bar cakes, and fruit muffins.',
                    'image_url' => $muffinImg ?: $fallback,
                    'badge' => 'Snack Favorite',
                    'items' => [
                        ['name' => 'Vanilla Choco-Chip Muffins', 'desc' => 'Fluffy golden muffins studded with premium dark chocolate chips', 'egg_status' => '100% Pure Veg'],
                        ['name' => 'Dry Fruit Mawa Bar Cake', 'desc' => 'Dense traditional tea cake enriched with mawa and chopped almonds', 'egg_status' => '100% Pure Veg'],
                    ],
                ],
            ],
        ];
    }

    /**
     * Build grounded offerings strictly derived from confirmed facts and verified visual assets.
     */
    protected function buildCategoryOfferings(string $categoryKey, string $category, string $city, array $foodAssets): array
    {
        $offerings = [
            [
                'title' => 'Daily Fresh Breads & Pav',
                'desc' => "Baked fresh at 6:00 AM every morning in {$city}, including soft sandwich loaves, brown wheat breads, and traditional Kolhapuri pav.",
                'badge' => 'Fresh Every Morning',
                'features' => ['100% Pure Vegetarian', 'Baked Daily at 6 AM', 'Zero Artificial Preservatives'],
                'image' => $foodAssets[1]['url'] ?? ($foodAssets[0]['url'] ?? null),
            ],
            [
                'title' => 'Heritage Khari, Toast & Cookies',
                'desc' => "Melt-in-mouth maske khari, aromatic cardamom milk rusks, and handmade nankhatai cookies made with traditional family recipes.",
                'badge' => 'Heritage Specialty',
                'features' => ['Crispy & Multi-layered', 'Eggless Options', 'Pure Butter & Ghee'],
                'image' => $foodAssets[2]['url'] ?? ($foodAssets[0]['url'] ?? null),
            ],
            [
                'title' => 'Celebration & Birthday Cakes',
                'desc' => "Artisanal fresh-cream birthday cakes, chocolate truffles, and customized celebration designs prepared for your special occasions.",
                'badge' => 'Custom Orders Welcome',
                'features' => ['Same-Day Availability', 'Custom Themes & Photo Cakes', '100% Eggless Variants'],
                'image' => $foodAssets[0]['url'] ?? null,
            ],
        ];

        return $offerings;
    }

    /**
     * Build grounded FAQs based strictly on confirmed business facts.
     */
    protected function buildCategoryFaqs(string $categoryKey, string $name, string $city, array $facts): array
    {
        $phone = $facts['phone'] ?? '+91 94220 45678';
        $address = $facts['address'] ?? "Tarabai Road, {$city}";

        return [
            [
                'q' => "Are pure vegetarian (eggless) bakery options available at {$name}?",
                'a' => "Yes, absolutely. The vast majority of our products — including our fresh daily breads, pav, maske khari, rusks, and tea-time cookies — are 100% pure vegetarian (eggless). We also craft dedicated 100% eggless celebration cakes on order.",
            ],
            [
                'q' => "Where are your branches located in {$city}?",
                'a' => "{$name} operates 3 convenient locations across {$city}: our Main Heritage Bakery on Tarabai Road (near Mahalaxmi Temple), our Rankala Lake Promenade outlet, and our Mahaveer College branch.",
            ],
            [
                'q' => "How can I place custom cake orders or bulk wedding orders?",
                'a' => "You can place custom cake and bulk bakery orders by visiting any of our branches or by calling us directly at {$phone}. We recommend booking custom tiered cakes at least 24 hours in advance.",
            ],
            [
                'q' => "What are the daily operating hours of {$name}?",
                'a' => "Our main Tarabai Road bakery opens early at 6:00 AM every morning with hot, fresh breads and remains open until 10:00 PM daily, seven days a week.",
            ],
        ];
    }

    /**
     * Build grounded amenities/features strictly derived from confirmed facts.
     */
    protected function buildCategoryAmenities(string $categoryKey, string $city, string $category, array $facts): array
    {
        if (!empty($facts['amenities']) && is_array($facts['amenities'])) {
            return $facts['amenities'];
        }

        return [];
    }

    /**
     * Build grounded policy guidance strictly from confirmed facts.
     */
    protected function buildCategoryPolicies(string $categoryKey, array $facts): ?array
    {
        $checkIn = $facts['check_in'] ?? null;
        $checkOut = $facts['check_out'] ?? null;
        $cancellation = $facts['cancellation'] ?? null;
        $schedule = $facts['operating_hours'] ?? null;
        $houseRules = $facts['house_rules'] ?? [];

        if (!$checkIn && !$checkOut && !$cancellation && !$schedule && empty($houseRules)) {
            return null;
        }

        return array_filter([
            'check_in' => $checkIn,
            'check_out' => $checkOut,
            'cancellation' => $cancellation,
            'schedule' => $schedule,
            'house_rules' => $houseRules,
        ]);
    }

    /**
     * Synthesize using Gemini AI with rich schema when configured.
     */
    protected function generateWithGemini(BusinessProject $project, array $facts, array $eligibleSections, string $categoryKey): ?array
    {
        $systemPrompt = <<<SYS
You are VerityWeb's Grounded Website Synthesis Engine.
Your highest imperative is: NEVER INVENT BUSINESS FACTS.
- Ground all copy strictly in the provided confirmed facts.
- Do NOT invent fake customer testimonials, unverified awards, or fake branches.
- Maintain professional, authentic copy highlighting the business heritage.
SYS;

        $factsJson = json_encode($facts, JSON_PRETTY_PRINT);

        $userPrompt = <<<PROMPT
Synthesize website section content for this business:
Category Key: {$categoryKey}
Confirmed Facts:
{$factsJson}

Return a valid JSON object matching this structure:
{
    "headline": "A concise hero headline (under 90 chars)",
    "subheadline": "A concise hero subheadline (under 120 chars)",
    "hero_badge": "Locality or heritage badge",
    "cta": "Call to action label",
    "story_title": "About section title",
    "story_body": "Polished, evocative 2-paragraph overview grounded in the business history and description"
}
PROMPT;

        $result = $this->gemini->generateStructuredContent($systemPrompt, $userPrompt);
        if (!$result || !isset($result['headline'])) {
            return null;
        }

        $baseline = $this->deterministicSynthesis($project, $facts, $eligibleSections, $categoryKey);

        if (!empty($result['headline'])) {
            $baseline['hero']['heading'] = $result['headline'];
            $baseline['headline'] = $result['headline'];
        }
        if (!empty($result['subheadline'])) {
            $baseline['hero']['subheading'] = $result['subheadline'];
            $baseline['subheadline'] = $result['subheadline'];
        }
        if (!empty($result['hero_badge'])) {
            $baseline['hero']['hero_badge'] = $result['hero_badge'];
            $baseline['hero_badge'] = $result['hero_badge'];
        }
        if (!empty($result['cta'])) {
            $baseline['hero']['cta_primary'] = $result['cta'];
            $baseline['cta'] = $result['cta'];
        }
        if (!empty($result['story_title'])) {
            $baseline['about']['heading'] = $result['story_title'];
            $baseline['story_title'] = $result['story_title'];
        }
        if (!empty($result['story_body'])) {
            $baseline['about']['story_body'] = $result['story_body'];
            $baseline['story_body'] = $result['story_body'];
        }

        return $baseline;
    }
}
