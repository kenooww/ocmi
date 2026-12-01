<?php

namespace App\Http\Controllers;

use App\Models\JobPosting;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class HomepageController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $search = $request->query('jobs_search', '');
        $search = is_string($search) ? Str::limit(trim($search), 120, '') : '';
        $pattern = '%'.str_replace(['!', '%', '_'], ['!!', '!%', '!_'], $search).'%';

        $jobPostings = Schema::hasTable('job_postings')
            ? JobPosting::query()->where('is_open', true)
                ->when($search !== '', fn ($query) => $query->where(fn ($query) => $query
                    ->whereRaw("LOWER(rank_name) LIKE LOWER(?) ESCAPE '!'", [$pattern])
                    ->orWhereRaw("LOWER(description) LIKE LOWER(?) ESCAPE '!'", [$pattern])))
                ->latest('id')
                ->paginate(4, ['id', 'rank_name', 'description', 'available_slots'], 'jobs_page')
            : new LengthAwarePaginator([], 0, 4, 1, ['path' => $request->url(), 'pageName' => 'jobs_page']);

        return Inertia::render('Homepage', [
            'jobPostings' => $jobPostings->appends($search === '' ? [] : ['jobs_search' => $search]),
            'jobSearch' => $search,
        ]);
    }
}
