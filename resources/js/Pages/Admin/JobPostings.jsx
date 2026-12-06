import { useRef, useState } from 'react';
import { Description, DialogTitle } from '@headlessui/react';
import { Head, Link, useForm } from '@inertiajs/react';
import { ChevronLeft, ChevronRight, CircleCheck, CircleX, ClipboardCheck, Pencil, Search, Ship, Trash2, X } from 'lucide-react';
import AdminTabs from '@/Components/Admin/AdminTabs';
import InputError from '@/Components/InputError';
import Modal from '@/Components/Modal';

const emptyPosting = { rank_id: '', principal_id: '', description: '', available_slots: '' };
const fieldClass = 'mt-1 block w-full rounded border-slate-300 text-sm focus:border-[#1F6F5C] focus:ring-[#1F6F5C]';
const actionClass = 'inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border shadow-sm transition hover:-translate-y-0.5 hover:shadow disabled:opacity-50';
const pageButtonClass = 'inline-flex items-center gap-1 rounded border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 enabled:hover:bg-slate-50 disabled:opacity-50';
const postingsPerPage = 15;
const postedDate = new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeZone: 'Asia/Manila' });

export default function JobPostings({ ranks, principals, jobPostings, canRemove, statusMessage }) {
    const [editing, setEditing] = useState(null);
    const [postingToRemove, setPostingToRemove] = useState(null);
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const rankField = useRef(null);
    const searchField = useRef(null);
    const listingHeading = useRef(null);
    const form = useForm(emptyPosting);
    const status = useForm();
    const removal = useForm();
    const term = search.trim().toLowerCase();
    const matchingPostings = term ? jobPostings.filter(({ rank_name, description }) =>
        rank_name.toLowerCase().includes(term) || description.toLowerCase().includes(term)) : jobPostings;
    const total = matchingPostings.length;
    const pageCount = Math.max(1, Math.ceil(total / postingsPerPage));
    const currentPage = Math.min(page, pageCount);
    const start = (currentPage - 1) * postingsPerPage;
    const visiblePostings = matchingPostings.slice(start, start + postingsPerPage);

    const filterPostings = (value) => {
        setSearch(value);
        setPage(1);
    };

    const goToPage = (nextPage) => {
        setPage(nextPage);
        listingHeading.current?.focus();
    };

    const reset = () => {
        setEditing(null);
        form.reset();
        form.clearErrors();
    };

    const edit = (posting) => {
        setEditing(posting);
        form.setData({
            rank_id: String(posting.rank_id ?? ''),
            principal_id: String(posting.principal_id ?? ''),
            description: posting.description,
            available_slots: posting.available_slots ?? '',
        });
        form.clearErrors();
        rankField.current?.focus();
    };

    const save = (event) => {
        event.preventDefault();
        const options = { preserveScroll: true, onSuccess: reset };
        form.transform(({ available_slots, ...data }) => {
            if (!editing) return { ...data, available_slots };
            if (String(available_slots) === String(editing.available_slots ?? '')) return data;
            return { ...data, available_slots, previous_available_slots: editing.available_slots };
        });
        if (editing) {
            form.put(route('admin.job-postings.update', editing.id), options);
        } else {
            form.post(route('admin.job-postings.store'), options);
        }
    };

    const toggle = (posting) => {
        status.transform(() => ({ is_open: !posting.is_open }));
        status.patch(route('admin.job-postings.status.update', posting.id), { preserveScroll: true });
    };

    const remove = () => {
        removal.delete(route('admin.job-postings.destroy', postingToRemove.id), {
            preserveScroll: true,
            onSuccess: () => {
                if (editing?.id === postingToRemove.id) reset();
                setPostingToRemove(null);
            },
        });
    };

    return (
        <AdminTabs activeTab="job-postings" title="Post Jobs">
            <Head title="Post Jobs" />
            <div className="w-full space-y-6">
                {statusMessage && (
                    <p role="status" className="rounded border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                        {statusMessage}
                    </p>
                )}
                <InputError message={status.errors.is_open} role="alert" />
                <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem] xl:items-start">
                    <form onSubmit={save} className="w-full min-w-0 space-y-4 rounded border border-slate-200 bg-white p-5 shadow-sm sm:max-w-md sm:justify-self-end xl:col-start-2 xl:row-start-1 xl:max-w-none">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <h2 className="text-lg font-semibold text-[#16222B]">{editing ? 'Edit job posting' : 'Post a job'}</h2>
                            <Link href={route('home') + '#jobs'} className="text-sm font-medium text-[#1F6F5C] hover:underline">
                                View homepage jobs
                            </Link>
                        </div>
                        <div>
                            <label htmlFor="job-rank" className="text-sm font-medium text-slate-700">Rank</label>
                            <select id="job-rank" ref={rankField} className={fieldClass} value={form.data.rank_id}
                                onChange={(event) => form.setData('rank_id', event.target.value)} required
                                aria-invalid={Boolean(form.errors.rank_id)} aria-describedby={form.errors.rank_id ? 'job-rank-error' : undefined}>
                                <option value="">Select a rank</option>
                                {ranks.map((rank) => <option key={rank.id} value={rank.id}>{rank.rank_name}</option>)}
                            </select>
                            <InputError id="job-rank-error" message={form.errors.rank_id} className="mt-1" />
                            {ranks.length === 0 && <p className="mt-1 text-sm text-slate-600">
                                Add an available rank in <Link href={route('admin.ranks.index')} className="underline">Ranks</Link> to post a job.
                            </p>}
                            {editing && !editing.rank_id && <p className="mt-1 text-sm text-slate-600">
                                Select a current rank to replace the previous rank, {editing.rank_name}.
                            </p>}
                        </div>
                        <div>
                            <label htmlFor="job-principal" className="text-sm font-medium text-slate-700">Principal</label>
                            <select id="job-principal" className={fieldClass} value={form.data.principal_id}
                                onChange={(event) => form.setData('principal_id', event.target.value)}
                                aria-invalid={Boolean(form.errors.principal_id)} aria-describedby={form.errors.principal_id ? 'job-principal-error' : undefined}>
                                <option value="">Select a principal (optional)</option>
                                {principals.map((principal) => <option key={principal.id} value={principal.id}>{principal.principal_name}</option>)}
                            </select>
                            <InputError id="job-principal-error" message={form.errors.principal_id} className="mt-1" />
                        </div>
                        <div>
                            <label htmlFor="job-description" className="text-sm font-medium text-slate-700">Job description</label>
                            <textarea id="job-description" className={fieldClass} rows={5} maxLength={5000} value={form.data.description}
                                onChange={(event) => form.setData('description', event.target.value)} required
                                aria-invalid={Boolean(form.errors.description)} aria-describedby={form.errors.description ? 'job-description-error' : undefined} />
                            <InputError id="job-description-error" message={form.errors.description} className="mt-1" />
                        </div>
                        <div>
                            <label htmlFor="job-available-slots" className="text-sm font-medium text-slate-700">Available slots</label>
                            <input id="job-available-slots" type="number" min={editing ? 0 : 1} max={4294967295} step={1} className={`${fieldClass} max-w-48`} value={form.data.available_slots}
                                onChange={(event) => form.setData('available_slots', event.target.value)}
                                aria-invalid={Boolean(form.errors.available_slots)} aria-describedby={form.errors.available_slots ? 'job-available-slots-error' : undefined} />
                            <InputError id="job-available-slots-error" message={form.errors.available_slots} className="mt-1" />
                        </div>
                        <div className="flex flex-wrap gap-3">
                            <button type="submit" disabled={form.processing || ranks.length === 0}
                                className="rounded bg-[#1F6F5C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#175747] disabled:opacity-50">
                                {editing ? 'Save changes' : 'Publish job'}
                            </button>
                            {editing && <button type="button" onClick={reset} disabled={form.processing}
                                className="rounded border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700">Cancel</button>}
                        </div>
                    </form>
                    <section className="min-w-0 overflow-hidden rounded border border-slate-200 bg-white shadow-sm xl:col-start-1 xl:row-start-1" aria-labelledby="job-postings-heading">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-5">
                            <h2 id="job-postings-heading" ref={listingHeading} tabIndex={-1} className="text-lg font-semibold text-slate-900">Job postings</h2>
                            <div role="search" aria-label="Filter job postings" className="relative w-full sm:max-w-xs">
                                <label htmlFor="job-postings-search" className="sr-only">Search by rank or description</label>
                                <Search size={17} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                <input id="job-postings-search" type="search" ref={searchField}
                                    value={search} onChange={(event) => filterPostings(event.target.value)}
                                    placeholder="Search by rank or description" aria-controls="job-postings-table"
                                    className="w-full rounded border-slate-300 py-2.5 pl-10 pr-10 text-sm text-slate-800 shadow-sm focus:border-[#B8863B] focus:ring-[#B8863B] [&::-webkit-search-cancel-button]:hidden" />
                                {search && <button type="button" aria-label="Clear job search"
                                    onClick={() => { filterPostings(''); searchField.current?.focus(); }}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700">
                                    <X size={16} aria-hidden="true" />
                                </button>}
                            </div>
                        </div>
                        <div className="overflow-x-auto">
                            <table id="job-postings-table" className="w-full min-w-[760px] table-fixed border-collapse" aria-labelledby="job-postings-heading">
                                <colgroup>
                                    <col className="w-[19%]" />
                                    <col className="w-[16%]" />
                                    <col className={canRemove ? 'w-[15%]' : 'w-[19%]'} />
                                    <col className="w-[12%]" />
                                    <col className="w-[12%]" />
                                    <col className="w-[9%]" />
                                    <col className={canRemove ? 'w-[17%]' : 'w-[13%]'} />
                                </colgroup>
                                <thead>
                                    <tr className="border-b border-slate-200 bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                        <th scope="col" className="px-2 py-3 leading-tight">Rank</th>
                                        <th scope="col" className="px-2 py-3 leading-tight">Principal</th>
                                        <th scope="col" className="px-2 py-3 leading-tight">Job description</th>
                                        <th scope="col" className="px-2 py-3 leading-tight">Available slots</th>
                                        <th scope="col" aria-sort="descending" className="px-2 py-3 leading-tight">Date created</th>
                                        <th scope="col" className="px-2 py-3 leading-tight">Status</th>
                                        <th scope="col" className="px-2 py-3 text-right leading-tight">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {visiblePostings.length ? visiblePostings.map((posting) => {
                                        const StatusIcon = posting.is_open ? CircleX : CircleCheck;
                                        const statusAction = posting.is_open ? 'Close job' : 'Reopen job';
                                        const endorsementAction = posting.is_open ? 'Proceed to endorse' : 'View endorsements';

                                        return (
                                            <tr key={posting.id} className="text-sm transition hover:bg-slate-50">
                                                <th scope="row" className="px-2 py-4 text-left font-medium">
                                                    <span className="inline-flex max-w-full items-center gap-1 rounded bg-[#F5EBDA] px-2 py-0.5 text-[11px] leading-tight text-[#8A642C]">
                                                        <Ship size={12} aria-hidden="true" className="shrink-0" />
                                                        <span className="break-words">{posting.rank_name}</span>
                                                    </span>
                                                    <p className="mt-1 text-xs text-slate-600">{posting.endorsements_count} endorsed</p>
                                                </th>
                                                <td className="break-words px-2 py-4 leading-snug text-slate-600">{posting.principal?.principal_name ?? 'Not set'}</td>
                                                <td className="whitespace-pre-wrap break-words px-2 py-4 leading-snug text-slate-600">{posting.description}</td>
                                                <td className="px-2 py-4 text-slate-600 tabular-nums">{posting.available_slots ?? 'Not set'}</td>
                                                <td className="px-2 py-4 text-xs leading-snug text-slate-600">
                                                    {posting.created_at
                                                        ? <time dateTime={posting.created_at}>{postedDate.format(new Date(posting.created_at))}</time>
                                                        : '—'}
                                                </td>
                                                <td className="px-2 py-4">
                                                    <span className={`inline-flex rounded px-2 py-1 text-[11px] font-medium leading-tight ${posting.is_open ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                                                        {posting.is_open ? 'Open' : 'Closed'}
                                                    </span>
                                                </td>
                                                <td className="px-2 py-4">
                                                    <div className="flex flex-nowrap justify-end gap-1">
                                                        <Link href={route('admin.job-postings.endorsements.index', posting.id)}
                                                            title={endorsementAction} aria-label={`${endorsementAction} for ${posting.rank_name}`}
                                                            className={`${actionClass} border-emerald-100 bg-emerald-50 text-emerald-700 hover:border-emerald-200 hover:bg-emerald-100`}>
                                                            <ClipboardCheck size={13} aria-hidden="true" />
                                                        </Link>
                                                        <button type="button" onClick={() => edit(posting)} disabled={form.processing}
                                                            title="Edit" aria-label={`Edit ${posting.rank_name} posting`}
                                                            className={`${actionClass} border-sky-100 bg-sky-50 text-sky-700 hover:border-sky-200 hover:bg-sky-100`}>
                                                            <Pencil size={13} aria-hidden="true" />
                                                        </button>
                                                        <button type="button" onClick={() => toggle(posting)} disabled={status.processing || (!posting.is_open && posting.available_slots === 0)}
                                                            title={statusAction} aria-label={`${statusAction} for ${posting.rank_name}`}
                                                            className={`${actionClass} ${posting.is_open ? 'border-amber-100 bg-amber-50 text-amber-700 hover:border-amber-200 hover:bg-amber-100' : 'border-emerald-100 bg-emerald-50 text-emerald-700 hover:border-emerald-200 hover:bg-emerald-100'}`}>
                                                            <StatusIcon size={13} aria-hidden="true" />
                                                        </button>
                                                        {canRemove && (
                                                            <button type="button" onClick={() => setPostingToRemove(posting)} disabled={removal.processing}
                                                                title="Remove job posting" aria-label={`Remove ${posting.rank_name} posting`}
                                                                className={`${actionClass} border-red-100 bg-red-50 text-red-700 hover:border-red-200 hover:bg-red-100`}>
                                                                <Trash2 size={13} aria-hidden="true" />
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    }) : (
                                        <tr><td colSpan={7} className="px-5 py-12 text-center text-sm text-slate-500">
                                            {term ? 'No job postings match your search.' : 'No jobs posted yet.'}
                                        </td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-5 py-3 text-sm text-slate-600">
                            <p role="status">
                                {total ? `Showing ${start + 1}–${start + visiblePostings.length} of ${total} ${term ? 'matching ' : ''}job ${total === 1 ? 'posting' : 'postings'}` : '0 job postings'}
                            </p>
                            {pageCount > 1 && (
                                <nav aria-label="Job posting pages" className="flex flex-wrap items-center gap-2">
                                    <button type="button" onClick={() => goToPage(currentPage - 1)} disabled={currentPage === 1}
                                        aria-controls="job-postings-table" className={pageButtonClass}>
                                        <ChevronLeft size={16} aria-hidden="true" /> Previous
                                    </button>
                                    <span className="tabular-nums">Page {currentPage} of {pageCount}</span>
                                    <button type="button" onClick={() => goToPage(currentPage + 1)} disabled={currentPage === pageCount}
                                        aria-controls="job-postings-table" className={pageButtonClass}>
                                        Next <ChevronRight size={16} aria-hidden="true" />
                                    </button>
                                </nav>
                            )}
                        </div>
                    </section>
                </div>
            </div>
            <Modal show={Boolean(postingToRemove)} maxWidth="md" closeable={!removal.processing} onClose={() => setPostingToRemove(null)}>
                <div className="p-6">
                    <DialogTitle className="text-lg font-semibold text-slate-900">Remove job posting?</DialogTitle>
                    <Description className="mt-2 break-words text-sm text-slate-600">
                        Removing the {postingToRemove?.rank_name} posting permanently deletes it and its endorsement records.
                    </Description>
                    <div className="mt-5 flex flex-wrap justify-end gap-2">
                        <button type="button" data-autofocus disabled={removal.processing} onClick={() => setPostingToRemove(null)}
                            className="rounded border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">
                            Cancel
                        </button>
                        <button type="button" disabled={removal.processing} onClick={remove}
                            className="rounded bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-50">
                            {removal.processing ? 'Removing…' : 'Remove job posting'}
                        </button>
                    </div>
                </div>
            </Modal>
        </AdminTabs>
    );
}
