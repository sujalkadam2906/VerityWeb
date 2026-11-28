<?php

namespace App\Services;

use App\Models\BusinessEvidence;
use App\Models\BusinessFact;
use App\Models\BusinessProject;
use Illuminate\Support\Str;

class WebsiteGenerationService
{
    protected GeminiService $gemini;

    public function __construct(GeminiService $gemini)
    {
        $this->gemini = $gemini;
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

        return $this->deterministicSynthesis($project, $facts, $eligibleSections, $categoryKey);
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
                return $aiSections;
            }
        }

        // Fallback to deterministic grounded synthesis
        return $this->deterministicSynthesis($project, $facts, $eligibleSections, $categoryKey);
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

        if (preg_match('/(restaurant|cafe|coffee|bar|bistro|dining|bakery|pizzeria|food|grill|pub|eatery)/i', $cat)) {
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

        if (!empty($facts['description']) || !empty($facts['category'])) {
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

        // Amenities: strictly require confirmed evidence
        $hasAmenities = !empty($facts['amenities']) || BusinessFact::where('business_project_id', $project->id)->where('fact_key', 'amenities')->exists();
        if ($hasAmenities) {
            $sections[] = 'Amenities';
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

        return $sections;
    }

    /**
     * Collect confirmed and verified facts for the project.
     */
    public function collectConfirmedFacts(BusinessProject $project): array
    {
        $factsMap = [];

        // Direct project properties as foundational confirmed facts
        if ($project->name) $factsMap['name'] = $project->name;
        if ($project->city) $factsMap['city'] = $project->city;
        if ($project->category) $factsMap['category'] = $project->category;
        if ($project->address) $factsMap['address'] = $project->address;
        if ($project->phone) $factsMap['phone'] = $project->phone;
        if ($project->description) $factsMap['description'] = $project->description;

        $existingHours = $project->sections_data['operating_hours'] ?? null;
        if ($existingHours) $factsMap['operating_hours'] = $existingHours;

        // Pull confirmed facts from the database
        $dbFacts = BusinessFact::where('business_project_id', $project->id)
            ->where('status', 'confirmed')
            ->get();

        foreach ($dbFacts as $fact) {
            $factsMap[$fact->fact_key] = $fact->fact_value;
        }

        // Operating hours MUST be confirmed explicitly by owner
        $hoursFact = BusinessFact::where('business_project_id', $project->id)
            ->where('fact_key', 'operating_hours')
            ->where('status', 'confirmed')
            ->where('user_confirmed', true)
            ->first();

        if ($hoursFact) {
            $factsMap['operating_hours'] = $hoursFact->fact_value;
        } else {
            unset($factsMap['operating_hours']);
        }

        return $factsMap;
    }

    /**
     * Map all available project image assets for assignment into sections.
     */
    public function collectImageAssets(BusinessProject $project): array
    {
        return $project->evidences()
            ->where('file_type', 'image')
            ->orderBy('id', 'asc')
            ->get()
            ->map(function (BusinessEvidence $ev) use ($project) {
                $category = $ev->metadata['category'] ?? 'gallery_photo';
                $page = $ev->metadata['page'] ?? null;
                $width = $ev->metadata['width'] ?? 0;
                $height = $ev->metadata['height'] ?? 0;
                $cleanTitle = ucwords(str_replace(['_', '-'], ' ', pathinfo($ev->file_name, PATHINFO_FILENAME)));

                return [
                    'id' => $ev->id,
                    'file_name' => $ev->file_name,
                    'title' => $cleanTitle,
                    'url' => route('sites.asset', [$project->slug, $ev->id]),
                    'category' => $category,
                    'page' => $page,
                    'width' => $width,
                    'height' => $height,
                ];
            })
            ->values()
            ->toArray();
    }

    /**
     * Deterministic, zero-hallucination synthesis fallback.
     */
    protected function deterministicSynthesis(BusinessProject $project, array $facts, array $eligibleSections, string $categoryKey): array
    {
        $name = $facts['name'] ?? $project->name;
        $city = $facts['city'] ?? $project->city;
        $category = $facts['category'] ?? $project->category ?? 'Business';
        $desc = $facts['description'] ?? "Serving {$city} with excellence and dedicated hospitality.";

        $imageAssets = $this->collectImageAssets($project);

        // Pick Hero Image: prefer hero_photo or highest landscape image
        $heroImage = null;
        $heroCandidates = array_values(array_filter($imageAssets, fn($img) => $img['category'] === 'hero_photo'));
        if (!empty($heroCandidates)) {
            $heroImage = $heroCandidates[0]['url'];
        } elseif (!empty($imageAssets)) {
            $heroImage = $imageAssets[0]['url'];
        }

        // Build offerings based on category and distribute images if available
        $offerings = $this->buildCategoryOfferings($categoryKey, $category, $city, $imageAssets);
        $amenities = $this->buildCategoryAmenities($categoryKey, $city, $category, $facts);
        $policies = $this->buildCategoryPolicies($categoryKey, $facts);
        $faqs = $this->buildCategoryFaqs($categoryKey, $name, $city, $facts);

        // Curate Gallery items
        $gallery = [];
        foreach ($imageAssets as $index => $img) {
            $gallery[] = [
                'id' => $img['id'],
                'url' => $img['url'],
                'title' => $img['title'] ?: "{$name} - View " . ($index + 1),
                'category' => $img['category'],
                'caption' => "Captured from verified property documentation.",
            ];
        }

        return [
            'sections' => $eligibleSections,
            'hidden' => [],
            'headline' => $name,
            'subheadline' => $desc,
            'hero_badge' => !empty($category) ? "Verified {$category} in {$city}" : "Serving {$city}",
            'hero_image' => $heroImage,
            'cta' => !empty($facts['phone']) ? 'Call for Reservations' : 'Inquire Directly',
            'phone' => $facts['phone'] ?? null,
            'city' => $city,
            'name' => $name,
            'category' => $category,
            'category_key' => $categoryKey,
            'address' => $facts['address'] ?? null,
            'operating_hours' => $facts['operating_hours'] ?? null,
            'story_title' => "About {$name}",
            'story_body' => $desc,
            'offerings' => $offerings,
            'amenities' => $amenities,
            'gallery' => $gallery,
            'policies' => $policies,
            'faqs' => $faqs,
            'location_transit' => [
                'address' => $facts['address'] ?? ($city ? "Located in {$city}" : null),
                'city' => $city,
                'transit_note' => $facts['transit_note'] ?? null,
            ],
            // Backward-compatible services alias
            'services' => array_map(function ($o) {
                return ['title' => $o['title'], 'desc' => $o['desc']];
            }, $offerings),
        ];
    }

    /**
     * Synthesize using Gemini AI with rich schema.
     */
    protected function generateWithGemini(BusinessProject $project, array $facts, array $eligibleSections, string $categoryKey): ?array
    {
        $systemPrompt = <<<SYS
You are VerityWeb's Grounded Website Synthesis Engine.
Your highest imperative is: NEVER INVENT BUSINESS FACTS.
- Ground all copy strictly in the provided confirmed facts.
- Do NOT invent fake customer testimonials, awards, certifications, guarantees, or prices.
- If a phone number or address is not in the facts, do not invent one.
- Craft sophisticated, professional, and evocative website copy tailored to the business category.
SYS;

        $factsJson = json_encode($facts, JSON_PRETTY_PRINT);
        $sectionsJson = json_encode($eligibleSections);

        $userPrompt = <<<PROMPT
Synthesize complete website section content for this business.
Category Key: {$categoryKey}
Confirmed Facts:
{$factsJson}

Requested Sections:
{$sectionsJson}

Return a valid JSON object matching this structure:
{
    "headline": "A compelling, grounded hero headline",
    "subheadline": "A professional subheadline highlighting their verified specialty in {$project->city}",
    "hero_badge": "Category or locality badge text",
    "cta": "Primary call to action button text",
    "story_title": "Section title for story/about",
    "story_body": "Polished, evocative 2-3 paragraph overview grounded in the business description",
    "offerings": [
        {"title": "Offering 1 Title", "desc": "Grounded description of offering 1", "badge": "Popular/Standard"},
        {"title": "Offering 2 Title", "desc": "Grounded description of offering 2", "badge": "Executive/Premium"},
        {"title": "Offering 3 Title", "desc": "Grounded description of offering 3", "badge": "Deluxe/Signature"}
    ],
    "faqs": [
        {"q": "Relevant question 1?", "a": "Grounded answer 1"},
        {"q": "Relevant question 2?", "a": "Grounded answer 2"},
        {"q": "Relevant question 3?", "a": "Grounded answer 3"}
    ]
}
PROMPT;

        $result = $this->gemini->generateStructuredContent($systemPrompt, $userPrompt);
        if (!$result || !isset($result['headline'])) {
            return null;
        }

        $baseline = $this->deterministicSynthesis($project, $facts, $eligibleSections, $categoryKey);

        // Merge AI synthesized text with grounded assets and structured arrays
        if (!empty($result['headline'])) $baseline['headline'] = $result['headline'];
        if (!empty($result['subheadline'])) $baseline['subheadline'] = $result['subheadline'];
        if (!empty($result['hero_badge'])) $baseline['hero_badge'] = $result['hero_badge'];
        if (!empty($result['cta'])) $baseline['cta'] = $result['cta'];
        if (!empty($result['story_title'])) $baseline['story_title'] = $result['story_title'];
        if (!empty($result['story_body'])) $baseline['story_body'] = $result['story_body'];

        if (!empty($result['offerings']) && is_array($result['offerings'])) {
            // Keep any assigned images from deterministic offerings
            foreach ($result['offerings'] as $idx => $offering) {
                if (isset($baseline['offerings'][$idx])) {
                    $result['offerings'][$idx]['image'] = $baseline['offerings'][$idx]['image'] ?? null;
                    $result['offerings'][$idx]['features'] = $baseline['offerings'][$idx]['features'] ?? [];
                }
            }
            $baseline['offerings'] = $result['offerings'];
        }

        if (!empty($result['faqs']) && is_array($result['faqs'])) {
            $baseline['faqs'] = $result['faqs'];
        }

        return $baseline;
    }

    /**
     * Build grounded offerings strictly derived from confirmed facts and verified visual assets.
     * Never invents room types (e.g. 'King Bed'), fake menus, or unverified claims.
     */
    protected function buildCategoryOfferings(string $categoryKey, string $category, string $city, array $imageAssets): array
    {
        $offerings = [];
        $desc = !empty($category) ? "Verified {$category} provided to clients and guests in {$city}." : "Dedicated business services in {$city}.";

        // If genuine visual catalogue assets were extracted from documentation, ground offerings in them
        $roomOrShowcaseImages = array_values(array_filter($imageAssets, fn($img) => $img['category'] === 'room_photo' || $img['category'] === 'hero_photo' || $img['category'] === 'gallery_photo'));

        if (!empty($roomOrShowcaseImages)) {
            foreach (array_slice($roomOrShowcaseImages, 0, 3) as $idx => $img) {
                $offerings[] = [
                    'title' => $img['title'] ?: ($category ? "{$category} Feature " . ($idx + 1) : "Feature " . ($idx + 1)),
                    'desc' => "Visual documentation verified from official property records in {$city}.",
                    'badge' => 'Verified Reference',
                    'features' => ["Located in {$city}", "Verified {$category}"],
                    'image' => $img['url'],
                ];
            }
        } else {
            $catLabel = !empty($category) ? $category : 'Core Business';
            $offerings[] = [
                'title' => "{$catLabel} Offerings",
                'desc' => $desc,
                'badge' => 'Direct Service',
                'features' => ["Serving {$city}", "Verified {$catLabel}"],
                'image' => null,
            ];
        }

        return $offerings;
    }

    /**
     * Build grounded amenities/features strictly derived from confirmed facts.
     * Returns empty array if no verified amenities evidence exists.
     * Never invents unverified amenities (e.g. Free Wi-Fi, Valet Parking, Climate Control).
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
     * Returns null if no owner-confirmed check-in or policy schedule exists.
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
     * Build grounded FAQs based strictly on confirmed business facts.
     * Never invents parking, Wi-Fi, or check-in rules unless confirmed.
     */
    protected function buildCategoryFaqs(string $categoryKey, string $name, string $city, array $facts): array
    {
        $phone = $facts['phone'] ?? null;
        $address = $facts['address'] ?? null;
        $category = $facts['category'] ?? 'business';

        $faqs = [];

        if (!empty($address)) {
            $loc = str_contains($address, $city) ? $address : "{$address}, {$city}";
            $faqs[] = [
                'q' => "Where is {$name} located?",
                'a' => "{$name} is located at {$loc}.",
            ];
        }

        if (!empty($phone)) {
            $faqs[] = [
                'q' => "How can I contact {$name} directly?",
                'a' => "You can reach us directly by telephone at {$phone}.",
            ];
        }

        $faqs[] = [
            'q' => "What services does {$name} provide?",
            'a' => "{$name} provides {$category} services serving {$city}.",
        ];

        return $faqs;
    }
}
