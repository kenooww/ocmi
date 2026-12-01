<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\JobPosting;
use App\Models\Rank;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class JobPostingController extends Controller
{
    public function index(Request $request): Response
    {
        return Inertia::render('Admin/JobPostings', [
            'ranks' => Rank::query()->orderBy('rank_name')->get(['id', 'rank_name']),
            'jobPostings' => JobPosting::query()->latest('id')
                ->get(['id', 'rank_id', 'rank_name', 'description', 'available_slots', 'is_open']),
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
        $jobPosting->update($this->postingData($request));

        return back()->with('success', 'Job posting updated.');
    }

    public function updateStatus(Request $request, JobPosting $jobPosting): RedirectResponse
    {
        $jobPosting->update($request->validate(['is_open' => ['required', 'boolean']]));

        return back()->with('success', $jobPosting->is_open ? 'Job reopened on the homepage.' : 'Job closed.');
    }

    private function postingData(Request $request): array
    {
        $data = $request->validate([
            'rank_id' => ['required', 'integer'],
            'description' => ['required', 'string', 'max:5000'],
            'available_slots' => ['nullable', 'integer', 'min:1', 'max:4294967295'],
        ]);

        $rank = Rank::find($data['rank_id']);
        if (! $rank) {
            throw ValidationException::withMessages(['rank_id' => 'Select a rank from the available ranks.']);
        }

        // Keep the published title if the rank is later removed from the catalog.
        return [...$data, 'rank_name' => $rank->rank_name];
    }
}
