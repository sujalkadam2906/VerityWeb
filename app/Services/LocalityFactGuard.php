<?php

namespace App\Services;

use App\Models\BusinessEvidence;
use App\Models\BusinessFact;
use App\Models\BusinessProject;

/**
 * Deterministic fact-integrity guard for generated website copy.
 *
 * Invariant: every factual claim in generated copy must be traceable back to
 * THIS project's own confirmed facts, or to text extracted from THIS project's
 * own evidence documents.
 *
 * The guard deliberately contains no global blacklist of city names, years,
 * brands or product names. Grounding is computed per project, so a business
 * that genuinely operates in a given city (or was established in a given year)
 * keeps those facts, while a different business cannot claim them.
 *
 * Unsupported claims are removed and reported; supported content is preserved.
 */
class LocalityFactGuard
{
    /**
     * Keys whose values are identifiers (urls, images, slugs, file names).
     * They are never factual prose and are skipped entirely.
     */
    protected const IDENTIFIER_KEY = '/(^id$|_id$|url$|^image$|image|logo|icon|slug|^path$|^file|file_|^href$|^src$|^mime)/i';

    /**
     * Words that may legitimately follow a locality preposition without naming a
     * locality. This is a general English stop-word list, NOT a city/year
     * blacklist: it exists to avoid false positives on marketing copy.
     */
    protected const NON_LOCALITY_STARTERS = [
        'the', 'a', 'an', 'our', 'your', 'my', 'we', 'i', 'you', 'it', 'this', 'that', 'these', 'those',
        'fresh', 'daily', 'same', 'pure', 'custom', 'best', 'top', 'new', 'home', 'main', 'grand',
        'call', 'book', 'learn', 'explore', 'view', 'get', 'order', 'contact', 'visit', 'discover',
        'welcome', 'quality', 'authentic', 'professional', 'trusted', 'dedicated', 'friendly',
        'free', 'master', 'heritage', 'local', 'great', 'excellent', 'world', 'full', 'open',
        'one', 'two', 'three', 'four', 'five', 'all', 'more', 'just', 'also', 'only', 'next',
        'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday',
        'today', 'line', 'board', 'track', 'point', 'hand', 'foot', 'sale', 'fire', 'demand',
        'file', 'page', 'paper', 'record', 'basis', 'average', 'behalf', 'pace', 'course',
    ];

    /**
     * Factual claim families that are never grounded by simple locality checks:
     * awards, certifications, ratings and review-count claims.
     *
     * Each pattern is validated against the project's own text before removal,
     * so a business whose evidence genuinely mentions an award keeps it.
     */
    protected const CLAIM_PATTERNS = [
        'award' => '/\b(?:award[-\s]?winning|award\s+winner|winning\s+the\s+[\w\s]{0,30}?award|[\w\s]{0,25}?award\s+(?:winning|winner))\b/i',
        'certification' => '/\b(?:iso\s*\d{4,}(?:[:\-]\d+)?|government[-\s]?approved|accredited|certification)\b/i',
        'rating' => '/\b(?:rated?\s+#?\d(?:\.\d+)?|top[-\s]?rated|#{1,2}\s*\d(?:\.\d+)?|\d(?:\.\d)?\s*(?:out\s+of\s*5|star(?:s)?\s*(?:rating|review)?))\b/i',
        'review_claim' => '/\b(?:thousands?\s+of\s+(?:happy\s+)?customers|most[-\s]reviewed|best[-\s]selling)\b/i',
    ];

    /**
     * Audit generated sections and strip any claim not grounded in this project.
     *
     * @return array{violations: list<array{type: string, path: string}>, data: array}
     */
    public function audit(array $data, BusinessProject $project): array
    {
        $grounding = $this->buildGrounding($project);
        $violations = [];
        $sanitized = $this->walk($data, null, '', $grounding, $violations);

        return [
            'violations' => $violations,
            'data' => $sanitized,
        ];
    }

    /**
     * Recursively walk the section payload, sanitising scalar strings only.
     *
     * @param array<int, array{type: string, path: string}> $violations
     */
    protected function walk($node, ?string $key, string $path, array $grounding, array &$violations)
    {
        if (is_array($node)) {
            $out = [];
            foreach ($node as $childKey => $childValue) {
                $isStringKey = is_string($childKey);
                $childPath = $path === ''
                    ? ($isStringKey ? $childKey : (string) $childKey)
                    : $path . '.' . ($isStringKey ? $childKey : (string) $childKey);

                $out[$childKey] = $this->walk(
                    $childValue,
                    $isStringKey ? $childKey : null,
                    $childPath,
                    $grounding,
                    $violations
                );
            }

            return $out;
        }

        if (is_string($node)) {
            if ($key !== null && preg_match(self::IDENTIFIER_KEY, $key) === 1) {
                return $node;
            }

            return $this->sanitizeText($node, $grounding, $violations, $path);
        }

        return $node;
    }

    /**
     * @param array<int, array{type: string, path: string}> $violations
     */
    protected function sanitizeText(string $text, array $g, array &$violations, string $path): string
    {
        if ($text === '') {
            return $text;
        }

        // 1. Phone numbers
        $text = preg_replace_callback(
            '/(?<![\w.+-])(?:\+?\d{1,3}[-.\s]?)?\(?\d{2,4}\)?[-.\s]?\d{3,4}[-.\s]?\d{3,4}(?![\w.-])/',
            function (array $m) use ($g, &$violations, $path): string {
                $digits = preg_replace('/\D/', '', $m[0]);
                if (strlen($digits) < 7) {
                    return $m[0];
                }
                if ($this->phoneGrounded($digits, $g['phones'])) {
                    return $m[0];
                }

                $violations[] = ['type' => 'phone', 'path' => $path];

                return '';
            },
            $text
        ) ?? $text;

        // 2. Prices
        $text = preg_replace_callback(
            '/(?:₹|rs\.?|inr|\$|€|£|eur|gbp)\s?\d[\d,]*(?:\.\d{1,2})?/i',
            function (array $m) use ($g, &$violations, $path): string {
                $token = $this->normalizePrice($m[0]);
                if ($token !== '' && in_array($token, $g['prices'], true)) {
                    return $m[0];
                }

                $violations[] = ['type' => 'price', 'path' => $path];

                return '';
            },
            $text
        ) ?? $text;

        // 3. Clock times / opening-hour components
        $text = preg_replace_callback(
            '/\b\d{1,2}(?::\d{2})?\s*(?:a\.?m\.?|p\.?m\.?)\b/i',
            function (array $m) use ($g, &$violations, $path): string {
                $token = $this->normalizeTime($m[0]);
                if ($token !== null && in_array($token, $g['times'], true)) {
                    return $m[0];
                }

                $violations[] = ['type' => 'operating_hours', 'path' => $path];

                return '';
            },
            $text
        ) ?? $text;

        // 4. Establishment / copyright years
        $text = preg_replace_callback(
            '/\b(?:18|19|20)\d{2}\b/',
            function (array $m) use ($g, &$violations, $path): string {
                if (str_contains($g['text'], $m[0])) {
                    return $m[0];
                }

                $violations[] = ['type' => 'establishment_year', 'path' => $path];

                return '';
            },
            $text
        ) ?? $text;

        // 5. Locality / city claims ("in Pune", "near Camp", "serving Vadodara", ...)
        $text = preg_replace_callback(
            '/\b(?:in|on|at|near|from|serving|located\s+in|based\s+in|situated\s+in)\s+'
            . '([A-Z][\w\'’.-]*(?:\s+(?:[A-Z][\w\'’.-]*|&))*)/u',
            function (array $m) use ($g, &$violations, $path): string {
                $candidate = trim($m[1], " \t.,;:!?-'’\"");

                if ($candidate === '' || !preg_match('/\p{L}/u', $candidate)) {
                    return $m[0];
                }

                $first = mb_strtolower((string) preg_split('/\s+/', $candidate)[0]);
                if (in_array($first, self::NON_LOCALITY_STARTERS, true)) {
                    return $m[0];
                }

                if (str_contains($g['lower'], mb_strtolower($candidate))) {
                    return $m[0];
                }

                $violations[] = ['type' => 'locality', 'path' => $path];

                // Remove only the unsupported place name; keep the surrounding prose.
                return str_replace($m[1], '', $m[0]);
            },
            $text
        ) ?? $text;

        // 6. Branch / outlet attribution ("Pune branch", "Kothrud outlet")
        $text = preg_replace_callback(
            '/\b([A-Z][\w\'’.-]*(?:\s+[A-Z][\w\'’.-]*){0,3})\s+(?:branches?|locations?|outlets?|stores?)\b/u',
            function (array $m) use ($g, &$violations, $path): string {
                $candidate = trim($m[1], " \t.,;:!?-'’\"");
                $first = mb_strtolower((string) preg_split('/\s+/', $candidate)[0]);

                if ($candidate === '' || in_array($first, self::NON_LOCALITY_STARTERS, true)) {
                    return $m[0];
                }

                if (str_contains($g['lower'], mb_strtolower($candidate))) {
                    return $m[0];
                }

                $violations[] = ['type' => 'branch', 'path' => $path];

                return str_replace($m[1], '', $m[0]);
            },
            $text
        ) ?? $text;

        // 7. Awards, certifications, ratings and review-count claims
        foreach (self::CLAIM_PATTERNS as $type => $pattern) {
            $text = preg_replace_callback(
                $pattern,
                function (array $m) use ($g, $type, &$violations, $path): string {
                    $needle = preg_replace('/[^0-9a-z]/', '', mb_strtolower($m[0]));
                    if ($needle !== '' && str_contains($g['compact'], $needle)) {
                        return $m[0];
                    }

                    $violations[] = ['type' => $type, 'path' => $path];

                    return '';
                },
                $text
            ) ?? $text;
        }

        return $this->tidy($text);
    }

    /**
     * Clean up artefacts left behind by claim removal without altering meaning.
     */
    protected function tidy(string $text): string
    {
        $text = preg_replace('/\(\s*\)|\[\s*\]/', '', $text) ?? $text;
        $text = preg_replace('/[ \t]{2,}/', ' ', $text) ?? $text;
        $text = preg_replace('/\s+([.,;:!?])/', '$1', $text) ?? $text;

        return trim($text);
    }

    /**
     * @param list<string> $grounding
     */
    protected function phoneGrounded(string $digits, array $grounding): bool
    {
        foreach ($grounding as $token) {
            if ($digits === $token) {
                return true;
            }

            if (strlen($digits) >= 7 && strlen($token) >= 7
                && (str_ends_with($digits, $token) || str_ends_with($token, $digits))) {
                return true;
            }
        }

        return false;
    }

    protected function normalizePrice(string $raw): string
    {
        return preg_replace('/[^0-9.]/', '', $raw) ?? '';
    }

    protected function normalizeTime(string $raw): ?string
    {
        if (!preg_match('/(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?)/i', $raw, $m)) {
            return null;
        }

        $hour = (int) $m[1];
        $minute = (isset($m[2]) && $m[2] !== '') ? (int) $m[2] : 0;
        $period = strtolower(str_replace('.', '', $m[3]));

        if ($period === 'pm' && $hour < 12) {
            $hour += 12;
        }
        if ($period === 'am' && $hour === 12) {
            $hour = 0;
        }

        return sprintf('%02d:%02d', $hour, $minute);
    }

    /**
     * Build the project-specific grounding corpus: intake fields, confirmed
     * facts, and text extracted from this project's own evidence.
     *
     * @return array{text: string, lower: string, compact: string, phones: list<string>, times: list<string>, prices: list<string>}
     */
    protected function buildGrounding(BusinessProject $project): array
    {
        $chunks = [];

        foreach ([$project->name, $project->city, $project->category, $project->address, $project->phone, $project->description] as $value) {
            if (is_string($value) && trim($value) !== '') {
                $chunks[] = $value;
            }
        }

        $factValues = BusinessFact::query()
            ->where('business_project_id', $project->id)
            ->whereIn('status', ['confirmed', 'owner_confirmed'])
            ->pluck('fact_value');

        foreach ($factValues as $value) {
            if (is_string($value) && trim($value) !== '') {
                $chunks[] = $value;
            }
        }

        $evidenceText = BusinessEvidence::query()
            ->where('business_project_id', $project->id)
            ->whereNotNull('extracted_text')
            ->pluck('extracted_text');

        foreach ($evidenceText as $value) {
            if (is_string($value) && trim($value) !== '') {
                $chunks[] = $value;
            }
        }

        $text = implode("\n", $chunks);

        return [
            'text' => $text,
            'lower' => mb_strtolower($text),
            'compact' => preg_replace('/[^0-9a-z]/', '', mb_strtolower($text)) ?? '',
            'phones' => $this->groundingPhones($text),
            'times' => $this->groundingTimes($text),
            'prices' => $this->groundingPrices($text),
        ];
    }

    /**
     * @return list<string>
     */
    protected function groundingPhones(string $text): array
    {
        $tokens = [];

        if (preg_match_all('/\d[\d\s\-().]{4,}\d/', $text, $m)) {
            foreach ($m[0] as $raw) {
                $digits = preg_replace('/\D/', '', $raw);
                if (strlen($digits) >= 7) {
                    $tokens[$digits] = true;
                }
            }
        }

        return array_keys($tokens);
    }

    /**
     * @return list<string>
     */
    protected function groundingTimes(string $text): array
    {
        $tokens = [];

        if (preg_match_all('/\b\d{1,2}(?::\d{2})?\s*(?:a\.?m\.?|p\.?m\.?)\b/i', $text, $m)) {
            foreach ($m[0] as $raw) {
                $normalized = $this->normalizeTime($raw);
                if ($normalized !== null) {
                    $tokens[$normalized] = true;
                }
            }
        }

        return array_keys($tokens);
    }

    /**
     * @return list<string>
     */
    protected function groundingPrices(string $text): array
    {
        $tokens = [];

        if (preg_match_all('/(?:₹|rs\.?|inr|\$|€|£|eur|gbp)\s?\d[\d,]*(?:\.\d{1,2})?/i', $text, $m)) {
            foreach ($m[0] as $raw) {
                $token = $this->normalizePrice($raw);
                if ($token !== '') {
                    $tokens[$token] = true;
                }
            }
        }

        return array_keys($tokens);
    }
}
