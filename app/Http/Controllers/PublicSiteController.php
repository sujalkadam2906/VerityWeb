<?php

namespace App\Http\Controllers;

use App\Models\BusinessProject;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\Response as HttpResponse;

class PublicSiteController extends Controller
{
    public function show(string $slug): Response
    {
        $project = BusinessProject::where('slug', $slug)
            ->where('is_published', true)
            ->firstOrFail();

        $snapshot = $project->published_snapshot;
        $sectionsData = is_array($snapshot) && isset($snapshot['sections_data'])
            ? $snapshot['sections_data']
            : $project->sections_data;
        $themeSettings = is_array($snapshot) && isset($snapshot['theme_settings'])
            ? $snapshot['theme_settings']
            : $project->theme_settings;

        $imageAssets = $project->evidences()
            ->where('file_type', 'image')
            ->get()
            ->map(function ($ev) use ($project) {
                return [
                    'id' => $ev->id,
                    'file_name' => $ev->file_name,
                    'url' => route('sites.asset', [$project->slug, $ev->id]),
                    'category' => $ev->metadata['category'] ?? 'gallery_photo',
                    'page' => $ev->metadata['page'] ?? null,
                    'width' => $ev->metadata['width'] ?? null,
                    'height' => $ev->metadata['height'] ?? null,
                ];
            })
            ->values()
            ->toArray();

        return Inertia::render('Sites/Public', [
            'project' => [
                'id' => $project->id,
                'name' => $project->name,
                'city' => $project->city,
                'category' => $project->category,
                'address' => $project->address,
                'phone' => $project->phone,
                'description' => $project->description,
                'slug' => $project->slug,
                'theme_settings' => $themeSettings,
                'sections_data' => $sectionsData,
                'image_assets' => $imageAssets,
            ],
        ]);
    }

    public function preview(Request $request, string $token): HttpResponse
    {
        $project = BusinessProject::where('preview_token', $token)->firstOrFail();

        $imageAssets = $project->evidences()
            ->where('file_type', 'image')
            ->get()
            ->map(function ($ev) use ($project, $token) {
                return [
                    'id' => $ev->id,
                    'file_name' => $ev->file_name,
                    'url' => route('sites.asset', [$project->slug, $ev->id]) . '?preview_token=' . urlencode($token),
                    'category' => $ev->metadata['category'] ?? 'gallery_photo',
                    'page' => $ev->metadata['page'] ?? null,
                    'width' => $ev->metadata['width'] ?? null,
                    'height' => $ev->metadata['height'] ?? null,
                ];
            })
            ->values()
            ->toArray();

        $sectionsData = $this->appendPreviewTokenToAssets($project->sections_data ?? [], $project->slug, $token);

        return Inertia::render('Sites/Preview', [
            'previewToken' => $token,
            'approvalStatus' => $project->client_approval_status ?? 'pending',
            'feedbackList' => $project->client_feedback ?? [],
            'project' => [
                'id' => $project->id,
                'name' => $project->name,
                'city' => $project->city,
                'category' => $project->category,
                'address' => $project->address,
                'phone' => $project->phone,
                'description' => $project->description,
                'slug' => $project->slug,
                'theme_settings' => $project->theme_settings,
                'sections_data' => $sectionsData,
                'image_assets' => $imageAssets,
            ],
        ])->toResponse($request)->header('X-Robots-Tag', 'noindex, nofollow');
    }

    public function submitFeedback(Request $request, string $token): RedirectResponse
    {
        $project = BusinessProject::where('preview_token', $token)->firstOrFail();

        $validated = $request->validate([
            'author' => ['nullable', 'string', 'max:100'],
            'message' => ['required', 'string', 'max:1000'],
        ]);

        $feedback = $project->client_feedback ?? [];
        $feedback[] = [
            'id' => uniqid('fb_'),
            'author' => trim($validated['author'] ?? '') ?: 'Client',
            'message' => trim($validated['message']),
            'status' => 'changes_requested',
            'created_at' => now()->toIso8601String(),
        ];

        $project->client_feedback = $feedback;
        $project->client_approval_status = 'changes_requested';
        $project->save();

        return back()->with('success', 'Revision request submitted to your agency.');
    }

    public function approvePreview(Request $request, string $token): RedirectResponse
    {
        $project = BusinessProject::where('preview_token', $token)->firstOrFail();

        $validated = $request->validate([
            'author' => ['nullable', 'string', 'max:100'],
        ]);

        $feedback = $project->client_feedback ?? [];
        $feedback[] = [
            'id' => uniqid('fb_'),
            'author' => trim($validated['author'] ?? '') ?: 'Client',
            'message' => 'Approved final website for publishing.',
            'status' => 'approved',
            'created_at' => now()->toIso8601String(),
        ];

        $project->client_feedback = $feedback;
        $project->client_approval_status = 'approved';
        $project->save();

        return back()->with('success', 'Website approved! Your agency can now publish it live.');
    }

    public function asset(Request $request, string $slug, int $evidenceId): BinaryFileResponse
    {
        $project = BusinessProject::where('slug', $slug)->firstOrFail();

        // Allow access if published, owner is authenticated, or valid preview_token is presented
        if (!$project->is_published) {
            $user = auth()->user();
            $reqToken = (string) $request->query('preview_token', '');
            $hasValidPreview = !empty($project->preview_token)
                && $reqToken !== ''
                && hash_equals($project->preview_token, $reqToken);

            if ((!$user || $user->id !== $project->user_id) && !$hasValidPreview) {
                abort(404, 'Project is not published.');
            }
        }

        $evidence = $project->evidences()
            ->where('id', $evidenceId)
            ->where('file_type', 'image')
            ->firstOrFail();

        $fullPath = Storage::disk('local')->path($evidence->file_path);
        if (!file_exists($fullPath)) {
            $metadata = $evidence->metadata ?? [];
            if (!empty($metadata['base64_data'])) {
                $dir = dirname($fullPath);
                if (!is_dir($dir)) {
                    mkdir($dir, 0755, true);
                }
                file_put_contents($fullPath, base64_decode($metadata['base64_data']));
            } else {
                abort(404, 'Asset not found on disk.');
            }
        }

        return response()->file($fullPath, [
            'Content-Type' => $evidence->mime_type ?: 'image/jpeg',
            'Cache-Control' => $project->is_published ? 'public, max-age=86400' : 'private, no-store',
        ]);
    }

    /**
     * Append ?preview_token=... to internal asset URLs in draft sections_data so
     * unauthenticated clients with the secret preview link can view draft photos.
     */
    protected function appendPreviewTokenToAssets(array $data, string $slug, string $token): array
    {
        $encoded = urlencode($token);
        array_walk_recursive($data, static function (&$value) use ($slug, $encoded): void {
            if (is_string($value) && str_contains($value, "/sites/{$slug}/assets/") && !str_contains($value, 'preview_token=')) {
                $value .= (str_contains($value, '?') ? '&' : '?') . "preview_token={$encoded}";
            }
        });

        return $data;
    }
}
