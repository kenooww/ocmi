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

    public function test_each_allottee_has_separate_contact_and_payment_details(): void
    {
        $details = [
            'allottee_contact_details' => '0917 000 0001',
            'allottee_payment_thru' => 'Bank transfer',
            'allottee_2_contact_details' => 'Second@example.test',
            'allottee_2_payment_thru' => 'GCash',
            'allottee_3_contact_details' => '+63 917 000 0003',
            'allottee_3_payment_thru' => 'Cash pickup',
        ];
        $this->actingAs(User::factory()->create())
            ->post(route('admin.contracts.store'), [
                'contract_number' => 'SEC-CONTACT',
                'status' => 'Draft',
                ...$details,
            ])
            ->assertSessionHasNoErrors();

        $contract = SeafarerContract::sole();
        $this->assertSame($details, array_intersect_key($contract->toArray(), $details));

        $details['allottee_2_contact_details'] = null;
        $details['allottee_2_payment_thru'] = 'Online transfer';
        $this->put(route('admin.contracts.update', $contract), [
            'status' => 'Draft',
            ...$details,
        ])
            ->assertRedirect(route('admin.contracts.edit', $contract))
            ->assertSessionHasNoErrors();

        $this->get(route('admin.contracts.print', $contract))
            ->assertInertia(function (Assert $page) use ($details) {
                $page->component('Admin/Contracts/Print');
                foreach ($details as $field => $value) {
                    $page->where("contract.{$field}", $value);
                }
            });
    }

    public function test_allotment_pay_details_can_be_saved_and_updated_for_printing(): void
    {
        $details = [
            'allotment_leave_sub' => '30.50',
            'allotment_extra_allowance' => '42.00',
            'allotment_extra_bonus' => '0.00',
            'allotment_pay_onboard' => '125.75',
            'allotment_departure_date' => '2026-12-15',
        ];
        $this->actingAs(User::factory()->create())
            ->post(route('admin.contracts.store'), [
                'contract_number' => 'SEC-ALLOTMENT',
                'status' => 'Draft',
                ...$details,
            ])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $contract = SeafarerContract::sole();
        $this->assertSame($details, array_intersect_key($contract->toArray(), $details));

        $this->put(route('admin.contracts.update', $contract), [
            'status' => 'Draft',
            ...$details,
            'allotment_extra_bonus' => null,
            'allotment_departure_date' => '2026-12-16',
        ])
            ->assertRedirect(route('admin.contracts.edit', $contract))
            ->assertSessionHasNoErrors();

        $this->get(route('admin.contracts.print', $contract))
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Contracts/Print')
                ->where('contract.allotment_leave_sub', '30.50')
                ->where('contract.allotment_extra_allowance', '42.00')
                ->where('contract.allotment_extra_bonus', null)
                ->where('contract.allotment_pay_onboard', '125.75')
                ->where('contract.allotment_departure_date', '2026-12-16'));
    }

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
