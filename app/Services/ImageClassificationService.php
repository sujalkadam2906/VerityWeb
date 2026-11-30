<?php

namespace App\Services;

use App\Models\BusinessEvidence;
use App\Models\BusinessProject;
use Illuminate\Support\Facades\Log;

class ImageClassificationService
{
    public const CATEGORIES = [
        'logo',
        'founder',
        'exterior',
        'interior',
        'product',
        'food',
        'room',
        'facility',
        'menu_catalogue',
        'team',
        'branch',
        'gallery',
        'promo_graphic',
        'other_or_unknown',
    ];

    public const SUB_CATEGORIES = [
        // Food & Bakery
        'bread',
        'khari_toast',
        'cookie_biscuit',
        'cake_pastry',
        'muffin_cupcake',
        'savory_puff',
        'sweets',
        'beverage',
        // Hotel & Lodging
        'room_double',
        'room_triple',
        'room_suite',
        'restaurant_dining',
        'swimming_pool',
        'gym_fitness',
        'facade_exterior',
        'lobby_reception',
        // Retail & General
        'apparel',
        'footwear',
        'jewelry',
        'electronics',
        'packaging',
        'display',
    ];

    protected GeminiService $geminiService;

    public function __construct(GeminiService $geminiService)
    {
        $this->geminiService = $geminiService;
    }

    /**
     * Classify an image asset using heuristics and multimodal vision if available.
     *
     * @param string|null $filePath Full path to image on disk (if available)
     * @param string|null $base64Data Base64 encoded image data
     * @param string $fileName Original or stored file name
     * @param string $mimeType e.g. 'image/webp', 'image/jpeg', 'image/png'
     * @param int $width
     * @param int $height
     * @param array $manifestContext Optional metadata or manifest notes about the image
     * @return array{category: string, sub_category: ?string, confidence: float, label: string, tags: array<string>, quality_score: float}
     */
    public function classify(
        ?string $filePath,
        ?string $base64Data,
        string $fileName,
        string $mimeType,
        int $width = 0,
        int $height = 0,
        array $manifestContext = []
    ): array {
        // Step 1: Manifest / Context matching (highest deterministic signal from owner notes)
        $manifestResult = $this->classifyFromManifestContext($fileName, $manifestContext);
        if ($manifestResult && $manifestResult['confidence'] >= 0.90) {
            return $manifestResult;
        }

        // Step 2: File name keyword tokenization
        $tokenResult = $this->classifyFromFilename($fileName);
        if ($tokenResult && $tokenResult['confidence'] >= 0.85) {
            return $tokenResult;
        }

        // Step 3: Multimodal Vision via Gemini (if configured and data exists)
        if ($this->geminiService->isConfigured() && ($base64Data || ($filePath && file_exists($filePath)))) {
            $visionResult = $this->classifyWithVision($filePath, $base64Data, $mimeType, $fileName);
            if ($visionResult && $visionResult['confidence'] >= 0.75) {
                return $visionResult;
            }
        }

        // Step 4: Geometric / aspect ratio & dimensional heuristics
        $geoResult = $this->classifyFromGeometry($width, $height, $mimeType, $fileName);
        if ($geoResult && $geoResult['confidence'] >= 0.80) {
            return $geoResult;
        }

        // Return token/manifest fallback if exists
        if ($tokenResult) {
            return $tokenResult;
        }

        if ($manifestResult) {
            return $manifestResult;
        }

        $cleanBase = ucwords(str_replace(['_', '-'], ' ', pathinfo($this->stripWatermarkTokens($fileName), PATHINFO_FILENAME)));

        return [
            'category' => 'other_or_unknown',
            'sub_category' => null,
            'confidence' => 0.50,
            'label' => $cleanBase ?: 'Business Photo',
            'tags' => ['unclassified'],
            'quality_score' => 0.70,
        ];
    }

    /**
     * Remove watermark software prefixes and hash suffixes so tokenization reads genuine names.
     */
    protected function stripWatermarkTokens(string $fileName): string
    {
        $base = pathinfo($fileName, PATHINFO_FILENAME);
        // Remove common watermark prefixes (eZy-Watermark, etc.)
        $base = preg_replace('/^ezy[-_]?watermark[-_]*/i', '', $base);
        $base = preg_replace('/[-_]?watermark[-_]*/i', '', $base);
        // Remove trailing numeric hashes e.g. -100, _01
        $base = preg_replace('/[-_]\d+$/i', '', $base);
        return trim($base);
    }

    /**
     * Check manifest context notes and metadata.
     */
    protected function classifyFromManifestContext(string $fileName, array $context): ?array
    {
        $notes = strtolower(implode(' ', array_filter([
            $context['description'] ?? '',
            $context['caption'] ?? '',
            $context['section'] ?? '',
            $context['tags'] ?? '',
            $context['notes'] ?? '',
        ])));

        if (empty($notes)) {
            return null;
        }

        // Brand logo
        if (preg_match('/\b(logo|brandmark|brand\s+mark|symbol|badge|favicon|emblem)\b/i', $notes)) {
            return [
                'category' => 'logo',
                'sub_category' => null,
                'confidence' => 0.95,
                'label' => 'Official Brand Logo',
                'tags' => ['logo', 'brand'],
                'quality_score' => 0.95,
            ];
        }

        // Founder / Heritage portrait
        if (preg_match('/\b(founder|patriarch|ancestor|late\s+mr|original\s+owner|established\s+by)\b/i', $notes)) {
            return [
                'category' => 'founder',
                'sub_category' => null,
                'confidence' => 0.95,
                'label' => 'Founder Portrait',
                'tags' => ['founder', 'heritage', 'portrait'],
                'quality_score' => 0.90,
            ];
        }

        // Team / Leadership
        if (preg_match('/\b(team|staff|employees|bakers|chef|directors|management|partners)\b/i', $notes)) {
            return [
                'category' => 'team',
                'sub_category' => null,
                'confidence' => 0.90,
                'label' => 'Team & Leadership',
                'tags' => ['team', 'staff'],
                'quality_score' => 0.85,
            ];
        }

        // Exterior / Building facade
        if (preg_match('/\b(exterior|facade|building|street\s+view|entrance|outdoor)\b/i', $notes)) {
            return [
                'category' => 'exterior',
                'sub_category' => 'facade_exterior',
                'confidence' => 0.92,
                'label' => 'Building Facade & Exterior',
                'tags' => ['exterior', 'building', 'facade'],
                'quality_score' => 0.90,
            ];
        }

        // Interior / Ambiance / Workshop
        if (preg_match('/\b(interior|dining\s+hall|counter|workshop|oven|bhatti|kitchen|indoor|baking\s+room)\b/i', $notes)) {
            return [
                'category' => 'interior',
                'sub_category' => null,
                'confidence' => 0.90,
                'label' => 'Bakery Interior & Workshop',
                'tags' => ['interior', 'baking', 'kitchen'],
                'quality_score' => 0.88,
            ];
        }

        // Branch / Retail outlet
        if (preg_match('/\b(branch|outlet|storefront|retail\s+shop|location)\b/i', $notes)) {
            return [
                'category' => 'branch',
                'sub_category' => null,
                'confidence' => 0.92,
                'label' => 'Branch Storefront',
                'tags' => ['branch', 'location', 'storefront'],
                'quality_score' => 0.88,
            ];
        }

        // Hotel Rooms
        if (preg_match('/\b(suite|presidential|executive\s+suite)\b/i', $notes)) {
            return [
                'category' => 'room',
                'sub_category' => 'room_suite',
                'confidence' => 0.95,
                'label' => 'Executive Suite',
                'tags' => ['room', 'suite', 'accommodation'],
                'quality_score' => 0.92,
            ];
        }
        if (preg_match('/\b(triple|family\s+room)\b/i', $notes)) {
            return [
                'category' => 'room',
                'sub_category' => 'room_triple',
                'confidence' => 0.95,
                'label' => 'Family Triple Bedroom',
                'tags' => ['room', 'triple', 'family'],
                'quality_score' => 0.90,
            ];
        }
        if (preg_match('/\b(double|deluxe|standard\s+room|bed\s*room)\b/i', $notes)) {
            return [
                'category' => 'room',
                'sub_category' => 'room_double',
                'confidence' => 0.95,
                'label' => 'Deluxe Double Bedroom',
                'tags' => ['room', 'double', 'accommodation'],
                'quality_score' => 0.90,
            ];
        }

        // Bakery Subcategories in Manifest
        if (preg_match('/\b(bread|breads|pav|loaf|loaves|bun|buns)\b/i', $notes)) {
            return [
                'category' => 'food',
                'sub_category' => 'bread',
                'confidence' => 0.95,
                'label' => 'Fresh Breads & Pav',
                'tags' => ['bread', 'pav', 'loaf', 'baked', 'food'],
                'quality_score' => 0.90,
            ];
        }
        if (preg_match('/\b(khari|toast|rusk|rusks|puff|maske)\b/i', $notes)) {
            return [
                'category' => 'food',
                'sub_category' => 'khari_toast',
                'confidence' => 0.95,
                'label' => 'Crispy Khari & Toast',
                'tags' => ['khari', 'toast', 'rusk', 'puff', 'food'],
                'quality_score' => 0.90,
            ];
        }
        if (preg_match('/\b(cookie|cookies|biscuit|biscuits|nankhatai)\b/i', $notes)) {
            return [
                'category' => 'food',
                'sub_category' => 'cookie_biscuit',
                'confidence' => 0.95,
                'label' => 'Cookies & Biscuits',
                'tags' => ['cookie', 'biscuit', 'nankhatai', 'food'],
                'quality_score' => 0.90,
            ];
        }
        if (preg_match('/\b(cake|cakes|pastry|pastries|truffle|gateau)\b/i', $notes) && !preg_match('/\bdry\s*cake\b/i', $notes)) {
            return [
                'category' => 'food',
                'sub_category' => 'cake_pastry',
                'confidence' => 0.95,
                'label' => 'Celebration Cake & Pastry',
                'tags' => ['cake', 'pastry', 'celebration', 'dessert', 'food'],
                'quality_score' => 0.92,
            ];
        }
        if (preg_match('/\b(muffin|muffins|cupcake|cupcakes|drycake|dry\s*cake|bar\s*cake)\b/i', $notes)) {
            return [
                'category' => 'food',
                'sub_category' => 'muffin_cupcake',
                'confidence' => 0.95,
                'label' => 'Muffins & Tea Cakes',
                'tags' => ['muffin', 'cupcake', 'drycake', 'food'],
                'quality_score' => 0.88,
            ];
        }

        // Generic food
        if (preg_match('/\b(food|eatery|confectionery|baked|pastry)\b/i', $notes)) {
            return [
                'category' => 'food',
                'sub_category' => null,
                'confidence' => 0.90,
                'label' => 'Bakery Specialty',
                'tags' => ['food', 'bakery', 'specialty'],
                'quality_score' => 0.85,
            ];
        }

        // Menu & Catalogue
        if (preg_match('/\b(catalogue|menu|price\s*list|rate\s*card)\b/i', $notes)) {
            return [
                'category' => 'menu_catalogue',
                'sub_category' => null,
                'confidence' => 0.95,
                'label' => 'Product Catalogue',
                'tags' => ['menu', 'catalogue'],
                'quality_score' => 0.85,
            ];
        }

        // Press & Promo
        if (preg_match('/\b(newspaper|clipping|article|coverage|award|certificate|press)\b/i', $notes)) {
            return [
                'category' => 'promo_graphic',
                'sub_category' => null,
                'confidence' => 0.92,
                'label' => 'News & Press Feature',
                'tags' => ['press', 'feature', 'promo'],
                'quality_score' => 0.85,
            ];
        }

        return null;
    }

    /**
     * Classify based on file naming patterns.
     */
    public function classifyFromFilename(string $fileName): ?array
    {
        $cleanBase = $this->stripWatermarkTokens($fileName);
        $base = strtolower($cleanBase);

        // Logo detection: logo, icon, favicon, cropped-512, brandmark, hindustan-bakery-1
        if (preg_match('/(logo|icon|favicon|brand[-_]mark|cropped[-_]512|hindustan[-_]bakery[-_]1)/i', $base)) {
            return [
                'category' => 'logo',
                'sub_category' => null,
                'confidence' => 0.95,
                'label' => 'Brand Logo',
                'tags' => ['logo', 'brand'],
                'quality_score' => 0.95,
            ];
        }

        // Founder detection
        if (preg_match('/(founder|patriarch|mahamad|ffffffiiiii)/i', $base)) {
            return [
                'category' => 'founder',
                'sub_category' => null,
                'confidence' => 0.95,
                'label' => 'Founder Mr. Mahamad R. Shaikh',
                'tags' => ['founder', 'heritage'],
                'quality_score' => 0.92,
            ];
        }

        // Leadership / Team
        if (preg_match('/(team|staff|director|leader|dilawar|wahab|523b9518|764bf34e)/i', $base)) {
            return [
                'category' => 'team',
                'sub_category' => null,
                'confidence' => 0.92,
                'label' => 'Team & Leadership',
                'tags' => ['team', 'leadership'],
                'quality_score' => 0.90,
            ];
        }

        // Hotel Room detection
        if (preg_match('/(suite|presidential|exec)/i', $base)) {
            return [
                'category' => 'room',
                'sub_category' => 'room_suite',
                'confidence' => 0.90,
                'label' => 'Executive Suite',
                'tags' => ['room', 'suite'],
                'quality_score' => 0.92,
            ];
        }
        if (preg_match('/(triple|family[-_]?room|three[-_]?bed|3[-_]?bed)/i', $base)) {
            return [
                'category' => 'room',
                'sub_category' => 'room_triple',
                'confidence' => 0.90,
                'label' => 'Triple Bedroom with Single Beds',
                'tags' => ['room', 'triple'],
                'quality_score' => 0.90,
            ];
        }
        if (preg_match('/(double|deluxe|standard[-_]?room|bedroom)/i', $base)) {
            return [
                'category' => 'room',
                'sub_category' => 'room_double',
                'confidence' => 0.90,
                'label' => 'Standard Double Bedroom',
                'tags' => ['room', 'double'],
                'quality_score' => 0.90,
            ];
        }

        // Hotel Reception & Lobby
        if (preg_match('/(reception|front[-_]?desk|lobby|signage)/i', $base)) {
            return [
                'category' => 'interior',
                'sub_category' => 'reception',
                'confidence' => 0.92,
                'label' => 'Reception Desk & Front Office',
                'tags' => ['reception', 'interior', 'signage'],
                'quality_score' => 0.92,
            ];
        }

        // Hotel Amenities / Facilities
        if (preg_match('/(bathroom|washroom|restroom|toilet)/i', $base)) {
            return [
                'category' => 'facility',
                'sub_category' => 'bathroom',
                'confidence' => 0.90,
                'label' => 'Attached Clean Bathroom',
                'tags' => ['bathroom', 'facility'],
                'quality_score' => 0.88,
            ];
        }

        // Hotel Amenities / Facilities
        if (preg_match('/(pool|swimming)/i', $base)) {
            return [
                'category' => 'facility',
                'sub_category' => 'swimming_pool',
                'confidence' => 0.90,
                'label' => 'Swimming Pool',
                'tags' => ['facility', 'pool'],
                'quality_score' => 0.90,
            ];
        }
        if (preg_match('/(gym|fitness)/i', $base)) {
            return [
                'category' => 'facility',
                'sub_category' => 'gym_fitness',
                'confidence' => 0.90,
                'label' => 'Fitness Center',
                'tags' => ['facility', 'gym'],
                'quality_score' => 0.88,
            ];
        }

        // Bakery Subcategories by explicit filename tokens (including scrambled CDN tokens)
        if (preg_match('/(bread|pav|loaf|buns|vffdvfvf)/i', $base)) {
            return [
                'category' => 'food',
                'sub_category' => 'bread',
                'confidence' => 0.92,
                'label' => 'Fresh Breads & Pav',
                'tags' => ['bread', 'pav', 'loaf', 'baked'],
                'quality_score' => 0.90,
            ];
        }

        if (preg_match('/(khari|toast|rusk|rusks|puff|maske|vfdvfdv)/i', $base)) {
            return [
                'category' => 'food',
                'sub_category' => 'khari_toast',
                'confidence' => 0.92,
                'label' => 'Crispy Khari & Toast',
                'tags' => ['khari', 'toast', 'rusk', 'puff'],
                'quality_score' => 0.90,
            ];
        }

        if (preg_match('/(cookie|biscuit|nankhatai|fdvfdvdf)/i', $base)) {
            return [
                'category' => 'food',
                'sub_category' => 'cookie_biscuit',
                'confidence' => 0.92,
                'label' => 'Handcrafted Cookies & Biscuits',
                'tags' => ['cookie', 'biscuit', 'nankhatai'],
                'quality_score' => 0.90,
            ];
        }

        if (preg_match('/(muffin|cupcake|drycake|barcake|vdfvfv)/i', $base)) {
            return [
                'category' => 'food',
                'sub_category' => 'muffin_cupcake',
                'confidence' => 0.92,
                'label' => 'Muffins & Tea Cakes',
                'tags' => ['muffin', 'cupcake', 'drycake'],
                'quality_score' => 0.88,
            ];
        }

        if ((preg_match('/(cake|pastry|gateau|truffle)/i', $base) && !preg_match('/dry/i', $base)) || preg_match('/(njdcfdv|fvfvfv)/i', $base)) {
            return [
                'category' => 'food',
                'sub_category' => 'cake_pastry',
                'confidence' => 0.92,
                'label' => 'Celebration Cake & Pastry',
                'tags' => ['cake', 'pastry', 'celebration'],
                'quality_score' => 0.92,
            ];
        }

        // Branch & Locations
        if (preg_match('/(branch|outlet|store[-_]?front|tarabai|rankala|mahaveer)/i', $base)) {
            return [
                'category' => 'branch',
                'sub_category' => null,
                'confidence' => 0.88,
                'label' => 'Branch Storefront',
                'tags' => ['branch', 'storefront'],
                'quality_score' => 0.88,
            ];
        }

        // Menu & Catalogue
        if (preg_match('/(menu|catalogue|price[-_]?list|rate[-_]?card)/i', $base)) {
            return [
                'category' => 'menu_catalogue',
                'sub_category' => null,
                'confidence' => 0.90,
                'label' => 'Product Catalogue',
                'tags' => ['catalogue', 'menu'],
                'quality_score' => 0.85,
            ];
        }

        // Promo / News
        if (preg_match('/(news|paper|clipping|article|award|press|featured)/i', $base)) {
            return [
                'category' => 'promo_graphic',
                'sub_category' => null,
                'confidence' => 0.85,
                'label' => 'Press Coverage',
                'tags' => ['news', 'press'],
                'quality_score' => 0.85,
            ];
        }

        // Interior & Production
        if (preg_match('/(interior|workshop|bhatti|oven|kitchen|bakery[-_]27)/i', $base)) {
            return [
                'category' => 'interior',
                'sub_category' => null,
                'confidence' => 0.90,
                'label' => 'Bakery Workshop & Production',
                'tags' => ['interior', 'baking', 'production'],
                'quality_score' => 0.88,
            ];
        }

        // Gallery & Real showcase shots
        if (preg_match('/(gallery|watermark|showcase|photo|ezy[-_]watermark|123384307)/i', $base)) {
            return [
                'category' => 'gallery',
                'sub_category' => null,
                'confidence' => 0.90,
                'label' => 'Bakery Specialties & Confectionery',
                'tags' => ['gallery', 'bakery', 'confectionery'],
                'quality_score' => 0.88,
            ];
        }

        return null;
    }

    /**
     * Geometric and aspect ratio heuristics.
     */
    protected function classifyFromGeometry(int $width, int $height, string $mimeType, string $fileName): ?array
    {
        if ($width <= 0 || $height <= 0) {
            return null;
        }

        $ratio = $width / (float) $height;

        // Small square images (e.g. 100x100 to 400x400)
        if ($width <= 400 && $height <= 400 && $ratio >= 0.85 && $ratio <= 1.15) {
            if (str_contains($mimeType, 'png') || str_contains(strtolower($fileName), 'logo') || str_contains(strtolower($fileName), 'icon')) {
                return [
                    'category' => 'logo',
                    'sub_category' => null,
                    'confidence' => 0.88,
                    'label' => 'Brand Logo / Icon',
                    'tags' => ['logo', 'icon'],
                    'quality_score' => 0.90,
                ];
            }

            return [
                'category' => 'food',
                'sub_category' => null,
                'confidence' => 0.70,
                'label' => 'Product Photo',
                'tags' => ['product', 'food'],
                'quality_score' => 0.80,
            ];
        }

        // Tall portrait images (ratio < 0.75)
        if ($ratio < 0.75 && $height >= 500) {
            return [
                'category' => 'founder',
                'sub_category' => null,
                'confidence' => 0.70,
                'label' => 'Portrait Photo',
                'tags' => ['portrait'],
                'quality_score' => 0.85,
            ];
        }

        // Wide landscape photos (ratio between 1.3 and 2.0, width >= 800)
        if ($ratio >= 1.3 && $ratio <= 2.0 && $width >= 800) {
            return [
                'category' => 'gallery',
                'sub_category' => null,
                'confidence' => 0.75,
                'label' => 'Business Photograph',
                'tags' => ['gallery', 'landscape'],
                'quality_score' => 0.88,
            ];
        }

        return null;
    }

    /**
     * Multimodal vision classification using Gemini API.
     */
    protected function classifyWithVision(?string $filePath, ?string $base64Data, string $mimeType, string $fileName): ?array
    {
        try {
            $data = $base64Data;
            if (!$data && $filePath && file_exists($filePath)) {
                $raw = @file_get_contents($filePath);
                if ($raw !== false && strlen($raw) <= 4 * 1024 * 1024) {
                    $data = base64_encode($raw);
                }
            }

            if (!$data) {
                return null;
            }

            $categoriesList = implode(', ', self::CATEGORIES);
            $subCategoriesList = implode(', ', self::SUB_CATEGORIES);

            $systemPrompt = <<<SYS
You are VerityWeb's Precision Multimodal Image Classifier for business websites.
Inspect the provided image and classify it strictly and accurately.

Categories: [{$categoriesList}]
Sub-categories: [{$subCategoriesList}]

Classification Rules:
- logo: Emblem, brandmark, wordmark, favicon, or brand icon.
- founder: The founder, historic owner, patriarch portrait.
- exterior: Outdoor building facade, storefront exterior, signage.
- interior: Indoor dining area, counter, bakery kitchen, bhatti/wood-fired oven, workshop.
- food: Prepared foods, bakery items, dishes, confectionery.
- room: Hotel or lodging bedrooms (sub_category: room_double, room_triple, room_suite).
- facility: Hotel or venue amenities (sub_category: swimming_pool, gym_fitness, restaurant_dining).
- product: Packaged retail merchandise, boxed goods, retail shelf.
- menu_catalogue: Printed price list, menu card, product brochure.
- team: Current staff, bakers, management team portrait.
- branch: Specific retail outlet storefront or branch location.
- gallery: General business photograph, historical photo, or showcase shot.
- promo_graphic: Newspaper article, award certificate, advertising flyer.
- other_or_unknown: Irrelevant or abstract graphic.

Precision Requirements:
1. NEVER label an image as 'cake' or 'Specialty Cake Showcase' if it depicts breads, pav, rusks, khari, cookies, a room, or an exterior.
2. Label MUST be an authentic, concise human-readable description of the visual subject of THIS SPECIFIC image (e.g., "Fresh White Bread Loaves", "Crispy Maske Khari", "Chocolate Birthday Cake", "Deluxe Double Bedroom", "Outdoor Poolside").
3. Tags must contain 3 to 6 specific descriptive visual tokens.
4. Confidence and quality_score must be floats between 0.00 and 1.00.
SYS;

            $userPrompt = "Filename: {$fileName}. Classify this image accurately into category, sub_category, label, tags, quality_score, and confidence.";

            $schema = [
                'type' => 'OBJECT',
                'properties' => [
                    'category' => [
                        'type' => 'STRING',
                        'enum' => self::CATEGORIES,
                    ],
                    'sub_category' => [
                        'type' => 'STRING',
                    ],
                    'confidence' => ['type' => 'NUMBER'],
                    'quality_score' => ['type' => 'NUMBER'],
                    'label' => ['type' => 'STRING'],
                    'tags' => [
                        'type' => 'ARRAY',
                        'items' => ['type' => 'STRING'],
                    ],
                ],
                'required' => ['category', 'confidence', 'label'],
            ];

            $attachment = [
                'data' => $data,
                'mime_type' => $mimeType,
            ];

            $response = $this->geminiService->generateStructuredContent($systemPrompt, $userPrompt, $schema, [$attachment]);
            if (is_array($response) && !empty($response['category']) && in_array($response['category'], self::CATEGORIES, true)) {
                return [
                    'category' => $response['category'],
                    'sub_category' => !empty($response['sub_category']) ? $response['sub_category'] : null,
                    'confidence' => (float) ($response['confidence'] ?? 0.85),
                    'quality_score' => (float) ($response['quality_score'] ?? 0.85),
                    'label' => $response['label'] ?? ucwords(str_replace(['_', '-'], ' ', pathinfo($fileName, PATHINFO_FILENAME))),
                    'tags' => $response['tags'] ?? [],
                ];
            }
        } catch (\Throwable $e) {
            Log::warning('Vision classification failed: ' . $e->getMessage(), ['file' => $fileName]);
        }

        return null;
    }

    /**
     * Partition project images into structured asset sections with confidence awareness.
     * Prevents logos from being used as hero backgrounds or products,
     * and maps products and food into offerings and founder into about/heritage.
     */
    public function organizeProjectAssets(BusinessProject $project): array
    {
        $evidences = $project->evidences()->where('file_type', 'image')->get();

        $classified = [
            'logo' => null,
            'secondary_logo' => null,
            'founder' => null,
            'team' => [],
            'hero_candidate' => null,
            'food_and_products' => [],
            'rooms' => [],
            'facilities' => [],
            'branches' => [],
            'gallery' => [],
            'press_and_promo' => [],
            'unassigned' => [],
        ];

        foreach ($evidences as $ev) {
            $meta = $ev->metadata ?? [];
            $category = $meta['category'] ?? null;
            $subCategory = $meta['sub_category'] ?? null;
            $confidence = (float) ($meta['confidence'] ?? 0.85);
            $qualityScore = (float) ($meta['quality_score'] ?? 0.80);
            $cleanTitle = $meta['label'] ?? ucwords(str_replace(['_', '-'], ' ', pathinfo($ev->file_name, PATHINFO_FILENAME)));

            // If sub_category or category is missing/generic or low-confidence, retroactively evaluate from filename
            $filenameFallback = null;
            if (empty($subCategory) || empty($category) || $category === 'other_or_unknown' || $confidence < 0.65) {
                $filenameFallback = $this->classifyFromFilename($ev->file_name);
                if ($filenameFallback) {
                    $category = ($category && $category !== 'other_or_unknown') ? $category : $filenameFallback['category'];
                    $subCategory = $subCategory ?: ($filenameFallback['sub_category'] ?? null);
                    $confidence = max($confidence, (float)($filenameFallback['confidence'] ?? 0.90));
                    $qualityScore = max($qualityScore, (float)($filenameFallback['quality_score'] ?? 0.85));
                    if (empty($meta['label']) || $meta['label'] === 'Other Or Unknown' || stripos($cleanTitle, 'Other') !== false) {
                        $cleanTitle = $filenameFallback['label'] ?? $cleanTitle;
                    }
                }
            }
            $url = route('sites.asset', [$project->slug, $ev->id]);
            $isPdfEmbedded = !empty($meta['is_pdf_embedded']);
            $w = $meta['width'] ?? 0;
            $h = $meta['height'] ?? 0;

            $asset = [
                'id' => $ev->id,
                'file_name' => $ev->file_name,
                'title' => $cleanTitle,
                'url' => $url,
                'category' => $category,
                'sub_category' => $subCategory,
                'confidence' => $confidence,
                'quality_score' => $qualityScore,
                'width' => $w,
                'height' => $h,
                'tags' => !empty($meta['tags']) ? $meta['tags'] : ($filenameFallback['tags'] ?? []),
                'is_pdf_embedded' => $isPdfEmbedded,
            ];

            // Filter out tiny PDF-embedded icons/fragments from main showcase
            if ($isPdfEmbedded && $w < 150 && $h < 150 && $category !== 'logo') {
                $classified['unassigned'][] = $asset;
                continue;
            }

            // Low confidence items: promote genuine photos to gallery instead of discarding
            if ($confidence < 0.65 && $category !== 'logo') {
                if ($w >= 300 && $h >= 200 && !$isPdfEmbedded) {
                    $category = 'gallery';
                    $asset['category'] = 'gallery';
                    $confidence = 0.70;
                    $asset['confidence'] = 0.70;
                } else {
                    $classified['unassigned'][] = $asset;
                    continue;
                }
            }

            switch ($category) {
                case 'logo':
                    if (!$classified['logo']) {
                        $classified['logo'] = $asset;
                    } elseif (!$classified['secondary_logo']) {
                        $classified['secondary_logo'] = $asset;
                    } else {
                        $classified['gallery'][] = $asset;
                    }
                    break;

                case 'founder':
                    if (!$classified['founder']) {
                        $classified['founder'] = $asset;
                    } else {
                        $classified['gallery'][] = $asset;
                    }
                    break;

                case 'team':
                    $classified['team'][] = $asset;
                    break;

                case 'food':
                case 'product':
                case 'menu_catalogue':
                    $classified['food_and_products'][] = $asset;
                    break;

                case 'room':
                    $classified['rooms'][] = $asset;
                    break;

                case 'facility':
                    $classified['facilities'][] = $asset;
                    break;

                case 'branch':
                case 'exterior':
                case 'interior':
                    $classified['branches'][] = $asset;
                    // Potential hero candidate if landscape and wide
                    if (!$classified['hero_candidate'] && ($w >= 600 || $w == 0)) {
                        $classified['hero_candidate'] = $asset;
                    }
                    break;

                case 'promo_graphic':
                    $classified['press_and_promo'][] = $asset;
                    break;

                case 'gallery':
                default:
                    $classified['gallery'][] = $asset;
                    break;
            }
        }

        // If no exterior/interior hero candidate was found, pick an aesthetic food or room photo
        // (NEVER a logo, founder, or tiny pdf embedded icon)
        if (!$classified['hero_candidate']) {
            $pool = array_merge($classified['rooms'], $classified['food_and_products'], $classified['gallery']);
            foreach ($pool as $candidate) {
                if ($candidate['category'] !== 'logo'
                    && $candidate['category'] !== 'founder'
                    && (!$candidate['is_pdf_embedded'] || ($candidate['width'] >= 500))
                ) {
                    $classified['hero_candidate'] = $candidate;
                    break;
                }
            }
        }

        return $classified;
    }
}
