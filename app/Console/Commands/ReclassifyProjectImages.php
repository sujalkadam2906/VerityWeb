<?php

namespace App\Console\Commands;

use App\Models\BusinessEvidence;
use App\Services\ImageClassificationService;
use Illuminate\Console\Command;

class ReclassifyProjectImages extends Command
{
    protected $signature = 'images:reclassify
                            {--project= : Only reclassify a specific project ID}
                            {--force : Also reclassify images that already have a category}
                            {--dry-run : Show what would be changed without saving}';

    protected $description = 'Retroactively reclassify image evidence records that have empty or missing metadata.';

    public function handle(ImageClassificationService $classifier): int
    {
        $query = BusinessEvidence::where('file_type', 'image');

        if ($projectId = $this->option('project')) {
            $query->where('business_project_id', $projectId);
        }

        // Unless --force, only reclassify records with empty/missing category
        if (!$this->option('force')) {
            $query->where(function ($q) {
                $q->whereNull('metadata->category')
                  ->orWhere('metadata->category', '')
                  ->orWhere('metadata->category', 'other_or_unknown');
            });
        }

        $records = $query->get();
        $this->info("Found {$records->count()} image(s) to reclassify.");

        $updated = 0;
        $skipped = 0;

        foreach ($records as $ev) {
            $meta = $ev->metadata ?? [];

            // Try filename-based classification first (fast, deterministic)
            $classification = $classifier->classifyFromFilename($ev->file_name);

            if (!$classification) {
                // No filename match — try geometry or leave as-is
                $this->line("  SKIP [{$ev->id}] {$ev->file_name} — no filename match");
                $skipped++;
                continue;
            }

            $newMeta = array_merge($meta, [
                'category'      => $classification['category'],
                'sub_category'  => $classification['sub_category'] ?? null,
                'confidence'    => $classification['confidence'] ?? 0.90,
                'quality_score' => $classification['quality_score'] ?? 0.85,
                'label'         => $classification['label'] ?? $meta['label'] ?? null,
                'tags'          => $classification['tags'] ?? $meta['tags'] ?? [],
            ]);

            $this->line("  [{$ev->id}] {$ev->file_name} => {$newMeta['category']} / {$newMeta['sub_category']} \"{$newMeta['label']}\"");

            if (!$this->option('dry-run')) {
                $ev->metadata = $newMeta;
                $ev->save();
                $updated++;
            }
        }

        $this->info("Done. Updated: $updated | Skipped: $skipped" . ($this->option('dry-run') ? ' (dry-run)' : '') . ".");

        return self::SUCCESS;
    }
}
