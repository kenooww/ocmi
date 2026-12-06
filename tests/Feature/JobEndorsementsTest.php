<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\JobPosting;
use App\Models\Principal;
use App\Models\Rank;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class JobEndorsementsTest extends TestCase
{
    use RefreshDatabase;

    public function test_print_includes_job_details_and_only_confirmed_endorsements_for_the_posting(): void
    {
        $principal = Principal::create(['principal_name' => 'Ocean Fleet']);
        $posting = JobPosting::create([
            'rank_name' => 'Chief Officer',
            'principal_id' => $principal->id,
            'description' => 'Job opening.',
            'available_slots' => 0,
            'is_open' => false,
        ]);
        $staff = User::factory()->create(['role' => 'staff']);
        $confirmed = [
            'seafarer_name' => 'Ana Endorsed',
            'applied_rank' => $posting->rank_name,
            'principal_name' => $principal->principal_name,
            'endorsed_by' => $staff->id,
            'endorsed_at' => now(),
            'endorsement_date' => '2026-12-01',
        ];
        $posting->endorsements()->create($confirmed);
        $posting->endorsements()->create(['seafarer_name' => 'Ben Pending', 'applied_rank' => $posting->rank_name]);
        $otherPosting = JobPosting::create(['rank_name' => $posting->rank_name, 'description' => 'Different opening.']);
        $otherPosting->endorsements()->create([...$confirmed, 'seafarer_name' => 'Carlo Endorsed']);
        $print = route('admin.job-postings.print', $posting);

        $this->get($print)->assertRedirect(route('admin.login'));
        $this->actingAs($staff)->get($print)->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('Admin/JobPostingPrint')
            ->where('posting.rank_name', $posting->rank_name)
            ->where('posting.description', $posting->description)
            ->where('posting.is_open', false)
            ->where('posting.available_slots', 0)
            ->where('posting.principal.principal_name', $principal->principal_name)
            ->has('endorsements', 1)
            ->where('endorsements.0.seafarer_name', 'Ana Endorsed')
            ->where('endorsements.0.principal_name', $principal->principal_name)
            ->where('endorsements.0.endorsement_date', '2026-12-01')
            ->where('endorsements.0.endorser.name', $staff->name)
            ->missing('eligibleSeafarers'));
    }

    public function test_only_approved_seafarers_with_the_posted_applied_rank_can_be_endorsed(): void
    {
        $posting = JobPosting::create(['rank_name' => 'Chief Officer', 'description' => 'Job opening.', 'available_slots' => 2]);
        $approved = $this->seafarer('Ana Approved', '  chief officer  ', 'APPROVED');
        $pending = $this->seafarer('Ben Pending', 'Chief Officer', 'PENDING/ONHOLD');
        $differentRank = $this->seafarer('Carlo Different', 'Second Officer', 'APPROVED');
        $differentRank->update(['current_position' => 'Chief Officer']);
        $admin = User::factory()->create(['role' => 'admin']);
        $principal = Principal::create(['principal_name' => 'Ocean Fleet']);
        $page = route('admin.job-postings.endorsements.index', $posting);
        $store = route('admin.job-postings.endorsements.store', $posting);

        $this->actingAs($admin)->get($page)->assertOk()->assertInertia(fn (Assert $props) => $props
            ->component('Admin/JobEndorsements')
            ->where('posting.rank_name', 'Chief Officer')
            ->has('eligibleSeafarers', 1)
            ->where('principals.0.id', $principal->id)
            ->where('eligibleSeafarers.0.id', $approved->id)
            ->where('eligibleSeafarers.0.email', $approved->email));

        foreach ([$pending, $differentRank] as $ineligible) {
            $this->from($page)->post($store, ['client_id' => $ineligible->id])
                ->assertRedirect($page)->assertSessionHasErrors('client_id');
        }
        $this->assertDatabaseCount('job_endorsements', 0);
        $this->assertSame(2, $posting->fresh()->available_slots);

        $this->from($page)->post($store, ['client_id' => $approved->id])->assertRedirect($page)->assertSessionHasNoErrors();
        $entry = $posting->endorsements()->sole();
        $this->assertNull($entry->endorsed_at);
        $this->assertSame(2, $posting->fresh()->available_slots);
        $this->get(route('admin.job-postings.index'))->assertInertia(fn (Assert $props) => $props
            ->where('jobPostings.0.endorsements_count', 0));
        $this->get($page)->assertInertia(fn (Assert $props) => $props
            ->has('eligibleSeafarers', 0)
            ->has('endorsements', 1)
            ->where('endorsements.0.seafarer_name', $approved->name)
            ->where('endorsements.0.endorsed_at', null));

        $confirm = route('admin.job-postings.endorsements.update', [$posting, $entry]);
        $this->from($page)->patch($confirm)->assertSessionHasErrors('principal_id');
        $this->from($page)->patch($confirm, ['principal_id' => 999])->assertSessionHasErrors('principal_id');
        $this->from($page)->patch($confirm, ['principal_id' => $principal->id, 'endorsement_date' => '2026-02-30'])
            ->assertSessionHasErrors('endorsement_date');
        $approved->update(['application_status' => 'PENDING/ONHOLD']);
        $this->from($page)->patch($confirm, ['principal_id' => $principal->id])->assertSessionHasErrors('endorsement');
        $this->assertSame(2, $posting->fresh()->available_slots);
        $approved->update(['application_status' => 'APPROVED']);

        $this->from($page)->patch($confirm, ['principal_id' => $principal->id, 'endorsement_date' => '2026-12-01'])
            ->assertRedirect($page)->assertSessionHasNoErrors();
        $this->assertNotNull($entry->fresh()->endorsed_at);
        $this->get($page)->assertInertia(fn (Assert $props) => $props
            ->where('endorsements.0.endorser.id', $admin->id)
            ->where('endorsements.0.principal_name', 'Ocean Fleet')
            ->where('endorsements.0.endorsement_date', '2026-12-01')
            ->where('posting.available_slots', 1));
        $principal->delete();
        $this->assertNull($entry->fresh()->principal_id);
        $this->assertSame('Ocean Fleet', $entry->fresh()->principal_name);
    }

    public function test_endorsements_use_the_job_postings_assigned_principal(): void
    {
        $principal = Principal::create(['principal_name' => 'Ocean Fleet']);
        $otherPrincipal = Principal::create(['principal_name' => 'Other Fleet']);
        $posting = JobPosting::create([
            'rank_name' => 'Chief Officer',
            'principal_id' => $principal->id,
            'description' => 'Job opening.',
            'available_slots' => 2,
        ]);
        $first = $this->seafarer('Ana Approved', $posting->rank_name, 'APPROVED');
        $second = $this->seafarer('Ben Approved', $posting->rank_name, 'APPROVED');
        $page = route('admin.job-postings.endorsements.index', $posting);
        $store = route('admin.job-postings.endorsements.store', $posting);

        $this->actingAs(User::factory()->create(['role' => 'admin']))->get($page)
            ->assertInertia(fn (Assert $props) => $props
                ->where('posting.principal.id', $principal->id)
                ->where('posting.principal.principal_name', $principal->principal_name));

        foreach ([[$first, []], [$second, ['principal_id' => $otherPrincipal->id]]] as [$client, $payload]) {
            $this->from($page)->post($store, ['client_id' => $client->id])->assertSessionHasNoErrors();
            $entry = $posting->endorsements()->where('client_id', $client->id)->sole();
            $confirm = route('admin.job-postings.endorsements.update', [$posting, $entry]);

            $this->from($page)->patch($confirm, $payload)->assertSessionHasNoErrors();
            $entry->refresh();
            $this->assertNotNull($entry->endorsed_at);
            $this->assertSame($principal->id, $entry->principal_id);
            $this->assertSame($principal->principal_name, $entry->principal_name);
        }
    }

    public function test_endorsements_are_counted_per_posting_and_the_last_slot_closes_it(): void
    {
        $rank = Rank::create(['rank_name' => 'Chief Officer']);
        $posting = JobPosting::create(['rank_id' => $rank->id, 'rank_name' => $rank->rank_name, 'description' => 'First vessel.', 'available_slots' => 2]);
        $other = JobPosting::create(['rank_name' => $rank->rank_name, 'description' => 'Different vessel.', 'available_slots' => 2]);
        $first = $this->seafarer('Ana Approved', $rank->rank_name, 'APPROVED');
        $second = $this->seafarer('Ben Approved', $rank->rank_name, 'APPROVED');
        $third = $this->seafarer('Carlo Approved', $rank->rank_name, 'APPROVED');
        $principal = Principal::create(['principal_name' => 'Ocean Fleet']);
        $this->actingAs(User::factory()->create(['role' => 'admin']));
        $page = route('admin.job-postings.endorsements.index', $posting);
        $store = route('admin.job-postings.endorsements.store', $posting);

        $this->from($page)->post($store, ['client_id' => $first->id])->assertSessionHasNoErrors();
        $this->from($page)->post($store, ['client_id' => $first->id])->assertSessionHasNoErrors();
        $this->assertSame(2, $posting->fresh()->available_slots);
        $this->assertDatabaseCount('job_endorsements', 1);

        $firstEntry = $posting->endorsements()->sole();
        $confirmFirst = route('admin.job-postings.endorsements.update', [$posting, $firstEntry]);
        $this->from($page)->patch($confirmFirst, ['principal_id' => $principal->id])->assertSessionHasNoErrors();
        $this->assertSame(now('Asia/Manila')->toDateString(), $firstEntry->fresh()->endorsement_date->toDateString());
        $this->from($page)->patch($confirmFirst, ['principal_id' => $principal->id])->assertSessionHasNoErrors();
        $this->assertSame(1, $posting->fresh()->available_slots);

        $this->from($page)->post($store, ['client_id' => $second->id])->assertSessionHasNoErrors();
        $this->from($page)->post($store, ['client_id' => $third->id])->assertSessionHasNoErrors();
        $secondEntry = $posting->endorsements()->where('client_id', $second->id)->sole();
        $thirdEntry = $posting->endorsements()->where('client_id', $third->id)->sole();
        $this->patch(route('admin.job-postings.endorsements.update', [$other, $secondEntry]), ['principal_id' => $principal->id])
            ->assertNotFound();
        $this->from($page)->patch(route('admin.job-postings.endorsements.update', [$posting, $secondEntry]), ['principal_id' => $principal->id])
            ->assertSessionHasNoErrors();
        $this->from($page)->patch(route('admin.job-postings.endorsements.update', [$posting, $thirdEntry]), ['principal_id' => $principal->id])
            ->assertSessionHasErrors('endorsement');
        $this->from($page)->delete(route('admin.job-postings.endorsements.destroy', [$posting, $thirdEntry]))
            ->assertSessionHasNoErrors();
        $this->from($page)->post($store, ['client_id' => $third->id])->assertSessionHasErrors('client_id');
        $this->assertDatabaseCount('job_endorsements', 2);
        $this->assertSame(0, $posting->fresh()->available_slots);
        $this->assertFalse($posting->fresh()->is_open);

        $list = route('admin.job-postings.index');
        $this->get($list)->assertInertia(fn (Assert $props) => $props
            ->where('jobPostings.0.id', $other->id)
            ->where('jobPostings.0.endorsements_count', 0)
            ->where('jobPostings.1.id', $posting->id)
            ->where('jobPostings.1.endorsements_count', 2));
        $this->get('/')->assertInertia(fn (Assert $props) => $props
            ->has('jobPostings.data', 1)->where('jobPostings.data.0.id', $other->id));

        $status = route('admin.job-postings.status.update', $posting);
        $this->from($list)->patch($status, ['is_open' => true])->assertSessionHasErrors('is_open');
        $edit = route('admin.job-postings.update', $posting);
        $this->from($list)->put($edit, [
            'rank_id' => $rank->id,
            'description' => 'Updated description.',
            'available_slots' => 2,
            'previous_available_slots' => 1,
        ])->assertSessionHasErrors('available_slots');
        $this->assertSame(0, $posting->fresh()->available_slots);

        $this->from($list)->put($edit, [
            'rank_id' => $rank->id,
            'description' => 'Updated description.',
            'available_slots' => 2,
            'previous_available_slots' => 0,
        ])->assertSessionHasNoErrors();
        $this->from($list)->patch($status, ['is_open' => true])->assertSessionHasNoErrors();
        $this->assertTrue($posting->fresh()->is_open);
    }

    public function test_staff_can_confirm_and_remove_endorsements_with_slot_tracking(): void
    {
        $posting = JobPosting::create(['rank_name' => 'Chief Officer', 'description' => 'Job opening.', 'available_slots' => 1]);
        $client = $this->seafarer('Ana Approved', 'Chief Officer', 'APPROVED');
        $principal = Principal::create(['principal_name' => 'Ocean Fleet']);
        $this->actingAs(User::factory()->create(['role' => 'staff']));
        $page = route('admin.job-postings.endorsements.index', $posting);

        $this->from($page)->post(route('admin.job-postings.endorsements.store', $posting), ['client_id' => $client->id])
            ->assertSessionHasNoErrors();
        $entry = $posting->endorsements()->sole();
        $this->from($page)->patch(route('admin.job-postings.endorsements.update', [$posting, $entry]), ['principal_id' => $principal->id])
            ->assertSessionHasNoErrors();
        $this->assertSame(0, $posting->fresh()->available_slots);

        $remove = route('admin.job-postings.endorsements.destroy', [$posting, $entry]);
        $this->from($page)->delete($remove)->assertRedirect($page)->assertSessionHasNoErrors();
        $this->delete($remove)->assertNotFound();
        $this->assertDatabaseMissing('job_endorsements', ['id' => $entry->id]);
        $this->assertSame(1, $posting->fresh()->available_slots);
        $this->assertFalse($posting->fresh()->is_open);
        $this->get(route('admin.job-postings.index'))->assertInertia(fn (Assert $props) => $props
            ->where('jobPostings.0.endorsements_count', 0));

        $this->from($page)->patch(route('admin.job-postings.status.update', $posting), ['is_open' => true])
            ->assertSessionHasNoErrors();
        $this->get($page)->assertInertia(fn (Assert $props) => $props
            ->has('eligibleSeafarers', 1)->where('eligibleSeafarers.0.id', $client->id));
    }

    public function test_endorsements_require_a_signed_in_user_and_a_slot_count(): void
    {
        $posting = JobPosting::create(['rank_name' => 'Chief Officer', 'description' => 'Job opening.']);
        $client = $this->seafarer('Ana Approved', 'Chief Officer', 'APPROVED');
        $page = route('admin.job-postings.endorsements.index', $posting);
        $store = route('admin.job-postings.endorsements.store', $posting);

        $this->get($page)->assertRedirect(route('admin.login'));
        $this->post($store, ['client_id' => $client->id])->assertRedirect(route('admin.login'));
        $this->actingAs(User::factory()->create(['role' => 'staff']))->get($page)->assertOk();
        $this->from($page)->post($store, ['client_id' => $client->id])->assertSessionHasErrors('client_id');
        $this->assertDatabaseCount('job_endorsements', 0);
    }

    private function seafarer(string $name, string $rank, string $status): Client
    {
        return Client::create([
            'name' => $name,
            'email' => str_replace(' ', '.', strtolower($name)).'@example.test',
            'password' => 'unused',
            'position_applied_for' => $rank,
            'application_status' => $status,
        ]);
    }
}
