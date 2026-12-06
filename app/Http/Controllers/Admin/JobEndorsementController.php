<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\JobEndorsement;
use App\Models\JobPosting;
use App\Models\Principal;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class JobEndorsementController extends Controller
{
    private const ENDORSEMENT_TIMEZONE = 'Asia/Manila';

    public function index(Request $request, JobPosting $jobPosting): Response
    {
        $jobPosting->load('principal:id,principal_name');

        return Inertia::render('Admin/JobEndorsements', [
            'posting' => $jobPosting->only(['id', 'rank_name', 'description', 'is_open', 'available_slots', 'principal']),
            'eligibleSeafarers' => $this->eligibleSeafarers($jobPosting)
                ->whereNotIn('id', $jobPosting->endorsements()->whereNotNull('client_id')->select('client_id')->getQuery())
                ->orderBy('name')
                ->orderBy('id')
                ->get(['id', 'name', 'email']),
            'principals' => Principal::query()->orderBy('principal_name')->get(['id', 'principal_name']),
            'endorsements' => $jobPosting->endorsements()
                ->with('endorser:id,name')
                ->latest('id')
                ->get(['id', 'client_id', 'seafarer_name', 'applied_rank', 'principal_name', 'endorsed_by', 'endorsed_at', 'endorsement_date']),
            'defaultEndorsementDate' => now(self::ENDORSEMENT_TIMEZONE)->toDateString(),
            'statusMessage' => $request->session()->get('success'),
        ]);
    }

    public function print(JobPosting $jobPosting): Response
    {
        $jobPosting->load('principal:id,principal_name');

        return Inertia::render('Admin/JobPostingPrint', [
            'posting' => $jobPosting->only(['id', 'rank_name', 'description', 'is_open', 'available_slots', 'principal', 'created_at']),
            'endorsements' => $jobPosting->endorsements()
                ->whereNotNull('endorsed_at')
                ->with('endorser:id,name')
                ->latest('id')
                ->get(['id', 'seafarer_name', 'applied_rank', 'principal_name', 'endorsed_by', 'endorsed_at', 'endorsement_date']),
        ]);
    }

    public function store(Request $request, JobPosting $jobPosting): RedirectResponse
    {
        $data = $request->validate(['client_id' => ['required', 'integer']]);

        $message = DB::transaction(function () use ($jobPosting, $data) {
            $posting = JobPosting::query()->lockForUpdate()->findOrFail($jobPosting->id);

            if ($posting->endorsements()->where('client_id', $data['client_id'])->exists()) {
                return 'This seafarer is already in the endorsement table.';
            }

            $this->ensureSlotsAvailable($posting, 'client_id');
            $client = $this->findEligibleSeafarer($posting, $data['client_id']);

            $posting->endorsements()->create([
                'client_id' => $client->id,
                'seafarer_name' => $client->name,
                'applied_rank' => $client->position_applied_for,
            ]);

            return 'Seafarer added to the endorsement table.';
        }, 3);

        return back()->with('success', $message);
    }

    public function update(Request $request, JobPosting $jobPosting, JobEndorsement $endorsement): RedirectResponse
    {
        $data = $request->validate([
            'principal_id' => ['nullable', 'integer'],
            'endorsement_date' => ['nullable', 'date_format:Y-m-d'],
        ]);

        $message = DB::transaction(function () use ($request, $jobPosting, $endorsement, $data) {
            $posting = JobPosting::query()->lockForUpdate()->findOrFail($jobPosting->id);
            $entry = $posting->endorsements()->findOrFail($endorsement->id);

            if ($entry->endorsed_at) {
                return 'This seafarer is already endorsed for this posting.';
            }

            $this->ensureSlotsAvailable($posting, 'endorsement');
            $client = $this->findEligibleSeafarer($posting, $entry->client_id, 'endorsement');
            $principalId = $posting->principal_id ?? $data['principal_id'] ?? null;
            $principal = Principal::query()->lockForUpdate()->find($principalId);

            if (! $principal) {
                throw ValidationException::withMessages(['principal_id' => 'Select a principal from the available principal records.']);
            }

            $entry->update([
                'seafarer_name' => $client->name,
                'applied_rank' => $client->position_applied_for,
                'principal_id' => $principal->id,
                'principal_name' => $principal->principal_name,
                'endorsed_by' => $request->user()->id,
                'endorsed_at' => now(),
                'endorsement_date' => $data['endorsement_date'] ?? now(self::ENDORSEMENT_TIMEZONE)->toDateString(),
            ]);

            $remaining = $posting->available_slots - 1;
            $posting->update(['available_slots' => $remaining, 'is_open' => $remaining > 0]);

            return $remaining > 0
                ? 'Seafarer endorsed.'
                : 'Seafarer endorsed. All slots are filled and the job is closed.';
        }, 3);

        return back()->with('success', $message);
    }

    public function destroy(JobPosting $jobPosting, JobEndorsement $endorsement): RedirectResponse
    {
        $message = DB::transaction(function () use ($jobPosting, $endorsement) {
            $posting = JobPosting::query()->lockForUpdate()->findOrFail($jobPosting->id);
            $entry = $posting->endorsements()->findOrFail($endorsement->id);
            $restoreSlot = $entry->endorsed_at !== null && $posting->available_slots !== null;

            if ($restoreSlot && $posting->available_slots === JobPosting::MAX_AVAILABLE_SLOTS) {
                throw ValidationException::withMessages([
                    'endorsement' => 'Reduce the posting’s slot count before restoring an additional slot.',
                ]);
            }

            $entry->delete();

            if ($restoreSlot) {
                $posting->increment('available_slots');

                return 'Endorsement removed. One available slot was restored.';
            }

            return $entry->endorsed_at ? 'Endorsement removed.' : 'Pending seafarer removed from the table.';
        }, 3);

        return back()->with('success', $message);
    }

    private function ensureSlotsAvailable(JobPosting $posting, string $field): void
    {
        if (! $posting->is_open || $posting->available_slots === 0) {
            throw ValidationException::withMessages([$field => 'This job posting is closed.']);
        }

        if ($posting->available_slots === null) {
            throw ValidationException::withMessages([$field => 'Set the available slots on the job posting before endorsing a seafarer.']);
        }
    }

    private function findEligibleSeafarer(JobPosting $posting, ?int $clientId, string $field = 'client_id'): Client
    {
        $client = $this->eligibleSeafarers($posting)->lockForUpdate()->find($clientId);
        if (! $client) {
            throw ValidationException::withMessages([$field => 'The seafarer must have an approved application for the posted rank.']);
        }

        return $client;
    }

    private function eligibleSeafarers(JobPosting $posting): Builder
    {
        return Client::query()
            ->whereRaw("UPPER(TRIM(application_status)) = 'APPROVED'")
            ->whereRaw('LOWER(TRIM(position_applied_for)) = LOWER(?)', [trim($posting->rank_name)]);
    }
}
