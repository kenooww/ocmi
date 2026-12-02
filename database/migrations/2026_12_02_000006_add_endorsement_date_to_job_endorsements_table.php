<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('job_endorsements', function (Blueprint $table) {
            $table->date('endorsement_date')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('job_endorsements', function (Blueprint $table) {
            $table->dropColumn('endorsement_date');
        });
    }
};
