<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\SeafarerContract;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AdminContractAllotmentTest extends TestCase
{
    use RefreshDatabase;

    public function test_print_receives_the_linked_seafarer_and_contract_details_for_the_allotment_certificate(): void
    {
        $seafarer = Client::create([
            'name' => 'Test Seafarer',
            'email' => 'seafarer@example.test',
            'password' => 'test-password',
            'current_position' => 'Deck Cadet',
            'date_of_birth' => '1990-01-02',
            'place_of_birth' => 'Cebu City',
            'current_home_address' => 'Test Home Address',
            'sss_no' => '001-234567-8',
            'philhealth_no' => '02-123456789-1',
            'pagibig_no' => '0012-3456-7890',
        ]);
        $contract = SeafarerContract::create([
            'client_id' => $seafarer->id,
            'position' => 'Third Officer',
            'vessel_name' => 'Test Vessel',
            'date_of_birth' => '1990-01-03',
            'allotment_date' => '2026-12-06',
            'allottee_name' => 'Recorded Allottee',
        ]);

        $this->actingAs(User::factory()->create())
            ->get(route('admin.contracts.print', $contract))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Contracts/Print')
                ->where('contract.client.id', $seafarer->id)
                ->where('contract.client.date_of_birth', '1990-01-02')
                ->where('contract.client.sss_no', '001-234567-8')
                ->where('contract.client.philhealth_no', '02-123456789-1')
                ->where('contract.client.pagibig_no', '0012-3456-7890')
                ->where('contract.date_of_birth', '1990-01-03')
                ->where('contract.position', 'Third Officer')
                ->where('contract.vessel_name', 'Test Vessel')
                ->where('contract.allotment_date', '2026-12-06')
                ->where('contract.allottee_name', 'Recorded Allottee'));
    }
}
