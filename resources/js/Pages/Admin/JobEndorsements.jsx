import { useState } from 'react';
import { Combobox, ComboboxButton, ComboboxInput, ComboboxOption, ComboboxOptions } from '@headlessui/react';
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Check, ChevronDown, Printer, Search } from 'lucide-react';
import AdminTabs from '@/Components/Admin/AdminTabs';
import InputError from '@/Components/InputError';

const endorsementDate = new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeZone: 'Asia/Manila' });
const fieldClass = 'mt-1 block w-full rounded border-slate-300 text-sm focus:border-[#1F6F5C] focus:ring-[#1F6F5C]';

function EndorsementRow({ endorsement, posting, principals, canEndorse, defaultDate }) {
    const form = useForm({ principal_id: '', endorsement_date: defaultDate });
    const formId = `endorse-${endorsement.id}`;
    const errorId = `${formId}-error`;
    const pending = !endorsement.endorsed_at;
    const recordedDate = endorsement.endorsement_date ?? endorsement.endorsed_at;
    const parameters = [posting.id, endorsement.id];
    const principal = posting.principal;

    const confirm = (event) => {
        event.preventDefault();
        form.transform(({ principal_id, ...data }) => principal ? data : { ...data, principal_id });
        form.patch(route('admin.job-postings.endorsements.update', parameters), { preserveScroll: true });
    };

    const remove = () => {
        if (!pending && !window.confirm(`Remove the endorsement for ${endorsement.seafarer_name}?`)) return;

        form.delete(route('admin.job-postings.endorsements.destroy', parameters), { preserveScroll: true });
    };

    return (
        <tr className="text-sm text-slate-600 transition hover:bg-slate-50">
            <th scope="row" className="break-words px-3 py-4 text-left font-medium text-slate-900">{endorsement.seafarer_name}</th>
            <td className="break-words px-3 py-4">{endorsement.applied_rank}</td>
            <td className="px-3 py-4">
                {pending ? (
                    <form id={formId} onSubmit={confirm}>
                        {principal ? <span className="break-words">{principal.principal_name}</span> : (
                            <>
                                <label htmlFor={`${formId}-principal`} className="sr-only">Principal for {endorsement.seafarer_name}</label>
                                <select id={`${formId}-principal`} required value={form.data.principal_id}
                                    onChange={(event) => form.setData('principal_id', event.target.value)}
                                    disabled={!canEndorse || form.processing || principals.length === 0}
                                    className={`${fieldClass} disabled:bg-slate-100`}
                                    aria-invalid={Boolean(form.errors.principal_id)} aria-describedby={form.errors.principal_id ? errorId : undefined}>
                                    <option value="">Select a principal</option>
                                    {principals.map((option) => <option key={option.id} value={option.id}>{option.principal_name}</option>)}
                                </select>
                            </>
                        )}
                        <InputError id={errorId} message={form.errors.principal_id} className="mt-1" role="alert" />
                    </form>
                ) : <span className="break-words">{endorsement.principal_name ?? 'Not recorded'}</span>}
            </td>
            <td className="px-3 py-4">
                {pending ? (
                    <>
                        <label htmlFor={`${formId}-date`} className="sr-only">Endorse date for {endorsement.seafarer_name}</label>
                        <input id={`${formId}-date`} form={formId} type="date" required value={form.data.endorsement_date}
                            onChange={(event) => form.setData('endorsement_date', event.target.value)}
                            disabled={!canEndorse || form.processing}
                            className={`${fieldClass} disabled:bg-slate-100`}
                            aria-invalid={Boolean(form.errors.endorsement_date)}
                            aria-describedby={form.errors.endorsement_date ? `${formId}-date-error` : undefined} />
                        <InputError id={`${formId}-date-error`} message={form.errors.endorsement_date} className="mt-1" role="alert" />
                    </>
                ) : <time dateTime={recordedDate}>{endorsementDate.format(new Date(recordedDate))}</time>}
            </td>
            <td className="px-3 py-4">
                <span className={`inline-flex rounded px-2 py-1 text-xs font-semibold ${pending ? 'bg-amber-50 text-amber-800' : 'bg-emerald-50 text-emerald-800'}`}>
                    {pending ? 'Pending' : 'Endorsed'}
                </span>
                {!pending && endorsement.endorser && <div className="mt-1 break-words text-xs">{endorsement.endorser.name}</div>}
            </td>
            <td className="px-3 py-4">
                <div className="flex flex-wrap items-center gap-2">
                    {pending && (
                        <button form={formId} type="submit" disabled={!canEndorse || !(principal || form.data.principal_id) || !form.data.endorsement_date || form.processing}
                            className="rounded bg-[#1F6F5C] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#175747] disabled:opacity-50">
                            Endorse
                        </button>
                    )}
                    <button type="button" onClick={remove} disabled={form.processing}
                        className={`rounded border px-2.5 py-1.5 text-xs font-semibold disabled:opacity-50 ${pending
                            ? 'border-slate-200 text-slate-700 hover:bg-slate-100'
                            : 'border-red-200 text-red-700 hover:bg-red-50'}`}
                        aria-label={pending ? `Remove ${endorsement.seafarer_name} from the table`
                            : `Remove endorsement for ${endorsement.seafarer_name}`}>
                        {pending ? 'Remove' : 'Remove endorsement'}
                    </button>
                </div>
                <InputError message={form.errors.endorsement} className="mt-1" role="alert" />
            </td>
        </tr>
    );
}

export default function JobEndorsements({ posting, eligibleSeafarers, principals, endorsements, defaultEndorsementDate, statusMessage }) {
    const form = useForm({ client_id: '' });
    const [search, setSearch] = useState('');
    const term = search.trim().toLowerCase();
    const candidates = eligibleSeafarers.filter(({ name, email }) =>
        name.toLowerCase().includes(term) || email.toLowerCase().includes(term));
    const selected = eligibleSeafarers.find((client) => client.id === form.data.client_id);
    const canEndorse = posting.is_open && posting.available_slots > 0;
    const confirmedCount = endorsements.filter((entry) => entry.endorsed_at).length;

    const submit = (event) => {
        event.preventDefault();
        form.post(route('admin.job-postings.endorsements.store', posting.id), {
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                setSearch('');
            },
        });
    };

    return (
        <AdminTabs activeTab="job-postings" title="Job Endorsements">
            <Head title={`Job Endorsements | ${posting.rank_name}`} />
            <div className="grid min-w-0 grid-cols-1 gap-5">
                <Link href={route('admin.job-postings.index')} className="inline-flex items-center gap-2 justify-self-start text-sm font-medium text-[#1F6F5C] hover:underline">
                    <ArrowLeft size={16} aria-hidden="true" /> Back to job postings
                </Link>
                {statusMessage && (
                    <p role="status" className="rounded border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{statusMessage}</p>
                )}
                <section className="rounded border border-slate-200 bg-white p-5 shadow-sm sm:p-6" aria-labelledby="endorsement-job-title">
                    <div className="flex flex-wrap items-center gap-3">
                        <h2 id="endorsement-job-title" className="break-words text-xl font-semibold text-slate-900">{posting.rank_name}</h2>
                        <span className={`rounded px-2 py-1 text-xs font-medium ${posting.is_open ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                            {posting.is_open ? 'Open' : 'Closed'}
                        </span>
                        <Link href={route('admin.job-postings.print', posting.id)}
                            className="ml-auto inline-flex items-center gap-2 rounded border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                            <Printer size={16} aria-hidden="true" /> Print job posting
                        </Link>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-600">{posting.description}</p>
                    <dl className="mt-4 flex flex-wrap gap-6 text-sm">
                        <div><dt className="text-slate-600">Available slots</dt><dd className="font-semibold text-slate-900">{posting.available_slots ?? 'Not set'}</dd></div>
                        <div><dt className="text-slate-600">Endorsed seafarers</dt><dd className="font-semibold text-slate-900">{confirmedCount}</dd></div>
                    </dl>
                </section>
                <section className="rounded border border-slate-200 bg-white p-5 shadow-sm sm:p-6" aria-labelledby="endorse-seafarer-title">
                    <h2 id="endorse-seafarer-title" className="text-lg font-semibold text-slate-900">Add a seafarer</h2>
                    <p className="mt-1 text-sm text-slate-600">Only approved applicants who applied for {posting.rank_name} are eligible.</p>
                    <InputError id="endorsement-error" message={form.errors.client_id} className="mt-2" role="alert" />
                    {!posting.is_open || posting.available_slots === 0 ? (
                        <p className="mt-3 text-sm text-slate-600">This posting is closed.</p>
                    ) : posting.available_slots == null ? (
                        <p className="mt-3 text-sm text-slate-600">Set the available slots on the job posting to start endorsing seafarers.</p>
                    ) : eligibleSeafarers.length === 0 ? (
                        <p className="mt-3 text-sm text-slate-600">No eligible seafarers are available for this posting.</p>
                    ) : (
                        <form onSubmit={submit} className="mt-4 flex flex-col items-end gap-3">
                            <div className="relative w-full min-w-0">
                                <label htmlFor="endorsement-client" className="text-sm font-medium text-slate-700">Approved seafarer</label>
                                <Combobox value={selected?.id ?? null} disabled={form.processing} immediate
                                    onChange={(id) => { form.setData('client_id', id ?? ''); setSearch(''); }}
                                    onClose={() => setSearch('')}>
                                    <div className="relative">
                                        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                                        <ComboboxInput id="endorsement-client" placeholder="Search by name or email"
                                            displayValue={() => selected ? `${selected.name} · ${selected.email}` : search}
                                            onChange={(event) => {
                                                setSearch(event.target.value);
                                                if (selected) form.setData('client_id', '');
                                            }}
                                            className={`${fieldClass} pl-9 pr-9`}
                                            aria-invalid={Boolean(form.errors.client_id)} aria-describedby={form.errors.client_id ? 'endorsement-error' : undefined} />
                                        <ComboboxButton type="button" aria-label="Show approved seafarers"
                                            className="absolute inset-y-0 right-0 flex items-center px-2 text-slate-500 hover:text-[#1F6F5C]">
                                            <ChevronDown size={18} aria-hidden="true" />
                                        </ComboboxButton>
                                        <ComboboxOptions modal={false}
                                        className="absolute inset-x-0 top-full z-10 mt-1 max-h-64 overflow-y-auto rounded border border-slate-200 bg-white py-1 shadow-lg outline-none">
                                            {candidates.length ? candidates.map((client) => (
                                                <ComboboxOption key={client.id} value={client.id}
                                                    className="group flex cursor-default items-center justify-between gap-3 px-3 py-2 text-sm text-slate-900 data-[focus]:bg-emerald-50">
                                                    <span className="min-w-0 break-words">
                                                        <span className="block font-medium">{client.name}</span>
                                                        <span className="block text-xs text-slate-600">{client.email}</span>
                                                    </span>
                                                    <Check size={16} className="invisible shrink-0 text-[#1F6F5C] group-data-[selected]:visible" aria-hidden="true" />
                                                </ComboboxOption>
                                            )) : (
                                                <ComboboxOption value={null} disabled className="px-3 py-2 text-sm text-slate-600">No matching seafarers</ComboboxOption>
                                            )}
                                        </ComboboxOptions>
                                    </div>
                                </Combobox>
                            </div>
                            <button type="submit" disabled={form.processing || !selected}
                                className="rounded bg-[#1F6F5C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#175747] disabled:opacity-50">
                                Add to table
                            </button>
                        </form>
                    )}
                </section>
                <section className="min-w-0 overflow-hidden rounded border border-slate-200 bg-white shadow-sm" aria-labelledby="endorsement-history-title">
                    <div className="border-b border-slate-200 p-5">
                        <h2 id="endorsement-history-title" className="text-lg font-semibold text-slate-900">Endorsement table</h2>
                        {canEndorse && principals.length === 0 && <p className="mt-1 text-sm text-slate-600">
                            Add a <Link href={route('admin.principals.index')} className="text-[#1F6F5C] underline">principal</Link> before confirming endorsements.
                        </p>}
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[900px] table-fixed border-collapse" aria-labelledby="endorsement-history-title">
                            <thead>
                                <tr className="border-b border-slate-200 bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                    <th scope="col" className="px-3 py-3">Seafarer</th>
                                    <th scope="col" className="px-3 py-3">Applied rank</th>
                                    <th scope="col" className="w-1/4 px-3 py-3">Principal</th>
                                    <th scope="col" className="px-3 py-3">Endorse date</th>
                                    <th scope="col" className="px-3 py-3">Status</th>
                                    <th scope="col" className="px-3 py-3">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {endorsements.length ? endorsements.map((endorsement) => (
                                    <EndorsementRow key={endorsement.id} endorsement={endorsement} posting={posting}
                                        principals={principals} canEndorse={canEndorse} defaultDate={defaultEndorsementDate} />
                                )) : <tr><td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-500">No seafarers added yet.</td></tr>}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>
        </AdminTabs>
    );
}
