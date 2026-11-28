<?php

namespace App\Http\Controllers;

use App\Models\BusinessEvidence;
use App\Models\BusinessProject;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class PublicSiteController extends Controller
{
    public function show(string $slug): Response
    {
        $project = BusinessProject::where('slug', $slug)
            ->where('is_published', true)
            ->firstOrFail();

        // Load project image assets for public display
        $imageAssets = $project->evidences()
            ->where('file_type', 'image')
            ->get()
            ->map(function ($ev) use ($project) {
                return [
                    'id' => $ev->id,
                    'file_name' => $ev->file_name,
                    'url' => route('sites.asset', [$project->slug, $ev->id]),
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
                'theme_settings' => $project->theme_settings,
                'sections_data' => $project->sections_data,
                'image_assets' => $imageAssets,
            ],
        ]);
    }

    public function asset(string $slug, int $evidenceId): BinaryFileResponse
    {
        $project = BusinessProject::where('slug', $slug)
            ->where('is_published', true)
            ->firstOrFail();

        $evidence = $project->evidences()
            ->where('id', $evidenceId)
            ->where('file_type', 'image')
            ->firstOrFail();

        $fullPath = Storage::disk('local')->path($evidence->file_path);
        if (!file_exists($fullPath)) {
            abort(404, 'Asset not found on disk.');
        }

        return response()->file($fullPath, [
            'Content-Type' => $evidence->mime_type ?: 'image/jpeg',
            'Cache-Control' => 'public, max-age=86400',
        ]);
    }
}
