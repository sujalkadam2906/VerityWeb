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
        'menu_catalogue',
        'team',
        'branch',
        'gallery',
        'promo_graphic',
        'other_or_unknown',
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
     * @return array{category: string, confidence: float, label: string, tags: array<string>}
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
        // Step 1: Manifest / Context matching (highest deterministic signal)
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
            if ($visionResult && $visionResult['confidence'] >= 0.80) {
                return $visionResult;
            }
        }

        // Step 4: Geometric / aspect ratio & dimensional heuristics
        $geoResult = $this->classifyFromGeometry($width, $height, $mimeType, $fileName);
        if ($geoResult && $geoResult['confidence'] >= 0.80) {
            return $geoResult;
        }

        // Return token/manifest fallback if exists, otherwise other_or_unknown with lower confidence
        if ($tokenResult) {
            return $tokenResult;
        }

        if ($manifestResult) {
            return $manifestResult;
        }

        return [
            'category' => 'other_or_unknown',
            'confidence' => 0.50,
            'label' => ucwords(str_replace(['_', '-'], ' ', pathinfo($fileName, PATHINFO_FILENAME))),
            'tags' => ['unclassified'],
        ];
    }

    /**
     * Check manifest context notes and metadata.
     */
    protected function classifyFromManifestContext(string $fileName, array $context): ?array
    {
        if (empty($context)) {
            return null;
        }

        $notes = strtolower(implode(' ', array_filter([
            $context['description'] ?? '',
            $context['notes'] ?? '',
            $context['title'] ?? '',
            $context['intended_use'] ?? '',
            $context['category'] ?? '',
            $fileName,
        ])));

        if (empty($notes)) {
            return null;
        }

        if (preg_match('/\b(logo|brand mark|identity icon|wordmark|favicon)\b/i', $notes)) {
            return [
                'category' => 'logo',
                'confidence' => 0.98,
                'label' => 'Official Logo',
                'tags' => ['brand', 'logo', 'identity'],
            ];
        }

        if (preg_match('/\b(founder|mahamad|shaikh.*founder|patriarch|founding father)\b/i', $notes)) {
            return [
                'category' => 'founder',
                'confidence' => 0.98,
                'label' => 'Founder Portrait',
                'tags' => ['founder', 'heritage', 'leadership'],
            ];
        }

        if (preg_match('/\b(leadership|director|partner|wahab|dilawar|management|team|staff)\b/i', $notes)) {
            return [
                'category' => 'team',
                'confidence' => 0.95,
                'label' => 'Leadership & Team',
                'tags' => ['team', 'leadership'],
            ];
        }

        if (preg_match('/\b(branch|outlet|tarabai|rankala|mahaveer|storefront|shop front|facade)\b/i', $notes)) {
            return [
                'category' => 'branch',
                'confidence' => 0.92,
                'label' => 'Branch Location',
                'tags' => ['branch', 'location', 'exterior'],
            ];
        }

        if (preg_match('/\b(cake|cakes|bread|breads|muffin|muffins|cupcake|cupcakes|cookie|cookies|khari|toast|rusk|rusks|biscuit|biscuits|pastry|pastries|bake|bakery|food|eatery|confectionery)\b/i', $notes)) {
            return [
                'category' => 'food',
                'confidence' => 0.95,
                'label' => 'Bakery Product',
                'tags' => ['food', 'bakery', 'product'],
            ];
        }

        if (preg_match('/\b(catalogue|menu|price list|rate card)\b/i', $notes)) {
            return [
                'category' => 'menu_catalogue',
                'confidence' => 0.95,
                'label' => 'Menu & Catalogue',
                'tags' => ['menu', 'catalogue'],
            ];
        }

        if (preg_match('/\b(newspaper|clipping|article|coverage|award|certificate|press)\b/i', $notes)) {
            return [
                'category' => 'promo_graphic',
                'confidence' => 0.92,
                'label' => 'News & Press Feature',
                'tags' => ['press', 'feature', 'promo'],
            ];
        }

        return null;
    }

    /**
     * Classify based on file naming patterns.
     */
    protected function classifyFromFilename(string $fileName): ?array
    {
        $base = strtolower(pathinfo($fileName, PATHINFO_FILENAME));

        // Logo detection: logo, icon, favicon, cropped-512
        if (preg_match('/(logo|icon|favicon|brand[-_]mark|cropped[-_]512)/i', $base)) {
            return [
                'category' => 'logo',
                'confidence' => 0.92,
                'label' => 'Brand Logo',
                'tags' => ['logo', 'brand'],
            ];
        }

        // Founder detection
        if (preg_match('/(founder|patriarch|mahamad)/i', $base)) {
            return [
                'category' => 'founder',
                'confidence' => 0.90,
                'label' => 'Founder',
                'tags' => ['founder', 'heritage'],
            ];
        }

        // Leadership / Team
        if (preg_match('/(team|staff|director|leader|dilawar|wahab)/i', $base)) {
            return [
                'category' => 'team',
                'confidence' => 0.88,
                'label' => 'Team & Leadership',
                'tags' => ['team'],
            ];
        }

        // Food & Bakery products
        if (preg_match('/(bread|cake|muffin|cookie|khari|toast|biscuit|pastry|drycake|pastries|cupcake|doughnut|bhatti)/i', $base)) {
            return [
                'category' => 'food',
                'confidence' => 0.90,
                'label' => ucwords(str_replace(['_', '-'], ' ', $base)),
                'tags' => ['food', 'specialty'],
            ];
        }

        // Branch & Locations
        if (preg_match('/(branch|outlet|store[-_]?front|tarabai|rankala|mahaveer)/i', $base)) {
            return [
                'category' => 'branch',
                'confidence' => 0.88,
                'label' => 'Branch Storefront',
                'tags' => ['branch', 'storefront'],
            ];
        }

        // Menu & Catalogue
        if (preg_match('/(menu|catalogue|price[-_]?list|rate[-_]?card)/i', $base)) {
            return [
                'category' => 'menu_catalogue',
                'confidence' => 0.90,
                'label' => 'Product Catalogue',
                'tags' => ['catalogue', 'menu'],
            ];
        }

        // Promo / News
        if (preg_match('/(news|paper|clipping|article|award|press|featured)/i', $base)) {
            return [
                'category' => 'promo_graphic',
                'confidence' => 0.85,
                'label' => 'Press Coverage',
                'tags' => ['news', 'press'],
            ];
        }

        // Watermarked cake or product photos
        if (preg_match('/(ezy[-_]watermark|watermark)/i', $base)) {
            return [
                'category' => 'food',
                'confidence' => 0.85,
                'label' => 'Specialty Cake Showcase',
                'tags' => ['food', 'cake', 'custom-order'],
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
            // If PNG or has 'logo' or 'icon' in name, likely logo
            if (str_contains($mimeType, 'png') || str_contains(strtolower($fileName), 'logo') || str_contains(strtolower($fileName), 'icon')) {
                return [
                    'category' => 'logo',
                    'confidence' => 0.88,
                    'label' => 'Brand Logo / Icon',
                    'tags' => ['logo', 'icon'],
                ];
            }

            // Small square food or category thumbnail
            return [
                'category' => 'food',
                'confidence' => 0.75,
                'label' => 'Category Thumbnail',
                'tags' => ['category-thumbnail', 'food'],
            ];
        }

        // Tall portrait images (ratio < 0.75)
        if ($ratio < 0.75 && $height >= 500) {
            return [
                'category' => 'founder',
                'confidence' => 0.70,
                'label' => 'Portrait Photo',
                'tags' => ['portrait'],
            ];
        }

        // Standard photos (ratio between 1.2 and 1.8)
        if ($ratio >= 1.2 && $ratio <= 1.8 && $width >= 600) {
            return [
                'category' => 'gallery',
                'confidence' => 0.75,
                'label' => 'Business Photo',
                'tags' => ['gallery'],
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
            $systemPrompt = <<<SYS
You are VerityWeb's Precision Image Classifier for business websites.
Categorize the provided business photograph or graphic into EXACTLY ONE of these categories:
[{$categoriesList}]

Rules:
- logo: Business emblem, wordmark, badge, brand symbol, or favicon.
- founder: The founder, original owner, historical patriarch, or historic portrait.
- exterior: Outdoor view of the building, shopfront, facade, or street sign.
- interior: Indoor dining area, counter, bakery kitchen, wood-fired oven, baking trays, workshop.
- food: Prepared baked goods, cakes, bread loaves, cookies, pastries, muffins, khari, savories.
- product: Packaged retail products, branded boxes, containers.
- menu_catalogue: Printed menu, price list, brochure with rates, rate chart.
- team: Current owners, managers, bakers, staff group portrait.
- branch: Specific retail outlet storefront or branch location.
- gallery: General business ambience, historical photo, or showcase shot.
- promo_graphic: Newspaper cutting, award certificate, press article, advertising flyer.
- other_or_unknown: Unclear, abstract, or irrelevant image.

Confidence MUST be a float between 0.00 and 1.00.
Respond strictly with valid JSON.
SYS;

            $userPrompt = "Filename: {$fileName}. Classify this image accurately.";
            $schema = [
                'type' => 'OBJECT',
                'properties' => [
                    'category' => [
                        'type' => 'STRING',
                        'enum' => self::CATEGORIES,
                    ],
                    'confidence' => ['type' => 'NUMBER'],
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
                    'confidence' => (float) ($response['confidence'] ?? 0.85),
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
            'branches' => [],
            'gallery' => [],
            'press_and_promo' => [],
            'unassigned' => [],
        ];

        foreach ($evidences as $ev) {
            $meta = $ev->metadata ?? [];
            $category = $meta['category'] ?? null;
            $confidence = (float) ($meta['confidence'] ?? 0.85);
            $cleanTitle = $meta['label'] ?? ucwords(str_replace(['_', '-'], ' ', pathinfo($ev->file_name, PATHINFO_FILENAME)));
            $url = route('sites.asset', [$project->slug, $ev->id]);

            $asset = [
                'id' => $ev->id,
                'file_name' => $ev->file_name,
                'title' => $cleanTitle,
                'url' => $url,
                'category' => $category,
                'confidence' => $confidence,
                'width' => $meta['width'] ?? 0,
                'height' => $meta['height'] ?? 0,
                'tags' => $meta['tags'] ?? [],
            ];

            // If confidence is low, place in unassigned media library
            if ($confidence < 0.70 && $category !== 'logo') {
                $classified['unassigned'][] = $asset;
                continue;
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

                case 'branch':
                case 'exterior':
                case 'interior':
                    $classified['branches'][] = $asset;
                    // Potential hero candidate if landscape and wide
                    if (!$classified['hero_candidate'] && ($asset['width'] >= 600 || $asset['width'] == 0)) {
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

        // If no exterior/interior hero candidate was found, pick an aesthetic food photo as hero (NEVER a logo or founder)
        if (!$classified['hero_candidate'] && !empty($classified['food_and_products'])) {
            foreach ($classified['food_and_products'] as $prod) {
                if ($prod['category'] !== 'logo' && $prod['category'] !== 'founder') {
                    $classified['hero_candidate'] = $prod;
                    break;
                }
            }
        }

        return $classified;
    }
}
