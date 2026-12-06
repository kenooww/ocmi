<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\JobPosting;
use App\Models\Principal;
use App\Models\Rank;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class JobPostingController extends Controller
{
    public function index(Request $request): Response
    {
        return Inertia::render('Admin/JobPostings', [
            'ranks' => Rank::query()->orderBy('rank_name')->get(['id', 'rank_name']),
            'principals' => Principal::query()->orderBy('principal_name')->get(['id', 'principal_name']),
            'jobPostings' => JobPosting::query()
                ->select(['id', 'rank_id', 'rank_name', 'principal_id', 'description', 'available_slots', 'is_open', 'created_at'])
                ->with('principal:id,principal_name')
                ->withCount(['endorsements' => fn ($query) => $query->whereNotNull('endorsed_at')])
                ->latest('created_at')
                ->orderByDesc('id')
                ->get(),
            'canRemove' => $request->user()->role === 'admin',
            'statusMessage' => $request->session()->get('success'),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        JobPosting::create($this->postingData($request));

        return back()->with('success', 'Job published on the homepage.');
    }

    public function update(Request $request, JobPosting $jobPosting): RedirectResponse
    {
        $data = $this->postingData($request, minimumSlots: 0);
        $expected = $request->validate(['previous_available_slots' => ['nullable', 'integer', 'min:0', 'max:'.JobPosting::MAX_AVAILABLE_SLOTS]]);

        DB::transaction(function () use ($jobPosting, $data, $expected) {
            $posting = JobPosting::query()->lockForUpdate()->findOrFail($jobPosting->id);

            if (array_key_exists('available_slots', $data) && array_key_exists('previous_available_slots', $expected)
                && (string) $expected['previous_available_slots'] !== (string) $posting->available_slots) {
                throw ValidationException::withMessages([
                    'available_slots' => 'The slot count changed. Reload the posting before changing the count.',
                ]);
            }

            if (isset($data['available_slots']) && (int) $data['available_slots'] === 0) {
                $data['is_open'] = false;
            }

            $posting->update($data);
        }, 3);

        return back()->with('success', 'Job posting updated.');
    }

    public function updateStatus(Request $request, JobPosting $jobPosting): RedirectResponse
    {
        $open = $request->boolean('is_open');
        $request->validate(['is_open' => ['required', 'boolean']]);

        DB::transaction(function () use ($jobPosting, $open) {
            $posting = JobPosting::query()->lockForUpdate()->findOrFail($jobPosting->id);
            if ($open && $posting->available_slots === 0) {
                throw ValidationException::withMessages(['is_open' => 'Add available slots before reopening this job.']);
            }

            $posting->update(['is_open' => $open]);
        }, 3);

        return back()->with('success', $open ? 'Job reopened on the homepage.' : 'Job closed.');
    }

    public function destroy(JobPosting $jobPosting): RedirectResponse
    {
        $jobPosting->delete();

        return redirect()->route('admin.job-postings.index')->with('success', 'Job posting removed.');
    }

    private function postingData(Request $request, int $minimumSlots = 1): array
    {
        $data = $request->validate([
            'rank_id' => ['required', 'integer'],
            'principal_id' => ['nullable', 'integer', 'exists:principals,id'],
            'description' => ['required', 'string', 'max:5000'],
            'available_slots' => ['nullable', 'integer', "min:{$minimumSlots}", 'max:'.JobPosting::MAX_AVAILABLE_SLOTS],
        ]);

        $rank = Rank::find($data['rank_id']);
        if (! $rank) {
            throw ValidationException::withMessages(['rank_id' => 'Select a rank from the available ranks.']);
        }

        // Keep the published title if the rank is later removed from the catalog.
        return [...$data, 'rank_name' => $rank->rank_name];
    }
}
