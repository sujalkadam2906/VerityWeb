<?php

namespace Tests\Feature;

use App\Models\BusinessEvidence;
use App\Models\BusinessFact;
use App\Models\BusinessProject;
use App\Models\User;
use App\Services\DocumentProcessingService;
use App\Services\FactExtractionService;
use App\Services\WebsiteGenerationService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ProductionReadinessRemediationTest extends TestCase
{
    use RefreshDatabase;

    /**
     * F-01: Missing business hours must never be generated or published as verified schedule.
     */
    public function test_f01_unconfirmed_hours_never_generated_or_published(): void
    {
        $user = User::factory()->create();
        $project = BusinessProject::create([
            'user_id' => $user->id,
            'name' => 'VT-TEST Riverside Bike Repair',
            'city' => 'Eugene',
            'slug' => 'vt-test-riverside-bike-repair',
            'status' => 'draft',
        ]);

        $genService = app(WebsiteGenerationService::class);
        $sections = $genService->generateWebsite($project);

        // Sections must NOT contain Operating Hours when owner has not confirmed hours
        $this->assertNotContains('Operating Hours', $sections['sections'] ?? []);
        $this->assertEmpty($sections['operating_hours'] ?? null);

        // Even if an unconfirmed fact exists in DB, it must NOT be used
        BusinessFact::create([
            'business_project_id' => $project->id,
            'fact_type' => 'schedule',
            'fact_key' => 'operating_hours',
            'fact_value' => 'Monday – Friday: 9:00 AM – 5:00 PM',
            'source_label' => 'Unconfirmed Schedule',
            'status' => 'needs_review',
            'user_confirmed' => false,
        ]);

        $sections2 = $genService->generateWebsite($project);
        $this->assertNotContains('Operating Hours', $sections2['sections'] ?? []);
        $this->assertEmpty($sections2['operating_hours'] ?? null);
    }

    /**
     * F-02 & F-03: Existing project editing updates the same project and prefills saved values without duplicating.
     */
    public function test_f02_f03_editing_existing_project_updates_without_duplication(): void
    {
        $user = User::factory()->create();
        $project = BusinessProject::create([
            'user_id' => $user->id,
            'name' => 'VT-TEST Harbor Lantern Cafe',
            'city' => 'Portland',
            'phone' => '(503) 555-0142',
            'links' => ['https://example.com/menu'],
            'slug' => 'vt-test-harbor-lantern-cafe',
            'status' => 'draft',
        ]);

        // GET edit intake route
        $res = $this->actingAs($user)->get(route('projects.edit', $project->id));
        $res->assertStatus(200);
        $res->assertInertia(fn ($page) => $page
            ->component('Projects/Create')
            ->where('isEditing', true)
            ->where('project.name', 'VT-TEST Harbor Lantern Cafe')
            ->where('project.phone', '(503) 555-0142')
        );

        // PUT update intake route
        $updateRes = $this->actingAs($user)->put(route('projects.update', $project->id), [
            'name' => 'VT-TEST Harbor Lantern Cafe & Bakery',
            'city' => 'Portland',
            'phone' => '(503) 555-9999',
            'category' => 'Artisan Bakery',
            'links' => ['https://example.com/menu'],
        ]);

        $updateRes->assertRedirect(route('projects.review', $project->id));

        // Verify database has only ONE project for this user
        $this->assertEquals(1, BusinessProject::where('user_id', $user->id)->count());
        $project->refresh();
        $this->assertEquals('VT-TEST Harbor Lantern Cafe & Bakery', $project->name);
        $this->assertEquals('(503) 555-9999', $project->phone);
        $this->assertEquals('Artisan Bakery', $project->category);
    }

    /**
     * F-04: Empty category remains unverified and is not labelled Direct Owner Intake.
     */
    public function test_f04_empty_category_remains_unverified(): void
    {
        $user = User::factory()->create();
        $project = BusinessProject::create([
            'user_id' => $user->id,
            'name' => 'Blank Category Studio',
            'city' => 'Austin',
            'category' => null,
            'slug' => 'blank-category-studio',
        ]);

        $factService = app(FactExtractionService::class);
        $factService->syncIntakeFacts($project);

        // No verified category fact should exist in DB
        $categoryFact = BusinessFact::where('business_project_id', $project->id)
            ->where('fact_key', 'category')
            ->first();

        $this->assertNull($categoryFact);
    }

    /**
     * F-06: Published projects route "Continue editing" directly to website editor.
     */
    public function test_f06_published_project_editor_route(): void
    {
        $user = User::factory()->create();
        $project = BusinessProject::create([
            'user_id' => $user->id,
            'name' => 'Live Bakery',
            'city' => 'Denver',
            'slug' => 'live-bakery',
            'is_published' => true,
            'status' => 'published',
        ]);

        // Accessing editor directly
        $res = $this->actingAs($user)->get(route('projects.editor', $project->id));
        $res->assertStatus(200);
        $res->assertInertia(fn ($page) => $page->component('Projects/Editor'));
    }

    /**
     * F-07: Unsafe URLs (localhost / 127.0.0.1) are rejected at intake validation boundary.
     */
    public function test_f07_unsafe_urls_rejected_at_intake_validation(): void
    {
        $user = User::factory()->create();

        $res = $this->actingAs($user)->post(route('projects.store'), [
            'name' => 'Unsafe URL Test',
            'city' => 'Dallas',
            'links' => ['http://127.0.0.1:8000/admin'],
        ]);

        $res->assertSessionHasErrors('links.0');
        $this->assertEquals(0, BusinessProject::where('name', 'Unsafe URL Test')->count());
    }

    /**
     * F-08: Publish readiness checks accurately reflect unconfirmed hours and conflicts.
     */
    public function test_f08_publish_readiness_checklist_accurately_evaluated(): void
    {
        $user = User::factory()->create();
        $project = BusinessProject::create([
            'user_id' => $user->id,
            'name' => 'Readiness Test Business',
            'city' => 'Chicago',
            'slug' => 'readiness-test-business',
            'status' => 'ready_to_edit',
        ]);

        // Unconfirmed hours
        $res = $this->actingAs($user)->get(route('projects.publish', $project->id));
        $res->assertStatus(200);
        $res->assertInertia(fn ($page) => $page
            ->component('Projects/Publish')
            ->where('readiness.hours_approved', false)
            ->where('readiness.zero_conflicts', true)
        );

        // Now confirm hours explicitly
        BusinessFact::create([
            'business_project_id' => $project->id,
            'fact_type' => 'schedule',
            'fact_key' => 'operating_hours',
            'fact_value' => 'Monday – Friday: 10:00 AM – 6:00 PM',
            'source_label' => 'Owner Confirmed Schedule',
            'status' => 'confirmed',
            'user_confirmed' => true,
        ]);

        $res2 = $this->actingAs($user)->get(route('projects.publish', $project->id));
        $res2->assertInertia(fn ($page) => $page
            ->where('readiness.hours_approved', true)
        );
    }

    /**
     * Multi-tenant security: User B cannot access User A's project editor or publish routes.
     */
    public function test_multi_tenant_authorization_isolation(): void
    {
        $userA = User::factory()->create();
        $userB = User::factory()->create();

        $projectA = BusinessProject::create([
            'user_id' => $userA->id,
            'name' => 'User A Secret Project',
            'city' => 'Miami',
            'slug' => 'user-a-secret-project',
        ]);

        // User B tries to view editor
        $this->actingAs($userB)->get(route('projects.editor', $projectA->id))->assertStatus(403);

        // User B tries to view publish
        $this->actingAs($userB)->get(route('projects.publish', $projectA->id))->assertStatus(403);

        // User B tries to update intake
        $this->actingAs($userB)->put(route('projects.update', $projectA->id), [
            'name' => 'Hacked Name',
            'city' => 'Miami',
        ])->assertStatus(403);

        // User B tries to delete
        $this->actingAs($userB)->delete(route('projects.destroy', $projectA->id))->assertStatus(403);
    }

    /**
     * Unpublish and republish lifecycle: unpublishing returns 404, republishing returns 200.
     */
    public function test_unpublish_and_republish_public_lifecycle(): void
    {
        $user = User::factory()->create();
        $project = BusinessProject::create([
            'user_id' => $user->id,
            'name' => 'Lifecycle Cafe',
            'city' => 'Phoenix',
            'slug' => 'lifecycle-cafe',
            'is_published' => true,
            'status' => 'published',
        ]);

        // Public access works initially
        $this->get(route('sites.show', $project->slug))->assertStatus(200);

        // Unpublish
        $this->actingAs($user)->post(route('projects.unpublish-site', $project->id));
        $project->refresh();
        $this->assertFalse((bool) $project->is_published);

        // Public access now 404
        $this->get(route('sites.show', $project->slug))->assertStatus(404);

        // Republish
        $this->actingAs($user)->post(route('projects.publish-site', $project->id), [
            'slug' => 'lifecycle-cafe',
        ]);
        $project->refresh();
        $this->assertTrue((bool) $project->is_published);

        // Public access works again
        $this->get(route('sites.show', $project->slug))->assertStatus(200);
    }
}
