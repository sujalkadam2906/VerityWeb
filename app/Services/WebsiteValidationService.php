<?php

namespace App\Services;

use App\Models\BusinessProject;
use Illuminate\Support\Str;

class WebsiteValidationService
{
    /**
     * Validate and auto-repair generated or edited website sections.
     *
     * @param array $sectionsData The structured sections data
     * @param BusinessProject $project The associated project for fact verification
     * @return array{is_valid: bool, errors: array<string>, repairs_applied: array<string>, data: array}
     */
    public function validateAndRepair(array $sectionsData, BusinessProject $project): array
    {
        $repairs = [];
        $errors = [];
        $data = $sectionsData;

        // 1. Business Name & Brand Identity Check
        if (empty($data['brand_identity']['business_name']) && empty($data['hero']['heading'])) {
            $data['brand_identity']['business_name'] = $project->name;
            $repairs[] = "Auto-filled missing brand_identity.business_name with project name '{$project->name}'.";
        }

        // 2. Validate Hero Section
        if (isset($data['hero'])) {
            $hero = &$data['hero'];

            // Ensure hero heading is not empty
            if (empty($hero['heading'])) {
                $hero['heading'] = $project->name;
                $repairs[] = "Restored empty hero heading with '{$project->name}'.";
            }

            // Headings must not be full paragraphs (max 120 chars)
            if (isset($hero['heading']) && mb_strlen($hero['heading']) > 120) {
                $original = $hero['heading'];
                $firstSentence = preg_split('/(?<=[.?!])\s+/', $original, 2)[0] ?? $original;
                if (mb_strlen($firstSentence) > 120) {
                    $hero['heading'] = mb_substr($firstSentence, 0, 117) . '...';
                } else {
                    $hero['heading'] = $firstSentence;
                }
                if (empty($hero['description'])) {
                    $hero['description'] = $original;
                }
                $repairs[] = "Truncated hero heading from full paragraph to concise title and moved content to description.";
            }

            // Never let subheadings duplicate heading exactly
            if (!empty($hero['subheading']) && !empty($hero['heading']) && strcasecmp(trim($hero['subheading']), trim($hero['heading'])) === 0) {
                $hero['subheading'] = '';
                $repairs[] = "Cleared duplicate hero subheading identical to heading.";
            }

            // Hero image check: NEVER allow logo or founder as hero background
            if (!empty($hero['image'])) {
                if ($this->isLogoUrl($hero['image'], $data) || $this->isFounderUrl($hero['image'], $data)) {
                    $hero['image'] = $this->findFallbackHeroImage($data);
                    $repairs[] = "Replaced invalid hero background (logo or founder portrait) with a suitable landscape/specialty image.";
                }
            }
        }

        // 3. Validate Story / About Section
        if (isset($data['story'])) {
            $story = &$data['story'];
            if (!empty($story['heading']) && mb_strlen($story['heading']) > 120) {
                $story['heading'] = mb_substr($story['heading'], 0, 117) . '...';
                $repairs[] = "Trimmed excessively long story heading.";
            }
        }

        // 4. Validate Offerings / Products / Menu
        if (isset($data['offerings']) && is_array($data['offerings'])) {
            $cleanedOfferings = [];
            foreach ($data['offerings'] as $idx => $offering) {
                // Must have title or name
                $title = trim($offering['title'] ?? $offering['name'] ?? '');
                if ($title === '') {
                    continue; // drop blank offerings
                }

                // If offering image is a logo, clear it or replace with product image
                if (!empty($offering['image']) && $this->isLogoUrl($offering['image'], $data)) {
                    $offering['image'] = null;
                    $repairs[] = "Removed misplaced logo from offering '{$title}'.";
                }

                $cleanedOfferings[] = $offering;
            }
            $data['offerings'] = $cleanedOfferings;
        }

        // 5. Validate Product Showcase Categories (for bakery / retail layout)
        if (isset($data['product_showcase']) && is_array($data['product_showcase'])) {
            $ps = &$data['product_showcase'];
            if (isset($ps['categories']) && is_array($ps['categories'])) {
                foreach ($ps['categories'] as &$cat) {
                    if (!empty($cat['image_url']) && $this->isLogoUrl($cat['image_url'], $data)) {
                        $cat['image_url'] = null;
                        $repairs[] = "Removed logo from product category '{$cat['category_name']}'.";
                    }
                }
            }
        }

        // 6. Validate Gallery: remove broken, empty, or duplicate images
        if (isset($data['gallery']) && is_array($data['gallery'])) {
            $seenUrls = [];
            $cleanedGallery = [];
            foreach ($data['gallery'] as $item) {
                $url = $item['url'] ?? '';
                if (empty($url) || isset($seenUrls[$url])) {
                    continue; // Skip duplicate or empty
                }
                // Do not put the main site logo into the standard photo gallery if already in header/nav
                if ($this->isLogoUrl($url, $data) && count($data['gallery']) > 3) {
                    continue;
                }
                $seenUrls[$url] = true;
                $cleanedGallery[] = $item;
            }
            $data['gallery'] = $cleanedGallery;
        }

        // 7. Strip unsupported claims & artificial verification badges
        $data = $this->stripUnsupportedClaims($data, $repairs);

        // 8. Contact & Branch validation
        if (isset($data['contact'])) {
            // Address duplicated check
            if (!empty($data['contact']['address'])) {
                $addr = $data['contact']['address'];
                $halves = explode(',', $addr);
                if (count($halves) >= 4) {
                    // Check for repeated comma sequences
                    $trimmedParts = array_map('trim', $halves);
                    $uniqueParts = array_unique($trimmedParts);
                    if (count($uniqueParts) < count($trimmedParts)) {
                        $data['contact']['address'] = implode(', ', $uniqueParts);
                        $repairs[] = "Deduplicated repeated address fragments in contact section.";
                    }
                }
            }
        }

        return [
            'is_valid' => count($errors) === 0,
            'errors' => $errors,
            'repairs_applied' => $repairs,
            'data' => $data,
        ];
    }

    /**
     * Check if a URL belongs to the brand logo.
     */
    protected function isLogoUrl(string $url, array $data): bool
    {
        $logoUrl = $data['brand_identity']['logo_url'] ?? $data['logo_url'] ?? null;
        if ($logoUrl && $url === $logoUrl) {
            return true;
        }

        // Check if image filename or title has 'logo'
        return (bool) preg_match('/(logo|brand[-_]mark|favicon|cropped[-_]512)/i', $url);
    }

    /**
     * Check if a URL belongs to the founder photo.
     */
    protected function isFounderUrl(string $url, array $data): bool
    {
        $founderUrl = $data['about']['founder_image_url'] ?? $data['story']['founder_image_url'] ?? null;
        if ($founderUrl && $url === $founderUrl) {
            return true;
        }

        return (bool) preg_match('/(founder|patriarch|mahamad)/i', $url);
    }

    /**
     * Find a fallback landscape or product photo for the hero.
     */
    protected function findFallbackHeroImage(array $data): ?string
    {
        // Try gallery items first
        if (!empty($data['gallery']) && is_array($data['gallery'])) {
            foreach ($data['gallery'] as $item) {
                $u = $item['url'] ?? '';
                if ($u && !$this->isLogoUrl($u, $data) && !$this->isFounderUrl($u, $data)) {
                    return $u;
                }
            }
        }

        // Try product showcase
        if (!empty($data['product_showcase']['categories'])) {
            foreach ($data['product_showcase']['categories'] as $c) {
                if (!empty($c['image_url']) && !$this->isLogoUrl($c['image_url'], $data)) {
                    return $c['image_url'];
                }
            }
        }

        return null;
    }

    /**
     * Recursively strip unsupported claims such as "Official Verified Website", "Ground-truth verified", etc.
     */
    protected function stripUnsupportedClaims(array $data, array &$repairs): array
    {
        $bannedPhrases = [
            'Official Verified Website',
            'Ground-truth verified by VerityWeb',
            'Ground-truth verified',
            'Officially verified',
            'Government approved verification',
            '100% verified authentic',
        ];

        array_walk_recursive($data, function (&$val, $key) use ($bannedPhrases, &$repairs) {
            if (is_string($val)) {
                foreach ($bannedPhrases as $phrase) {
                    if (stripos($val, $phrase) !== false) {
                        $val = str_ireplace($phrase, '', $val);
                        $val = trim(preg_replace('/\s+/', ' ', $val), " -,\t\n\r\0\x0B");
                        $repairs[] = "Removed unverified claim phrase '{$phrase}' from '{$key}'.";
                    }
                }
            }
        });

        return $data;
    }
}
