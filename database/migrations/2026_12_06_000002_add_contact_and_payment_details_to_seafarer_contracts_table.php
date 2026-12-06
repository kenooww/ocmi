<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('seafarer_contracts', function (Blueprint $table) {
            $table->string('allottee_contact_details')->nullable();
            $table->string('allottee_payment_thru')->nullable();
            $table->string('allottee_2_contact_details')->nullable();
            $table->string('allottee_2_payment_thru')->nullable();
            $table->string('allottee_3_contact_details')->nullable();
            $table->string('allottee_3_payment_thru')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('seafarer_contracts', function (Blueprint $table) {
            $table->dropColumn([
                'allottee_contact_details', 'allottee_payment_thru',
                'allottee_2_contact_details', 'allottee_2_payment_thru',
                'allottee_3_contact_details', 'allottee_3_payment_thru',
            ]);
        });
    }
};
