import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { CalendarDays, Eye, Plus, Search, Trash2 } from 'lucide-react';
import AdminTabs from '@/Components/Admin/AdminTabs';

const formatDate = (value) => value
    ? new Date(`${String(value).slice(0, 10)}T00:00:00`).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
    : '—';

export default function PayrollIndex({ periods, filters = {} }) {
    const [search, setSearch] = useState(filters.search || '');

    const submitSearch = (event) => {
        event.preventDefault();
        router.get(route('admin.payroll.index'), { search: search.trim() || undefined }, { preserveState: true, replace: true });
    };

    const removePeriod = (period) => {
        if (confirm(`Delete payroll period ${period.period_name}?`)) {
            router.delete(route('admin.payroll.destroy', period.id), { preserveScroll: true });
        }
    };

    return (
        <AdminTabs activeTab="payroll" title="Payroll">
            <Head title="Payroll List" />
            <div className="mx-auto max-w-7xl space-y-5">
                <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="text-sm font-medium uppercase tracking-wider text-[#8A642C]">Admin</p>
                        <h2 className="mt-1 text-2xl font-semibold text-slate-900">Payroll List</h2>
                        <p className="mt-1 text-sm text-slate-500">Manage payroll periods and signed seafarer contracts.</p>
                    </div>
                    <Link href={route('admin.payroll.create')} className="inline-flex items-center justify-center gap-2 rounded bg-[#0A2436] px-4 py-2.5 text-sm font-semibold text-white">
                        <Plus size={17} /> Create Payroll Period
                    </Link>
                </header>

                <form onSubmit={submitSearch} className="flex gap-3 rounded border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search payroll period or status" className="w-full rounded border-slate-300 py-2.5 pl-10 text-sm" />
                    </div>
                    <button type="submit" className="rounded bg-[#B8863B] px-4 py-2.5 text-sm font-semibold text-white">Search</button>
                </form>

                <section className="overflow-hidden rounded border border-slate-200 bg-white shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[900px] border-collapse text-sm">
                            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                                <tr>
                                    <th className="border-b px-4 py-3">Payroll Period</th>
                                    <th className="border-b px-4 py-3">Period Date</th>
                                    <th className="border-b px-4 py-3">Seafarers</th>
                                    <th className="border-b px-4 py-3">Net Pay Total</th>
                                    <th className="border-b px-4 py-3">Status</th>
                                    <th className="border-b px-4 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {periods.data.length ? periods.data.map((period) => (
                                    <tr key={period.id} className="hover:bg-slate-50">
                                        <td className="px-4 py-4">
                                            <div className="font-semibold text-slate-800">{period.period_name}</div>
                                            <div className="mt-1 text-xs text-slate-500">{period.period_code || `Period #${period.id}`}</div>
                                        </td>
                                        <td className="px-4 py-4 text-slate-600"><span className="inline-flex items-center gap-2"><CalendarDays size={15} />{formatDate(period.start_date)} — {formatDate(period.end_date)}</span></td>
                                        <td className="px-4 py-4">{period.entries_count}</td>
                                        <td className="px-4 py-4 font-semibold text-slate-800">{Number(period.entries_sum_net_pay || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                                        <td className="px-4 py-4"><span className="rounded bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">{period.status}</span></td>
                                        <td className="px-4 py-4">
                                            <div className="flex justify-end gap-2">
                                                <Link href={route('admin.payroll.show', period.id)} className="inline-flex h-8 w-8 items-center justify-center rounded border border-sky-200 text-sky-700 hover:bg-sky-50" title="View"><Eye size={15} /></Link>
                                                <button type="button" onClick={() => removePeriod(period)} className="inline-flex h-8 w-8 items-center justify-center rounded border border-red-200 text-red-600 hover:bg-red-50" title="Delete"><Trash2 size={15} /></button>
                                            </div>
                                        </td>
                                    </tr>
                                )) : (
                                    <tr><td colSpan="6" className="px-5 py-14 text-center text-sm text-slate-500">No payroll periods found.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>
        </AdminTabs>
    );
}
