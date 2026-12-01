<?php

namespace App\Http\Controllers;

use App\Models\BusinessEvidence;
use App\Models\BusinessFact;
use App\Models\BusinessProject;
use App\Services\DocumentProcessingService;
use App\Services\FactExtractionService;
use App\Services\GeminiService;
use App\Services\SourceResearchService;
use App\Services\WebsiteGenerationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class ProjectController extends Controller
{
    public function create(): Response
    {
        return Inertia::render('Projects/Create');
    }

    public function store(
        Request $request,
        DocumentProcessingService $docService,
        SourceResearchService $sourceService,
        FactExtractionService $factService,
        WebsiteGenerationService $generationService
    ): RedirectResponse {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'city' => ['required', 'string', 'max:255'],
            'category' => ['nullable', 'string', 'max:255'],
            'address' => ['nullable', 'string', 'max:500'],
            'phone' => ['nullable', 'string', 'max:50'],
            'description' => ['nullable', 'string', 'max:3000'],
            'onboarding_mode' => ['nullable', 'string', 'in:upload_first,guided_first,hybrid'],
            'profile_data' => ['nullable'],
            'links' => ['nullable', 'array'],
            'links.*' => [
                'nullable',
                'string',
                'max:1000',
                function ($attribute, $value, $fail) use ($sourceService) {
                    if (!empty($value)) {
                        $safety = $sourceService->validateUrlSafety($value);
                        if (!$safety['safe']) {
                            $fail("The link [{$value}] is invalid or unsafe: {$safety['reason']}");
                        }
                    }
                },
            ],
            'files' => ['nullable', 'array'],
            'files.*' => ['nullable', 'file', 'max:10240', 'mimes:pdf,jpg,jpeg,png,webp'],
        ]);

        $onboardingMode = $validated['onboarding_mode'] ?? 'hybrid';
        $profileData = $validated['profile_data'] ?? null;
        if (is_string($profileData)) {
            $profileData = json_decode($profileData, true) ?: null;
        }

        $baseSlug = Str::slug($validated['name']);
        $slug = $baseSlug ?: 'site';
        $counter = 1;
        while (BusinessProject::where('slug', $slug)->exists()) {
            $slug = ($baseSlug ?: 'site') . '-' . $counter;
            $counter++;
        }

        $project = DB::transaction(function () use ($request, $validated, $slug, $onboardingMode, $profileData, $docService, $sourceService, $factService, $generationService) {
            $links = array_values(array_filter($validated['links'] ?? []));

            $project = $request->user()->projects()->create([
                'name' => $validated['name'],
                'city' => $validated['city'],
                'category' => $validated['category'] ?? 'Local business',
                'address' => $validated['address'] ?? null,
                'phone' => $validated['phone'] ?? null,
                'description' => $validated['description'] ?? null,
                'links' => $links,
                'status' => 'needs_review',
                'kind' => 'general',
                'onboarding_mode' => $onboardingMode,
                'profile_data' => $profileData,
                'slug' => $slug,
                'theme_settings' => [
                    'theme' => 'elegant-premium',
                    'color' => '#C5A880',
                    'font' => 'Playfair Display',
                    'spacing' => 48,
                ],
                'sections_data' => null,
            ]);

            // 1. Sync intake baseline facts
            $factService->syncIntakeFacts($project);

            // 2. Sync rich guided/hybrid profile facts if provided
            if (!empty($profileData) && is_array($profileData)) {
                $factService->syncProfileFacts($project, $profileData, $onboardingMode);
            }

            // 3. Process uploaded evidence documents (PDFs, Images) with savepoint isolation
            if ($request->hasFile('files')) {
                foreach ($request->file('files') as $uploadedFile) {
                    if ($uploadedFile && $uploadedFile->isValid()) {
                        try {
                            DB::transaction(function () use ($docService, $factService, $project, $uploadedFile) {
                                $evidence = $docService->processUpload($project, $uploadedFile);
                                $factService->extractFromEvidence($evidence);
                            });
                        } catch (\Throwable $e) {
                            Log::warning('Skipped optional evidence upload due to processing error', [
                                'project_id' => $project->id,
                                'file' => $uploadedFile->getClientOriginalName(),
                                'error' => $e->getMessage(),
                            ]);
                        }
                    }
                }
            }

            // 4. Process online presence links safely with SSRF protection and savepoint isolation
            foreach ($links as $link) {
                if (!empty($link)) {
                    try {
                        DB::transaction(function () use ($sourceService, $factService, $project, $link) {
                            $evidence = $sourceService->researchUrl($project, $link);
                            if ($evidence && $evidence->status === 'processed') {
                                $factService->extractFromEvidence($evidence);
                            }
                        });
                    } catch (\Throwable $e) {
                        Log::warning('Skipped optional online source due to research error', [
                            'project_id' => $project->id,
                            'url' => $link,
                            'error' => $e->getMessage(),
                        ]);
                    }
                }
            }

            // Pre-seed grounded sections deterministically (fast, reliable intake creation)
            $project->sections_data = $generationService->generateBaselineWebsite($project);
            $project->save();

            return $project;
        });

        return redirect()->route('projects.review', $project->id);
    }

    public function editIntake(Request $request, BusinessProject $project): Response
    {
        $this->authorizeOwner($request, $project);

        $existingEvidences = $project->evidences()->get()->map(function ($ev) {
            return [
                'id' => $ev->id,
                'name' => $ev->file_name,
                'type' => $ev->file_type,
                'size' => $ev->file_size,
            ];
        })->toArray();

        return Inertia::render('Projects/Create', [
            'project' => [
                'id' => $project->id,
                'name' => $project->name,
                'city' => $project->city,
                'category' => $project->category === 'Local business' ? '' : ($project->category ?? ''),
                'address' => $project->address ?? '',
                'phone' => $project->phone ?? '',
                'description' => $project->description ?? '',
                'links' => !empty($project->links) ? $project->links : ['', '', ''],
                'status' => $project->status,
                'onboarding_mode' => $project->onboarding_mode ?? 'hybrid',
                'profile_data' => $project->profile_data,
            ],
            'existingFiles' => $existingEvidences,
            'isEditing' => true,
        ]);
    }

    public function saveDraft(
        Request $request,
        DocumentProcessingService $docService,
        FactExtractionService $factService
    ): \Illuminate\Http\JsonResponse {
        $user = $request->user();
        $projectId = $request->input('project_id') ?: $request->input('id');

        $project = null;
        if ($projectId) {
            $project = BusinessProject::where('id', $projectId)
                ->where('user_id', $user->id)
                ->first();
        }

        $name = trim($request->input('name') ?: '');
        $city = trim($request->input('city') ?: '');
        $onboardingMode = $request->input('onboarding_mode') ?: 'hybrid';
        $rawProfile = $request->input('profile_data');
        $profileData = is_string($rawProfile) ? json_decode($rawProfile, true) : (is_array($rawProfile) ? $rawProfile : null);

        if (!$project) {
            $baseSlug = Str::slug($name ?: 'draft-' . Str::random(6));
            $slug = $baseSlug;
            $counter = 1;
            while (BusinessProject::where('slug', $slug)->exists()) {
                $slug = "{$baseSlug}-{$counter}";
                $counter++;
            }

            $project = BusinessProject::create([
                'user_id' => $user->id,
                'name' => $name ?: 'Untitled Draft',
                'city' => $city ?: 'Unspecified',
                'category' => $request->input('category'),
                'address' => $request->input('address'),
                'phone' => $request->input('phone'),
                'description' => $request->input('description'),
                'links' => array_values(array_filter($request->input('links') ?? [], fn($l) => !empty(trim($l)))),
                'status' => 'draft',
                'kind' => 'general',
                'onboarding_mode' => $onboardingMode,
                'profile_data' => $profileData,
                'slug' => $slug,
                'theme_settings' => [
                    'theme' => 'warm-editorial',
                    'color' => '#8C5E3C',
                    'font' => 'Playfair Display',
                    'spacing' => 48,
                ],
            ]);
        } else {
            $project->fill([
                'name' => $name ?: $project->name,
                'city' => $city ?: $project->city,
                'category' => $request->input('category', $project->category),
                'address' => $request->input('address', $project->address),
                'phone' => $request->input('phone', $project->phone),
                'description' => $request->input('description', $project->description),
                'onboarding_mode' => $onboardingMode,
                'profile_data' => $profileData ?? $project->profile_data,
            ]);

            if ($request->has('links')) {
                $project->links = array_values(array_filter($request->input('links'), fn($l) => !empty(trim($l))));
            }

            $project->save();
        }

        // Process any uploaded files attached to the draft
        if ($request->hasFile('files')) {
            foreach ($request->file('files') as $uploadedFile) {
                if ($uploadedFile && $uploadedFile->isValid()) {
                    try {
                        $evidence = $docService->processUpload($project, $uploadedFile);
                        $factService->extractFromEvidence($evidence);
                    } catch (\Throwable $e) {
                        Log::warning('Draft evidence upload failed: ' . $e->getMessage());
                    }
                }
            }
        }

        // Sync baseline facts
        $factService->syncIntakeFacts($project);

        if (!empty($profileData) && is_array($profileData)) {
            $factService->syncProfileFacts($project, $profileData, $onboardingMode);
        }

        return response()->json([
            'success' => true,
            'project_id' => $project->id,
            'message' => 'Draft saved successfully.',
            'saved_at' => now()->format('H:i:s'),
        ]);
    }

    public function updateIntake(
        Request $request,
        BusinessProject $project,
        DocumentProcessingService $docService,
        SourceResearchService $sourceService,
        FactExtractionService $factService,
        WebsiteGenerationService $generationService
    ): RedirectResponse {
        $this->authorizeOwner($request, $project);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'city' => ['required', 'string', 'max:255'],
            'category' => ['nullable', 'string', 'max:255'],
            'address' => ['nullable', 'string', 'max:500'],
            'phone' => ['nullable', 'string', 'max:50'],
            'description' => ['nullable', 'string', 'max:3000'],
            'onboarding_mode' => ['nullable', 'string', 'in:upload_first,guided_first,hybrid'],
            'profile_data' => ['nullable'],
            'links' => ['nullable', 'array'],
            'links.*' => [
                'nullable',
                'string',
                'max:1000',
                function ($attribute, $value, $fail) use ($sourceService) {
                    if (!empty($value)) {
                        $safety = $sourceService->validateUrlSafety($value);
                        if (!$safety['safe']) {
                            $fail("The link [{$value}] is invalid or unsafe: {$safety['reason']}");
                        }
                    }
                },
            ],
            'files' => ['nullable', 'array'],
            'files.*' => ['nullable', 'file', 'max:10240', 'mimes:pdf,jpg,jpeg,png,webp'],
        ]);

        DB::transaction(function () use ($request, $project, $validated, $docService, $sourceService, $factService, $generationService) {
            $links = array_values(array_filter($validated['links'] ?? []));
            $onboardingMode = $validated['onboarding_mode'] ?? $project->onboarding_mode ?? 'hybrid';
            $rawProfile = $validated['profile_data'] ?? null;
            $profileData = is_string($rawProfile) ? json_decode($rawProfile, true) : (is_array($rawProfile) ? $rawProfile : $project->profile_data);

            $project->update([
                'name' => $validated['name'],
                'city' => $validated['city'],
                'category' => $validated['category'] ?? null,
                'address' => $validated['address'] ?? null,
                'phone' => $validated['phone'] ?? null,
                'description' => $validated['description'] ?? null,
                'onboarding_mode' => $onboardingMode,
                'profile_data' => $profileData,
                'links' => $links,
            ]);

            // Sync intake facts on existing project
            $factService->syncIntakeFacts($project);

            if (!empty($profileData) && is_array($profileData)) {
                $factService->syncProfileFacts($project, $profileData, $onboardingMode);
            }

            // Process any newly uploaded files
            if ($request->hasFile('files')) {
                foreach ($request->file('files') as $uploadedFile) {
                    if ($uploadedFile && $uploadedFile->isValid()) {
                        try {
                            $evidence = $docService->processUpload($project, $uploadedFile);
                            $factService->extractFromEvidence($evidence);
                        } catch (\Throwable $e) {
                            // Non-fatal
                        }
                    }
                }
            }

            // Process any new or updated online presence links
            foreach ($links as $link) {
                if (!empty($link)) {
                    $alreadyFetched = $project->evidences()->where('source_url', $link)->exists();
                    if (!$alreadyFetched) {
                        try {
                            $evidence = $sourceService->researchUrl($project, $link);
                            if ($evidence && $evidence->status === 'processed') {
                                $factService->extractFromEvidence($evidence);
                            }
                        } catch (\Throwable $e) {
                            // Non-fatal
                        }
                    }
                }
            }
        });

        return redirect()->route('projects.review', $project->id);
    }

    public function review(Request $request, BusinessProject $project, FactExtractionService $factService): Response
    {
        $this->authorizeOwner($request, $project);

        $facts = $project->facts()
            ->with(['evidence', 'conflictingFact'])
            ->get()
            ->map(function ($f) {
                return [
                    'id' => $f->id,
                    'type' => $f->fact_type,
                    'key' => $f->fact_key,
                    'value' => $f->fact_value,
                    'source' => $f->source_label,
                    'status' => $f->status,
                    'confidence' => $f->confidence,
                    'conflict_with_id' => $f->conflict_with_id,
                    'conflict_explanation' => $f->conflict_explanation,
                    'user_confirmed' => $f->user_confirmed,
                ];
            });

        $evidences = $project->evidences()
            ->get()
            ->map(function ($e) {
                return [
                    'id' => $e->id,
                    'file_name' => $e->file_name,
                    'file_type' => $e->file_type,
                    'source_url' => $e->source_url,
                    'status' => $e->status,
                    'metadata' => $e->metadata,
                    'has_text' => !empty($e->extracted_text),
                ];
            });

        $hasConflicts = $facts->where('status', 'conflicting')->isNotEmpty();
        $missingAnalysis = $factService->analyzeMissingAndConflicts($project);

        return Inertia::render('Projects/Review', [
            'project' => $project,
            'facts' => $facts,
            'evidences' => $evidences,
            'hasConflicts' => $hasConflicts,
            'missingAnalysis' => $missingAnalysis,
            'profileData' => $project->profile_data,
            'onboardingMode' => $project->onboarding_mode ?? 'hybrid',
        ]);
    }

    public function resolveFact(Request $request, BusinessProject $project, BusinessFact $fact, FactExtractionService $factService): RedirectResponse
    {
        $this->authorizeOwner($request, $project);

        if ($fact->business_project_id !== $project->id) {
            abort(403);
        }

        $validated = $request->validate([
            'action' => ['required', 'in:confirm,reject'],
            'edited_value' => ['nullable', 'string', 'max:500'],
        ]);

        if ($validated['action'] === 'confirm') {
            $factService->resolveConflict($fact, $validated['edited_value'] ?? null);
        } else {
            $fact->status = 'rejected';
            $fact->save();
        }

        return back()->with('success', 'Fact status updated.');
    }

    public function destroyEvidence(Request $request, BusinessProject $project, BusinessEvidence $evidence): RedirectResponse
    {
        $this->authorizeOwner($request, $project);

        if ($evidence->business_project_id !== $project->id) {
            abort(403);
        }

        if ($evidence->file_path && Storage::disk('local')->exists($evidence->file_path)) {
            Storage::disk('local')->delete($evidence->file_path);
        }

        // Delete associated facts extracted specifically from this evidence
        BusinessFact::where('business_evidence_id', $evidence->id)->delete();
        $evidence->delete();

        return back()->with('success', 'Evidence source removed.');
    }

    public function confirmFacts(Request $request, BusinessProject $project, FactExtractionService $factService): RedirectResponse
    {
        $this->authorizeOwner($request, $project);

        $validated = $request->validate([
            'phone' => ['nullable', 'string', 'max:50'],
            'operating_hours' => ['nullable', 'string', 'max:150'],
            'weekend_hours' => ['nullable', 'string', 'max:150'],
            'theme' => ['nullable', 'string', 'max:50'],
            'theme_settings' => ['nullable', 'array'],
        ]);

        if (!empty($validated['theme'])) {
            $settings = $project->theme_settings ?? [];
            $settings['theme'] = $validated['theme'];
            $project->theme_settings = $settings;
        } elseif (!empty($validated['theme_settings'])) {
            $project->theme_settings = $validated['theme_settings'];
        }

        if (!empty($validated['phone'])) {
            $project->phone = $validated['phone'];
            BusinessFact::updateOrCreate(
                ['business_project_id' => $project->id, 'fact_key' => 'phone'],
                [
                    'fact_type' => 'contact',
                    'fact_value' => $validated['phone'],
                    'source_label' => 'Owner Confirmed Phone',
                    'status' => 'confirmed',
                    'confidence' => 1.0,
                    'user_confirmed' => true,
                ]
            );
        }

        $hours = $validated['operating_hours'] ?? $validated['weekend_hours'] ?? null;
        if ($hours) {
            $sections = $project->sections_data ?? [];
            $sections['operating_hours'] = $hours;
            $project->sections_data = $sections;

            BusinessFact::updateOrCreate(
                ['business_project_id' => $project->id, 'fact_key' => 'operating_hours'],
                [
                    'fact_type' => 'schedule',
                    'fact_value' => $hours,
                    'source_label' => 'Owner Confirmed Schedule',
                    'status' => 'confirmed',
                    'confidence' => 1.0,
                    'user_confirmed' => true,
                ]
            );
        }

        $project->status = 'ready_to_edit';
        $project->save();

        return redirect()->route('projects.generation', $project->id);
    }

    public function generation(Request $request, BusinessProject $project): Response
    {
        $this->authorizeOwner($request, $project);

        return Inertia::render('Projects/Generation', [
            'project' => $project,
        ]);
    }

    public function generateSite(Request $request, BusinessProject $project, WebsiteGenerationService $generationService): RedirectResponse
    {
        $this->authorizeOwner($request, $project);

        // Preserve snapshot of existing data so a generation failure never overwrites valid content.
        $previousSectionsData = $project->sections_data;

        try {
            $generated = $generationService->generateWebsite($project);

            // generateWebsite() always returns an array (deterministic fallback when AI fails).
            // An empty or missing 'sections' key indicates a catastrophic internal failure.
            if (empty($generated) || !isset($generated['sections'])) {
                throw new \RuntimeException('Website generation returned unexpected empty result.');
            }

            $project->sections_data = $generated;
            $project->status = 'ready_to_edit';
            $project->save();

            return redirect()->route('projects.editor', $project->id);
        } catch (\Throwable $e) {
            Log::error('Website generation failed for project ' . $project->id . ': ' . $e->getMessage());

            // Restore previous data — never leave the project in a broken state.
            if ($previousSectionsData !== null) {
                $project->sections_data = $previousSectionsData;
                $project->save();
            }

            return back()->withErrors([
                'generation' => 'Website generation failed: ' . $e->getMessage()
                    . ' Your existing project data has been preserved. Please try again.',
            ]);
        }
    }

    public function editor(Request $request, BusinessProject $project): Response
    {
        $this->authorizeOwner($request, $project);

        $imageAssets = $project->evidences()
            ->where('file_type', 'image')
            ->get()
            ->filter(fn ($ev) => ($ev->metadata['is_usable'] ?? true) !== false)
            ->map(function ($ev) use ($project) {
                return [
                    'id' => $ev->id,
                    'file_name' => $ev->file_name,
                    'title' => $ev->metadata['label'] ?? ucwords(str_replace(['_', '-'], ' ', pathinfo($ev->file_name, PATHINFO_FILENAME))),
                    'url' => route('sites.asset', [$project->slug, $ev->id]),
                    'category' => $ev->metadata['category'] ?? 'gallery_photo',
                    'sub_category' => $ev->metadata['sub_category'] ?? null,
                    'quality_score' => $ev->metadata['quality_score'] ?? 0.80,
                    'page' => $ev->metadata['page'] ?? null,
                    'width' => $ev->metadata['width'] ?? null,
                    'height' => $ev->metadata['height'] ?? null,
                    'is_pdf_embedded' => !empty($ev->metadata['is_pdf_embedded']),
                ];
            })
            ->values()
            ->toArray();

        return Inertia::render('Projects/Editor', [
            'project' => $project,
            'image_assets' => $imageAssets,
        ]);
    }

    public function uploadImage(Request $request, BusinessProject $project, DocumentProcessingService $docService): RedirectResponse
    {
        $this->authorizeOwner($request, $project);

        $request->validate([
            'image' => ['required', 'file', 'image', 'max:10240', 'mimes:jpg,jpeg,png,webp'],
            'category' => ['nullable', 'string', 'max:50'],
        ]);

        $uploaded = $request->file('image');
        $evidence = $docService->processUpload($project, $uploaded);

        if ($evidence && !empty($request->input('category'))) {
            $metadata = $evidence->metadata ?? [];
            $metadata['category'] = $request->input('category');
            $evidence->metadata = $metadata;
            $evidence->save();
        }

        return back()->with('success', 'Image uploaded successfully.');
    }

    public function destroyImage(Request $request, BusinessProject $project, BusinessEvidence $evidence): RedirectResponse
    {
        $this->authorizeOwner($request, $project);

        if ($evidence->business_project_id !== $project->id) {
            abort(403);
        }

        if ($evidence->file_path && Storage::disk('local')->exists($evidence->file_path)) {
            Storage::disk('local')->delete($evidence->file_path);
        }
        $evidence->delete();

        return back()->with('success', 'Image removed.');
    }

    public function updateSections(Request $request, BusinessProject $project): RedirectResponse|JsonResponse
    {
        $this->authorizeOwner($request, $project);

        $validated = $request->validate([
            'sections_data' => ['nullable', 'array'],
            'theme_settings' => ['nullable', 'array'],
            'theme' => ['nullable', 'string', 'max:50'],
        ]);

        if (isset($validated['sections_data'])) {
            $project->sections_data = $validated['sections_data'];
        }

        $themeSettings = $project->theme_settings ?? [];
        if (isset($validated['theme_settings'])) {
            $themeSettings = array_merge($themeSettings, $validated['theme_settings']);
        }
        if (!empty($validated['theme'])) {
            $themeSettings['theme'] = $validated['theme'];
        }
        if (isset($validated['theme_settings']) || !empty($validated['theme'])) {
            $project->theme_settings = $themeSettings;
        }

        $project->save();

        if ($request->wantsJson()) {
            return response()->json([
                'success' => true,
                'message' => 'Changes saved.',
                'theme_settings' => $project->theme_settings,
            ]);
        }

        return back()->with('success', 'Changes saved.');
    }

    public function regenerateSection(
        Request $request,
        BusinessProject $project,
        GeminiService $gemini,
        WebsiteGenerationService $generationService
    ): JsonResponse {
        $this->authorizeOwner($request, $project);

        $validated = $request->validate([
            'section_name' => ['required', 'string', 'max:100'],
            'prompt' => ['required', 'string', 'max:500'],
        ]);

        $facts = $generationService->collectConfirmedFacts($project);
        $currentSections = $project->sections_data ?? [];

        $updated = $gemini->regenerateSection(
            $validated['section_name'],
            $currentSections,
            $facts,
            $validated['prompt']
        );

        $project->sections_data = $updated;
        $project->save();

        return response()->json([
            'success' => true,
            'sections_data' => $updated,
            'suggestion' => $updated['headline'] ?? $updated['subheadline'] ?? 'Updated section content.',
        ]);
    }

    public function publish(Request $request, BusinessProject $project): Response
    {
        $this->authorizeOwner($request, $project);

        $hasConfirmedHours = BusinessFact::where('business_project_id', $project->id)
            ->where('fact_key', 'operating_hours')
            ->where('status', 'confirmed')
            ->where('user_confirmed', true)
            ->exists();

        $unresolvedConflictsCount = BusinessFact::where('business_project_id', $project->id)
            ->where('status', 'conflicting')
            ->count();

        $unreviewedFactsCount = BusinessFact::where('business_project_id', $project->id)
            ->where('status', 'needs_review')
            ->count();

        $readiness = [
            'truth_verified' => true,
            'hours_approved' => $hasConfirmedHours,
            'responsive_reviewed' => true,
            'zero_conflicts' => ($unresolvedConflictsCount === 0),
            'unreviewed_count' => $unreviewedFactsCount,
        ];

        return Inertia::render('Projects/Publish', [
            'project' => $project,
            'readiness' => $readiness,
        ]);
    }

    public function publishSite(Request $request, BusinessProject $project): RedirectResponse
    {
        $this->authorizeOwner($request, $project);

        $validated = $request->validate([
            'slug' => ['required', 'string', 'max:150', 'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/'],
        ]);

        $exists = BusinessProject::where('slug', $validated['slug'])
            ->where('id', '!=', $project->id)
            ->exists();

        if ($exists) {
            return back()->withErrors(['slug' => 'This website address is already taken. Please choose another.']);
        }

        $project->slug = $validated['slug'];
        $project->is_published = true;
        $project->status = 'published';
        $project->published_snapshot = [
            'sections_data' => $project->sections_data,
            'theme_settings' => $project->theme_settings,
        ];
        $project->published_at = now();
        $project->save();

        return redirect()->route('projects.publish', $project->id)->with('success', 'Website published successfully!');
    }

    public function generatePreviewLink(Request $request, BusinessProject $project): RedirectResponse
    {
        $this->authorizeOwner($request, $project);

        $forceNew = (bool) $request->input('regenerate', false);
        if (empty($project->preview_token) || $forceNew) {
            $project->preview_token = Str::random(40);
            if ($forceNew) {
                $project->client_approval_status = 'pending';
            }
            $project->save();
        }

        return back()->with('success', 'Client preview link ready.');
    }

    public function updateDeliveryMeta(Request $request, BusinessProject $project): RedirectResponse
    {
        $this->authorizeOwner($request, $project);

        $validated = $request->validate([
            'package_tier' => ['nullable', 'string', 'in:starter,business,premium'],
            'maintenance_status' => ['nullable', 'string', 'in:none,active,paused'],
        ]);

        if (array_key_exists('package_tier', $validated)) {
            $project->package_tier = $validated['package_tier'];
        }
        if (array_key_exists('maintenance_status', $validated)) {
            $project->maintenance_status = $validated['maintenance_status'] ?? 'none';
        }
        $project->save();

        return back()->with('success', 'Delivery details updated.');
    }

    public function unpublishSite(Request $request, BusinessProject $project): RedirectResponse
    {
        $this->authorizeOwner($request, $project);

        $project->is_published = false;
        $project->status = 'ready_to_edit';
        $project->save();

        return back()->with('success', 'Website unpublished.');
    }

    public function duplicate(Request $request, BusinessProject $project): RedirectResponse
    {
        $this->authorizeOwner($request, $project);

        $clone = $project->replicate();
        $clone->name = $project->name . ' (Copy)';
        $clone->status = 'draft';
        $clone->slug = Str::slug($clone->name) . '-' . Str::random(4);
        $clone->is_published = false;
        $clone->save();

        return redirect()->route('dashboard')->with('success', 'Project duplicated.');
    }

    public function destroy(Request $request, BusinessProject $project): RedirectResponse
    {
        $this->authorizeOwner($request, $project);

        $project->delete();

        return redirect()->route('dashboard')->with('success', 'Project deleted.');
    }

    protected function authorizeOwner(Request $request, BusinessProject $project): void
    {
        if ($project->user_id !== $request->user()->id) {
            abort(403, 'Unauthorized access to project.');
        }
    }
}
