<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->text('notes')->nullable();
            $table->unsignedInteger('final_cost')->nullable();
            $table->timestamp('completed_at')->nullable()->index();
        });
        DB::table('orders')->where('status', 'selesai')->update(['completed_at' => DB::raw('updated_at')]);

        Schema::table('showcases', function (Blueprint $table) {
            $table->string('before_image_path')->nullable();
        });

        Schema::create('testimonials', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('device')->nullable();
            $table->text('quote');
            $table->boolean('is_active')->default(true);
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('testimonials');

        Schema::table('showcases', function (Blueprint $table) {
            $table->dropColumn('before_image_path');
        });

        Schema::table('orders', function (Blueprint $table) {
            $table->dropColumn(['notes', 'final_cost', 'completed_at']);
        });
    }
};
