import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeft, Trash2 } from 'lucide-react';
import AdminTabs from '@/Components/Admin/AdminTabs';

const formatDate = (value) => value
    ? new Date(`${String(value).slice(0, 10)}T00:00:00`).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
    : '—';

export default function PayrollShow({ period }) {
    const total = (period.entries || []).reduce((sum, entry) => sum + Number(entry.net_pay || 0), 0);

    const updateStatus = (entry, status) => {
        router.patch(route('admin.payroll.entries.status', entry.id), { status }, { preserveScroll: true });
    };

    const removePeriod = () => {
        if (confirm(`Delete payroll period ${period.period_name}?`)) {
            router.delete(route('admin.payroll.destroy', period.id));
        }
    };

    return (
        <AdminTabs activeTab="payroll" title={period.period_name}>
            <Head title={period.period_name} />
            <div className="mx-auto max-w-7xl space-y-5">
                <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <Link href={route('admin.payroll.index')} className="mb-2 inline-flex items-center gap-2 text-sm font-medium text-slate-500"><ArrowLeft size={15} /> Back to Payroll List</Link>
                        <h2 className="text-2xl font-semibold text-slate-900">{period.period_name}</h2>
                        <p className="mt-1 text-sm text-slate-500">{period.period_code || `Period #${period.id}`} · {formatDate(period.start_date)} — {formatDate(period.end_date)}</p>
                    </div>
                    <button type="button" onClick={removePeriod} className="inline-flex items-center gap-2 rounded border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50"><Trash2 size={16} /> Delete Period</button>
                </header>

                <div className="grid gap-4 sm:grid-cols-3">
                    <div className="rounded border border-slate-200 bg-white p-4 shadow-sm"><p className="text-xs font-semibold uppercase text-slate-500">Seafarers</p><p className="mt-1 text-2xl font-bold text-slate-900">{period.entries?.length || 0}</p></div>
                    <div className="rounded border border-slate-200 bg-white p-4 shadow-sm"><p className="text-xs font-semibold uppercase text-slate-500">Net Pay Total</p><p className="mt-1 text-2xl font-bold text-slate-900">{total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p></div>
                    <div className="rounded border border-slate-200 bg-white p-4 shadow-sm"><p className="text-xs font-semibold uppercase text-slate-500">Status</p><p className="mt-1 text-lg font-bold text-slate-900">{period.status}</p></div>
                </div>

                <section className="overflow-hidden rounded border border-slate-200 bg-white shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[1100px] text-sm">
                            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500"><tr><th className="border-b px-3 py-3">Seafarer</th><th className="border-b px-3 py-3">Position</th><th className="border-b px-3 py-3">Vessel</th><th className="border-b px-3 py-3">Lifecycle</th><th className="border-b px-3 py-3">Basic Salary</th><th className="border-b px-3 py-3">Overtime</th><th className="border-b px-3 py-3">Leave Pay</th><th className="border-b px-3 py-3">Allotment</th><th className="border-b px-3 py-3">Net Pay</th><th className="border-b px-3 py-3">Status</th></tr></thead>
                            <tbody className="divide-y divide-slate-100">
                                {period.entries?.length ? period.entries.map((entry) => (
                                    <tr key={entry.id}>
                                        <td className="px-3 py-3 font-semibold text-slate-800">{entry.seafarer_name}</td>
                                        <td className="px-3 py-3 text-slate-600">{entry.position || '—'}</td>
                                        <td className="px-3 py-3 text-slate-600">{entry.vessel_name || '—'}</td>
                                        <td className="px-3 py-3"><span className="rounded bg-slate-100 px-2 py-1 text-xs font-semibold">{entry.contract_status || 'Not set'}</span></td>
                                        <td className="px-3 py-3">{Number(entry.basic_monthly_salary || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                                        <td className="px-3 py-3">{Number(entry.overtime || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                                        <td className="px-3 py-3">{Number(entry.leave_pay || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                                        <td className="px-3 py-3">{Number(entry.allotment_amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                                        <td className="px-3 py-3 font-semibold">{Number(entry.net_pay || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                                        <td className="px-3 py-3"><select value={entry.status} onChange={(event) => updateStatus(entry, event.target.value)} className="rounded border-slate-300 py-1.5 text-xs"><option>Pending</option><option>Processed</option><option>Cancelled</option></select></td>
                                    </tr>
                                )) : (
                                    <tr><td colSpan="10" className="px-5 py-14 text-center text-sm text-slate-500">No seafarers in this payroll period.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>
        </AdminTabs>
    );
}
