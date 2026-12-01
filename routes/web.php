<?php

use App\Http\Controllers\DashboardController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\ProjectController;
use App\Http\Controllers\PublicSiteController;
use Inertia\Inertia;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    if (auth()->check()) {
        return redirect()->route('dashboard');
    }

    return Inertia::render('Welcome');
});

// Public Website Route (No Auth Required)
Route::get('/sites/{slug}', [PublicSiteController::class, 'show'])->name('sites.show');
Route::get('/sites/{slug}/assets/{evidence}', [PublicSiteController::class, 'asset'])->name('sites.asset');

// Client Draft Preview & Approval Routes (Token-Gated, No Auth Required)
Route::get('/preview/{token}', [PublicSiteController::class, 'preview'])->name('sites.preview');
Route::post('/preview/{token}/feedback', [PublicSiteController::class, 'submitFeedback'])
    ->middleware('throttle:15,1')
    ->name('sites.preview.feedback');
Route::post('/preview/{token}/approve', [PublicSiteController::class, 'approvePreview'])
    ->middleware('throttle:15,1')
    ->name('sites.preview.approve');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');

    // Project Creation & Intake
    Route::get('/projects/create', [ProjectController::class, 'create'])->name('projects.create');
    Route::post('/projects', [ProjectController::class, 'store'])->name('projects.store');
    Route::post('/projects/save-draft', [ProjectController::class, 'saveDraft'])->name('projects.save-draft');
    Route::get('/projects/{project}/edit', [ProjectController::class, 'editIntake'])->name('projects.edit');
    Route::put('/projects/{project}', [ProjectController::class, 'updateIntake'])->name('projects.update');

    // Review & Verification
    Route::get('/projects/{project}/review', [ProjectController::class, 'review'])->name('projects.review');
    Route::post('/projects/{project}/confirm-facts', [ProjectController::class, 'confirmFacts'])->name('projects.confirm-facts');
    Route::post('/projects/{project}/facts/{fact}/resolve', [ProjectController::class, 'resolveFact'])->name('projects.facts.resolve');
    Route::delete('/projects/{project}/evidences/{evidence}', [ProjectController::class, 'destroyEvidence'])->name('projects.evidences.destroy');

    // Generation (rate-limited to protect AI quota)
    Route::get('/projects/{project}/generation', [ProjectController::class, 'generation'])->name('projects.generation');
    Route::post('/projects/{project}/generate-site', [ProjectController::class, 'generateSite'])
        ->middleware('throttle:12,1')
        ->name('projects.generate-site');

    // Website Editor
    Route::get('/projects/{project}/editor', [ProjectController::class, 'editor'])->name('projects.editor');
    Route::patch('/projects/{project}/sections', [ProjectController::class, 'updateSections'])->name('projects.update-sections');
    Route::post('/projects/{project}/regenerate-section', [ProjectController::class, 'regenerateSection'])
        ->middleware('throttle:12,1')
        ->name('projects.regenerate-section');
    Route::post('/projects/{project}/images', [ProjectController::class, 'uploadImage'])->name('projects.images.store');
    Route::delete('/projects/{project}/images/{evidence}', [ProjectController::class, 'destroyImage'])->name('projects.images.destroy');

    // Publishing & Client Delivery
    Route::get('/projects/{project}/publish', [ProjectController::class, 'publish'])->name('projects.publish');
    Route::post('/projects/{project}/publish', [ProjectController::class, 'publishSite'])->name('projects.publish-site');
    Route::post('/projects/{project}/unpublish', [ProjectController::class, 'unpublishSite'])->name('projects.unpublish-site');
    Route::post('/projects/{project}/preview-link', [ProjectController::class, 'generatePreviewLink'])->name('projects.preview-link');
    Route::patch('/projects/{project}/delivery', [ProjectController::class, 'updateDeliveryMeta'])->name('projects.update-delivery');

    // Actions
    Route::post('/projects/{project}/duplicate', [ProjectController::class, 'duplicate'])->name('projects.duplicate');
    Route::delete('/projects/{project}', [ProjectController::class, 'destroy'])->name('projects.destroy');

    // Profile
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
});

require __DIR__.'/auth.php';
