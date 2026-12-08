<?php

namespace Tests\Feature;

use App\Models\SeafarerContract;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AdminContractCurrencyTest extends TestCase
{
    use RefreshDatabase;

    public function test_currency_can_be_set_and_updated_for_listing_and_printing(): void
    {
        $this->actingAs(User::factory()->create())
            ->post(route('admin.contracts.store'), [
                'contract_number' => 'SEC-CURRENCY',
                'status' => 'Draft',
                'basic_monthly_salary' => '1250.50',
                'currency' => 'usd',
            ])
            ->assertSessionHasNoErrors();

        $contract = SeafarerContract::where('contract_number', 'SEC-CURRENCY')->firstOrFail();
        $this->assertSame('USD', $contract->currency);

        $this->put(route('admin.contracts.update', $contract), [
            'status' => 'Draft',
            'currency' => 'eur',
        ])->assertRedirect(route('admin.contracts.edit', $contract))->assertSessionHasNoErrors();

        $this->get(route('admin.contracts.index'))->assertInertia(fn (Assert $page) => $page
            ->where('contracts.data.0.currency', 'EUR'));

        $this->get(route('admin.contracts.print', $contract))->assertInertia(fn (Assert $page) => $page
            ->where('contract.currency', 'EUR')
            ->where('contract.basic_monthly_salary', '1250.50'));
    }
}
