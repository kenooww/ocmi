<?php

namespace Tests\Feature;

use App\Models\JobPosting;
use App\Models\Principal;
use App\Models\Rank;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class JobPostingsTest extends TestCase
{
    use RefreshDatabase;

    public function test_staff_can_publish_edit_close_and_reopen_rank_based_jobs(): void
    {
        $rank = Rank::create(['rank_name' => 'Chief Officer']);
        $otherRank = Rank::create(['rank_name' => 'Second Officer']);
        $staff = User::factory()->create(['role' => 'staff']);
        $list = route('admin.job-postings.index');

        $this->actingAs($staff)->get($list)->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('Admin/JobPostings')
            ->where('ranks.0.id', $rank->id)
            ->where('ranks.1.id', $otherRank->id));

        $this->from($list)->post(route('admin.job-postings.store'), [
            'rank_id' => $rank->id,
            'rank_name' => 'Ignored client label',
            'description' => "Join a vessel crew.\nValid certificates required.",
            'available_slots' => 3,
            'is_open' => false,
        ])->assertRedirect($list)->assertSessionHasNoErrors();

        $posting = JobPosting::sole();
        $this->assertTrue($posting->is_open);
        $this->assertSame($rank->rank_name, $posting->rank_name);
        $this->assertSame(3, $posting->available_slots);
        $this->get($list)->assertInertia(fn (Assert $page) => $page
            ->where('jobPostings.0.available_slots', $posting->available_slots));

        foreach (['/', '/homepage'] as $url) {
            $this->get($url)->assertOk()->assertInertia(fn (Assert $page) => $page
                ->component('Homepage')
                ->has('jobPostings.data', 1)
                ->where('jobPostings.data.0.rank_name', $rank->rank_name)
                ->where('jobPostings.data.0.description', $posting->description)
                ->where('jobPostings.data.0.available_slots', $posting->available_slots)
                ->missing('jobPostings.data.0.rank_id')
                ->missing('jobPostings.data.0.qualifications'));
        }

        $this->from($list)->put(route('admin.job-postings.update', $posting), [
            'rank_id' => $otherRank->id,
            'description' => 'Updated requirements.',
            'available_slots' => 1,
        ])->assertRedirect($list)->assertSessionHasNoErrors();

        $status = route('admin.job-postings.status.update', $posting);
        $this->from($list)->patch($status, ['is_open' => false])->assertRedirect($list);
        $this->get('/')->assertInertia(fn (Assert $page) => $page->has('jobPostings.data', 0));

        $this->from($list)->patch($status, ['is_open' => true])->assertRedirect($list);
        $this->get('/')->assertInertia(fn (Assert $page) => $page
            ->has('jobPostings.data', 1)
            ->where('jobPostings.data.0.rank_name', $otherRank->rank_name)
            ->where('jobPostings.data.0.description', 'Updated requirements.')
            ->where('jobPostings.data.0.available_slots', 1));

        $otherRank->delete();
        $this->assertNull($posting->fresh()->rank_id);
        $this->get('/')->assertInertia(fn (Assert $page) => $page->where('jobPostings.data.0.rank_name', 'Second Officer'));
    }

    public function test_admin_can_assign_and_clear_a_catalog_principal_on_a_posting(): void
    {
        $rank = Rank::create(['rank_name' => 'Chief Officer']);
        $principal = Principal::create(['principal_name' => 'Ocean Fleet']);
        $this->actingAs(User::factory()->create(['role' => 'admin']));
        $payload = ['rank_id' => $rank->id, 'description' => 'An open position.'];
        $store = route('admin.job-postings.store');

        $this->post($store, [...$payload, 'principal_id' => $principal->id + 1])
            ->assertSessionHasErrors('principal_id');
        $this->post($store, [...$payload, 'principal_id' => (string) $principal->id])
            ->assertSessionHasNoErrors();

        $posting = JobPosting::sole();
        $this->assertSame($principal->id, $posting->principal_id);
        $this->get(route('admin.job-postings.index'))->assertInertia(fn (Assert $page) => $page
            ->where('principals.0.id', $principal->id)
            ->where('jobPostings.0.principal_id', $principal->id)
            ->where('jobPostings.0.principal.principal_name', $principal->principal_name));

        $this->put(route('admin.job-postings.update', $posting), [...$payload, 'principal_id' => ''])
            ->assertSessionHasNoErrors();
        $this->assertNull($posting->fresh()->principal_id);
    }

    public function test_available_slots_accepts_only_positive_whole_numbers_when_supplied(): void
    {
        $rank = Rank::create(['rank_name' => 'Chief Officer']);
        $this->actingAs(User::factory()->create(['role' => 'admin']));
        $payload = ['rank_id' => $rank->id, 'description' => 'An open position.'];

        foreach ([0, -1, 2.5, 'three'] as $invalid) {
            $this->post(route('admin.job-postings.store'), [...$payload, 'available_slots' => $invalid])
                ->assertSessionHasErrors('available_slots');
        }

        $this->assertDatabaseCount('job_postings', 0);
        $this->post(route('admin.job-postings.store'), [...$payload, 'available_slots' => null])
            ->assertSessionHasNoErrors();
        $this->assertNull(JobPosting::sole()->available_slots);
    }

    public function test_admin_listing_sorts_by_creation_date_descending(): void
    {
        $this->actingAs(User::factory()->create(['role' => 'admin']));

        $jobs = collect([
            [2, '2026-12-02 08:00:00'],
            [5, '2026-12-01 18:00:00'],
            [null, '2026-12-02 14:00:00'],
            [1, '2026-12-02 08:00:00'],
        ])->mapSpread(fn ($slots, $createdAt) => JobPosting::query()->forceCreate([
            'rank_name' => 'Chief Officer',
            'description' => 'Opening.',
            'available_slots' => $slots,
            'created_at' => $createdAt,
        ]));

        $this->get(route('admin.job-postings.index'))->assertInertia(fn (Assert $page) => $page
            ->has('jobPostings', 4)
            ->where('jobPostings.0.id', $jobs[2]->id)
            ->where('jobPostings.0.created_at', $jobs[2]->created_at->toISOString())
            ->where('jobPostings.1.id', $jobs[3]->id)
            ->where('jobPostings.2.id', $jobs[0]->id)
            ->where('jobPostings.3.id', $jobs[1]->id));
    }

    public function test_posting_requires_a_signed_in_user_and_an_existing_rank(): void
    {
        $list = route('admin.job-postings.index');
        $store = route('admin.job-postings.store');

        $this->get($list)->assertRedirect(route('admin.login'));
        $this->post($store)->assertRedirect(route('admin.login'));

        $this->actingAs(User::factory()->create(['role' => 'admin']))
            ->from($list)->post($store, ['rank_id' => 999, 'description' => 'A description.'])
            ->assertRedirect($list)->assertSessionHasErrors('rank_id');

        $this->assertDatabaseCount('job_postings', 0);
    }

    public function test_only_admins_can_remove_a_posting_and_its_endorsements(): void
    {
        $posting = JobPosting::create(['rank_name' => 'Chief Officer', 'description' => 'Job opening.']);
        $endorsement = $posting->endorsements()->create([
            'seafarer_name' => 'Ana Seafarer',
            'applied_rank' => $posting->rank_name,
            'endorsed_at' => now(),
        ]);
        $list = route('admin.job-postings.index');
        $remove = route('admin.job-postings.destroy', $posting);

        $this->delete($remove)->assertRedirect(route('admin.login'));
        $this->actingAs(User::factory()->create(['role' => 'staff']))->get($list)
            ->assertInertia(fn (Assert $page) => $page->where('canRemove', false));
        $this->delete($remove)->assertForbidden();
        $this->assertModelExists($posting);
        $this->assertModelExists($endorsement);

        $this->actingAs(User::factory()->create(['role' => 'admin']))->get($list)
            ->assertInertia(fn (Assert $page) => $page->where('canRemove', true));
        $this->delete($remove)->assertRedirect($list)->assertSessionHas('success', 'Job posting removed.');
        $this->assertModelMissing($posting);
        $this->assertModelMissing($endorsement);
        $this->get('/')->assertInertia(fn (Assert $page) => $page->has('jobPostings.data', 0));
    }

    public function test_homepage_lists_four_open_jobs_per_page_newest_first(): void
    {
        foreach (range(1, 7) as $number) {
            JobPosting::create([
                'rank_name' => 'Able Seafarer',
                'description' => "Opening {$number}",
                'is_open' => $number !== 7,
            ]);
        }

        $this->get('/')->assertInertia(fn (Assert $page) => $page
            ->has('jobPostings.data', 4)
            ->where('jobPostings.total', 6)
            ->where('jobPostings.data.0.description', 'Opening 6')
            ->where('jobPostings.data.3.description', 'Opening 3')
            ->where('jobPostings.data.0.available_slots', null));

        $this->get('/homepage?jobs_page=2')->assertInertia(fn (Assert $page) => $page
            ->has('jobPostings.data', 2)
            ->where('jobPostings.current_page', 2)
            ->where('jobPostings.data.0.description', 'Opening 2')
            ->where('jobPostings.data.1.description', 'Opening 1'));
    }

    public function test_homepage_searches_open_jobs_by_rank_or_description_and_preserves_the_filter(): void
    {
        $postings = [
            ['Deck Officer', 'Navigation duties', true],
            ['Able Seafarer', 'Assist on deck', true],
            ['Deck Cadet', 'Training berth', true],
            ['Deck Foreman', 'Offshore support', true],
            ['Deck Rating', 'Safety rounds', true],
            ['Deck Supervisor', 'Closed position', false],
            ['Chief Engineer', 'Engine room duties', true],
        ];

        foreach ($postings as [$rank, $description, $open]) {
            JobPosting::create(['rank_name' => $rank, 'description' => $description, 'is_open' => $open]);
        }

        $this->get('/homepage?jobs_search=%20DECK%20')->assertInertia(fn (Assert $page) => $page
            ->where('jobSearch', 'DECK')
            ->has('jobPostings.data', 4)
            ->where('jobPostings.total', 5)
            ->where('jobPostings.data.3.rank_name', 'Able Seafarer')
            ->where('jobPostings.next_page_url', route('homepage', ['jobs_search' => 'DECK', 'jobs_page' => 2])));

        $this->get('/homepage?jobs_search=DECK&jobs_page=2')->assertInertia(fn (Assert $page) => $page
            ->has('jobPostings.data', 1)
            ->where('jobPostings.data.0.rank_name', 'Deck Officer'));

        $this->get('/?jobs_search=%25')->assertInertia(fn (Assert $page) => $page
            ->where('jobSearch', '%')
            ->has('jobPostings.data', 0));
    }
}
