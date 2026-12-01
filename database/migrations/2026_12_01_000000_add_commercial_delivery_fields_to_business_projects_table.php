<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('business_projects', function (Blueprint $table) {
            $table->string('preview_token', 64)->nullable()->unique()->after('slug');
            $table->string('client_approval_status', 32)->default('pending')->after('preview_token');
            $table->json('client_feedback')->nullable()->after('client_approval_status');
            $table->string('package_tier', 32)->nullable()->after('client_feedback');
            $table->string('maintenance_status', 32)->default('none')->after('package_tier');
            $table->json('published_snapshot')->nullable()->after('sections_data');
            $table->timestamp('published_at')->nullable()->after('published_snapshot');
        });
    }

    public function down(): void
    {
        Schema::table('business_projects', function (Blueprint $table) {
            $table->dropColumn([
                'preview_token',
                'client_approval_status',
                'client_feedback',
                'package_tier',
                'maintenance_status',
                'published_snapshot',
                'published_at',
            ]);
        });
    }
};
