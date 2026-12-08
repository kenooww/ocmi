<?php

namespace Tests\Feature;

use App\Models\SeafarerContract;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AdminContractStatusTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_save_a_new_end_date_when_extending_a_contract(): void
    {
        $contract = SeafarerContract::create([
            'contract_status' => 'Onboard',
            'end_contract_date' => '2026-12-03',
        ]);
        $listing = route('admin.contracts.index');

        $this->actingAs(User::factory()->create())->from($listing)
            ->patch(route('admin.contracts.status.update', $contract), [
                'contract_status' => 'Extend',
                'end_contract_date' => '2027-01-03',
            ])
            ->assertRedirect($listing)
            ->assertSessionHasNoErrors();

        $this->assertSame('Extend', $contract->refresh()->contract_status);
        $this->assertSame('2027-01-03', $contract->end_contract_date->toDateString());
    }

    public function test_admin_can_end_a_contract_from_the_filtered_listing(): void
    {
        $admin = User::factory()->create();
        $contract = SeafarerContract::create([
            'contract_number' => 'SEC-123',
            'status' => 'Signed',
            'contract_status' => 'Onboard',
            'contract_date' => '2026-06-01',
            'vessel_name' => 'Test Vessel',
        ]);
        $listing = route('admin.contracts.index', ['search' => 'SEC-123']);

        $this->actingAs($admin)->from($listing)
            ->patch(route('admin.contracts.status.update', $contract), [
                'contract_status' => 'End Contract',
                'end_contract_date' => '2026-12-03',
                'status' => 'Cancelled',
                'vessel_name' => 'Other Vessel',
            ])
            ->assertRedirect($listing)
            ->assertSessionHasNoErrors();

        $this->assertDatabaseHas('seafarer_contracts', [
            'id' => $contract->id,
            'status' => 'Signed',
            'vessel_name' => 'Test Vessel',
            'contract_status' => 'End Contract',
            'updated_by' => $admin->id,
        ]);

        $this->get($listing)->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Contracts/Index')
            ->where('contracts.data.0.contract_date', '2026-06-01')
            ->where('contracts.data.0.end_contract_date', '2026-12-03')
            ->where('statusMessage', 'Contract status updated successfully.'));
    }

    public function test_ending_a_contract_requires_both_dates_when_the_contract_date_is_missing(): void
    {
        $contract = SeafarerContract::create(['contract_status' => 'Onboard']);
        $update = route('admin.contracts.status.update', $contract);
        $listing = route('admin.contracts.index');

        $this->actingAs(User::factory()->create())->from($listing)
            ->patch($update, ['contract_status' => 'End Contract'])
            ->assertRedirect($listing)
            ->assertSessionHasErrors(['contract_date', 'end_contract_date']);

        $this->assertSame('Onboard', $contract->refresh()->contract_status);

        $this->from($listing)->patch($update, [
            'contract_status' => 'End Contract',
            'contract_date' => '2026-06-01',
            'end_contract_date' => '2026-12-03',
        ])->assertRedirect($listing)->assertSessionHasNoErrors();

        $this->assertSame('2026-06-01', $contract->refresh()->contract_date->toDateString());
        $this->assertSame('2026-12-03', $contract->end_contract_date->toDateString());
        $this->assertSame('End Contract', $contract->contract_status);
    }
}
