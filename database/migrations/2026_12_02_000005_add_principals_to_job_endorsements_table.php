<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('job_endorsements', function (Blueprint $table) {
            $table->foreignId('principal_id')->nullable()->constrained()->nullOnDelete();
            $table->string('principal_name')->nullable();
            $table->timestamp('endorsed_at')->nullable();
        });

        DB::table('job_endorsements')->update(['endorsed_at' => DB::raw('created_at')]);
    }

    public function down(): void
    {
        Schema::table('job_endorsements', function (Blueprint $table) {
            $table->dropConstrainedForeignId('principal_id');
            $table->dropColumn(['principal_name', 'endorsed_at']);
        });
    }
};
