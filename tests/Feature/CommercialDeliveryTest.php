<?php

namespace Tests\Feature;

use App\Models\BusinessEvidence;
use App\Models\BusinessProject;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class CommercialDeliveryTest extends TestCase
{
    use RefreshDatabase;

    public function test_draft_preview_approval_and_published_snapshot_stability(): void
    {
        Storage::fake('local');
        $user = User::factory()->create();

        $project = BusinessProject::create([
            'user_id' => $user->id,
            'name' => 'Kolhapur Heritage Spice',
            'city' => 'Kolhapur',
            'category' => 'Retail Store',
            'slug' => 'kolhapur-heritage-spice',
            'is_published' => false,
            'status' => 'draft',
            'sections_data' => [
                'headline' => 'Original Draft Headline',
                'sections' => ['Hero', 'Contact'],
            ],
            'theme_settings' => ['theme' => 'warm-classic'],
        ]);

        Storage::disk('local')->put("evidence/{$project->id}/shop.jpg", 'fake-image-bytes');
        $evidence = BusinessEvidence::create([
            'business_project_id' => $project->id,
            'file_path' => "evidence/{$project->id}/shop.jpg",
            'file_name' => 'shop.jpg',
            'file_type' => 'image',
            'file_size' => 17,
            'mime_type' => 'image/jpeg',
            'status' => 'processed',
            'metadata' => ['category' => 'exterior'],
        ]);

        // 1. Draft is NOT publicly accessible without preview token
        $this->get(route('sites.show', $project->slug))->assertStatus(404);
        $this->get(route('sites.asset', [$project->slug, $evidence->id]))->assertStatus(404);

        // 2. Owner generates preview link and sets package/maintenance metadata
        $this->actingAs($user)->post(route('projects.preview-link', $project->id))->assertRedirect();
        $this->actingAs($user)->patch(route('projects.update-delivery', $project->id), [
            'package_tier' => 'business',
            'maintenance_status' => 'active',
        ])->assertRedirect();

        $project->refresh();
        $this->assertNotEmpty($project->preview_token);
        $this->assertEquals('business', $project->package_tier);
        $this->assertEquals('active', $project->maintenance_status);

        // 3. Client can view draft via /preview/{token} with noindex header & view asset with token
        $previewRes = $this->get(route('sites.preview', $project->preview_token));
        $previewRes->assertStatus(200);
        $this->assertStringContainsString('noindex', $previewRes->headers->get('X-Robots-Tag', ''));

        $this->get(route('sites.asset', [$project->slug, $evidence->id]) . '?preview_token=' . $project->preview_token)
            ->assertStatus(200);

        // 4. Client submits revision request, then approves
        $this->post(route('sites.preview.feedback', $project->preview_token), [
            'author' => 'Owner',
            'message' => 'Please update headline before publishing.',
        ])->assertRedirect();

        $project->refresh();
        $this->assertEquals('changes_requested', $project->client_approval_status);
        $this->assertCount(1, $project->client_feedback);

        $this->post(route('sites.preview.approve', $project->preview_token), [
            'author' => 'Owner',
        ])->assertRedirect();

        $project->refresh();
        $this->assertEquals('approved', $project->client_approval_status);

        // 5. Publish creates published_snapshot; subsequent draft edits do NOT leak to live site
        $this->actingAs($user)->post(route('projects.publish-site', $project->id), [
            'slug' => $project->slug,
        ])->assertRedirect();

        $project->refresh();
        $this->assertTrue($project->is_published);
        $this->assertEquals('Original Draft Headline', $project->published_snapshot['sections_data']['headline']);

        // Edit draft without republishing
        $this->actingAs($user)->patch(route('projects.update-sections', $project->id), [
            'sections_data' => [
                'headline' => 'Unpublished Revision Headline',
                'sections' => ['Hero', 'Contact'],
            ],
        ])->assertRedirect();

        $publicRes = $this->get(route('sites.show', $project->slug));
        $publicRes->assertStatus(200);
        $publicRes->assertSee('Original Draft Headline');
        $publicRes->assertDontSee('Unpublished Revision Headline');
    }
}
