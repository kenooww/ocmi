import { useRef, useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { CircleCheck, CircleX, Pencil, Ship } from 'lucide-react';
import AdminTabs from '@/Components/Admin/AdminTabs';
import InputError from '@/Components/InputError';

const emptyPosting = { rank_id: '', description: '', available_slots: '' };
const fieldClass = 'mt-1 block w-full rounded border-slate-300 text-sm focus:border-[#1F6F5C] focus:ring-[#1F6F5C]';
const actionClass = 'inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border shadow-sm transition hover:-translate-y-0.5 hover:shadow disabled:opacity-50';

export default function JobPostings({ ranks, jobPostings, statusMessage }) {
    const [editing, setEditing] = useState(null);
    const rankField = useRef(null);
    const form = useForm(emptyPosting);
    const status = useForm();

    const reset = () => {
        setEditing(null);
        form.reset();
        form.clearErrors();
    };

    const edit = (posting) => {
        setEditing(posting);
        form.setData({
            rank_id: String(posting.rank_id ?? ''),
            description: posting.description,
            available_slots: posting.available_slots ?? '',
        });
        form.clearErrors();
        rankField.current?.focus();
    };

    const save = (event) => {
        event.preventDefault();
        const options = { preserveScroll: true, onSuccess: reset };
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

    return (
        <AdminTabs activeTab="job-postings" title="Post Jobs">
            <Head title="Post Jobs" />
            <div className="w-full space-y-6">
                {statusMessage && (
                    <p role="status" className="rounded border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                        {statusMessage}
                    </p>
                )}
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
                            <label htmlFor="job-description" className="text-sm font-medium text-slate-700">Job description</label>
                            <textarea id="job-description" className={fieldClass} rows={5} maxLength={5000} value={form.data.description}
                                onChange={(event) => form.setData('description', event.target.value)} required
                                aria-invalid={Boolean(form.errors.description)} aria-describedby={form.errors.description ? 'job-description-error' : undefined} />
                            <InputError id="job-description-error" message={form.errors.description} className="mt-1" />
                        </div>
                        <div>
                            <label htmlFor="job-available-slots" className="text-sm font-medium text-slate-700">Available slots</label>
                            <input id="job-available-slots" type="number" min={1} max={4294967295} step={1} className={`${fieldClass} max-w-48`} value={form.data.available_slots}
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
                        <h2 id="job-postings-heading" className="border-b border-slate-200 p-5 text-lg font-semibold text-slate-900">Job postings</h2>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[640px] table-fixed border-collapse" aria-labelledby="job-postings-heading">
                                <colgroup>
                                    <col className="w-[18%]" />
                                    <col className="w-[49%]" />
                                    <col className="w-[13%]" />
                                    <col className="w-[9%]" />
                                    <col className="w-[11%]" />
                                </colgroup>
                                <thead>
                                    <tr className="border-b border-slate-200 bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                        <th scope="col" className="px-2 py-3 leading-tight">Rank</th>
                                        <th scope="col" className="px-2 py-3 leading-tight">Job description</th>
                                        <th scope="col" className="px-2 py-3 leading-tight">Available slots</th>
                                        <th scope="col" className="px-2 py-3 leading-tight">Status</th>
                                        <th scope="col" className="px-2 py-3 text-right leading-tight">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {jobPostings.length ? jobPostings.map((posting) => {
                                        const StatusIcon = posting.is_open ? CircleX : CircleCheck;
                                        const statusAction = posting.is_open ? 'Close job' : 'Reopen job';

                                        return (
                                            <tr key={posting.id} className="text-sm transition hover:bg-slate-50">
                                                <th scope="row" className="px-2 py-4 text-left font-medium">
                                                    <span className="inline-flex max-w-full items-center gap-1 rounded bg-[#F5EBDA] px-2 py-0.5 text-[11px] leading-tight text-[#8A642C]">
                                                        <Ship size={12} aria-hidden="true" className="shrink-0" />
                                                        <span className="break-words">{posting.rank_name}</span>
                                                    </span>
                                                </th>
                                                <td className="whitespace-pre-wrap break-words px-2 py-4 leading-snug text-slate-600">{posting.description}</td>
                                                <td className="px-2 py-4 text-slate-600 tabular-nums">{posting.available_slots ?? 'Not set'}</td>
                                                <td className="px-2 py-4">
                                                    <span className={`inline-flex rounded px-2 py-1 text-[11px] font-medium leading-tight ${posting.is_open ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                                                        {posting.is_open ? 'Open' : 'Closed'}
                                                    </span>
                                                </td>
                                                <td className="px-2 py-4">
                                                    <div className="flex flex-nowrap justify-end gap-1">
                                                        <button type="button" onClick={() => edit(posting)} disabled={form.processing}
                                                            title="Edit" aria-label={`Edit ${posting.rank_name} posting`}
                                                            className={`${actionClass} border-sky-100 bg-sky-50 text-sky-700 hover:border-sky-200 hover:bg-sky-100`}>
                                                            <Pencil size={13} aria-hidden="true" />
                                                        </button>
                                                        <button type="button" onClick={() => toggle(posting)} disabled={status.processing}
                                                            title={statusAction} aria-label={`${statusAction} for ${posting.rank_name}`}
                                                            className={`${actionClass} ${posting.is_open ? 'border-amber-100 bg-amber-50 text-amber-700 hover:border-amber-200 hover:bg-amber-100' : 'border-emerald-100 bg-emerald-50 text-emerald-700 hover:border-emerald-200 hover:bg-emerald-100'}`}>
                                                            <StatusIcon size={13} aria-hidden="true" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    }) : (
                                        <tr><td colSpan={5} className="px-5 py-12 text-center text-sm text-slate-500">No jobs posted yet.</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </section>
                </div>
            </div>
        </AdminTabs>
    );
}
