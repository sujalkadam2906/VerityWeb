<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('business_projects', function (Blueprint $table) {
            $table->string('onboarding_mode')->default('hybrid')->after('kind');
            $table->json('profile_data')->nullable()->after('sections_data');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('business_projects', function (Blueprint $table) {
            $table->dropColumn(['onboarding_mode', 'profile_data']);
        });
    }
};
