import { useEffect, useMemo, useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { ArrowLeft, Save } from 'lucide-react';
import AdminTabs from '@/Components/Admin/AdminTabs';

const today = new Date().toISOString().slice(0, 10);

export default function PayrollCreate({ seafarers = [], contract_status = '', suggested_code = '' }) {
    const [selectedContractIds, setSelectedContractIds] = useState(() => seafarers.map((seafarer) => seafarer.contract_id));
    const [lifecycleStatus, setLifecycleStatus] = useState(contract_status || '');

    useEffect(() => {
        setSelectedContractIds(seafarers.map((seafarer) => seafarer.contract_id));
    }, [seafarers]);

    const { data, setData, post, processing, errors, transform } = useForm({
        period_name: '',
        period_code: suggested_code,
        start_date: today,
        end_date: today,
        status: 'Draft',
        notes: '',
        entries: [],
    });

    const entries = useMemo(() => seafarers
        .filter((seafarer) => selectedContractIds.includes(seafarer.contract_id))
        .map((seafarer) => {
            const current = data.entries.find((entry) => entry.contract_id === seafarer.contract_id);
            return current || seafarer;
        }), [seafarers, selectedContractIds, data.entries]);

    const changeEntry = (contractId, key, value) => {
        setData('entries', entries.map((entry) => {
            if (entry.contract_id !== contractId) return entry;
            const updated = { ...entry, [key]: value };
            if (['basic_monthly_salary', 'overtime', 'leave_pay'].includes(key)) {
                updated.net_pay = (Number(updated.basic_monthly_salary) || 0) + (Number(updated.overtime) || 0) + (Number(updated.leave_pay) || 0);
            }
            return updated;
        }));
    };

    const filterByLifecycle = (value) => {
        setLifecycleStatus(value);
        router.get(route('admin.payroll.create'), { contract_status: value || undefined }, { preserveState: true, replace: true });
    };

    const toggleAll = () => {
        setSelectedContractIds(selectedContractIds.length === seafarers.length
            ? []
            : seafarers.map((seafarer) => seafarer.contract_id));
    };

    const submit = (event) => {
        event.preventDefault();
        transform((payload) => ({ ...payload, entries }));
        post(route('admin.payroll.store'));
    };

    return (
        <AdminTabs activeTab="payroll-create" title="Create Payroll Period">
            <Head title="Create Payroll Period" />
            <form onSubmit={submit} className="mx-auto max-w-7xl space-y-5">
                <header className="flex items-center justify-between">
                    <div>
                        <Link href={route('admin.payroll.index')} className="mb-2 inline-flex items-center gap-2 text-sm font-medium text-slate-500"><ArrowLeft size={15} /> Back to Payroll</Link>
                        <h2 className="text-2xl font-semibold text-slate-900">Create Payroll Period</h2>
                        <p className="mt-1 text-sm text-slate-500">Signed contracts are included; use the lifecycle filter to include end-of-contract seafarers.</p>
                    </div>
                    <button type="submit" disabled={processing || entries.length === 0} className="inline-flex items-center gap-2 rounded bg-[#0A2436] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
                        <Save size={16} /> {processing ? 'Saving...' : 'Create Period'}
                    </button>
                </header>

                <section className="rounded border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <label className="block"><span className="mb-1 block text-xs font-semibold text-slate-600">Period Name</span><input value={data.period_name} onChange={(event) => setData('period_name', event.target.value)} required className="w-full rounded border-slate-300 text-sm" /></label>
                        <label className="block"><span className="mb-1 block text-xs font-semibold text-slate-600">Period Code</span><input value={data.period_code} onChange={(event) => setData('period_code', event.target.value)} className="w-full rounded border-slate-300 text-sm" /></label>
                        <label className="block"><span className="mb-1 block text-xs font-semibold text-slate-600">Start Date</span><input type="date" value={data.start_date} onChange={(event) => setData('start_date', event.target.value)} required className="w-full rounded border-slate-300 text-sm" /></label>
                        <label className="block"><span className="mb-1 block text-xs font-semibold text-slate-600">End Date</span><input type="date" value={data.end_date} onChange={(event) => setData('end_date', event.target.value)} required className="w-full rounded border-slate-300 text-sm" /></label>
                        <label className="block"><span className="mb-1 block text-xs font-semibold text-slate-600">Status</span><select value={data.status} onChange={(event) => setData('status', event.target.value)} className="w-full rounded border-slate-300 text-sm"><option>Draft</option><option>Processing</option><option>Completed</option></select></label>
                        <label className="block sm:col-span-2"><span className="mb-1 block text-xs font-semibold text-slate-600">Notes</span><input value={data.notes} onChange={(event) => setData('notes', event.target.value)} className="w-full rounded border-slate-300 text-sm" /></label>
                        <label className="block"><span className="mb-1 block text-xs font-semibold text-slate-600">Contract Lifecycle</span><select value={lifecycleStatus} onChange={(event) => filterByLifecycle(event.target.value)} className="w-full rounded border-slate-300 text-sm"><option value="">All Signed Contracts</option><option value="Onboard">Onboard</option><option value="Extend">Extend</option><option value="End Contract">End Contract</option></select></label>
                    </div>
                    {Object.entries(errors).map(([key, message]) => <p key={key} className="mt-2 text-xs text-red-600">{message}</p>)}
                </section>

                <section className="overflow-hidden rounded border border-slate-200 bg-white shadow-sm">
                    <div className="flex items-center justify-between border-b px-4 py-3"><h3 className="text-sm font-bold text-slate-700">Signed Contract Seafarers</h3><button type="button" onClick={toggleAll} className="text-sm font-semibold text-[#8A642C]">{selectedContractIds.length === seafarers.length ? 'Clear All' : 'Select All'}</button></div>
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[1100px] text-sm">
                            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500"><tr><th className="border-b px-3 py-3">Include</th><th className="border-b px-3 py-3">Seafarer</th><th className="border-b px-3 py-3">Position</th><th className="border-b px-3 py-3">Vessel</th><th className="border-b px-3 py-3">Lifecycle</th><th className="border-b px-3 py-3">Basic Salary</th><th className="border-b px-3 py-3">Overtime</th><th className="border-b px-3 py-3">Leave Pay</th><th className="border-b px-3 py-3">Allotment</th><th className="border-b px-3 py-3">Net Pay</th></tr></thead>
                            <tbody className="divide-y divide-slate-100">
                                {seafarers.length ? seafarers.map((seafarer) => {
                                    const entry = entries.find((item) => item.contract_id === seafarer.contract_id) || seafarer;
                                    const selected = selectedContractIds.includes(seafarer.contract_id);
                                    return (
                                        <tr key={seafarer.contract_id} className={selected ? '' : 'opacity-50'}>
                                            <td className="px-3 py-3"><input type="checkbox" checked={selected} onChange={() => setSelectedContractIds((ids) => ids.includes(seafarer.contract_id) ? ids.filter((id) => id !== seafarer.contract_id) : [...ids, seafarer.contract_id])} className="rounded border-slate-300 text-[#B8863B]" /></td>
                                            <td className="px-3 py-3 font-semibold text-slate-800">{seafarer.seafarer_name}</td>
                                            <td className="px-3 py-3 text-slate-600">{seafarer.position || '—'}</td>
                                            <td className="px-3 py-3 text-slate-600">{seafarer.vessel_name || '—'}</td>
                                            <td className="px-3 py-3"><span className="rounded bg-slate-100 px-2 py-1 text-xs font-semibold">{seafarer.contract_status || 'Not set'}</span></td>
                                            {['basic_monthly_salary', 'overtime', 'leave_pay', 'allotment_amount', 'net_pay'].map((key) => (
                                                <td key={key} className="px-3 py-3"><input type="number" min="0" step="0.01" value={entry[key] ?? 0} disabled={key === 'net_pay'} onChange={(event) => changeEntry(seafarer.contract_id, key, event.target.value)} className="w-28 rounded border-slate-300 text-sm disabled:bg-slate-100" /></td>
                                            ))}
                                        </tr>
                                    );
                                }) : (
                                    <tr><td colSpan="10" className="px-5 py-14 text-center text-sm text-slate-500">No seafarers found with a signed contract{lifecycleStatus ? ` and lifecycle status ${lifecycleStatus}` : ''}.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </form>
        </AdminTabs>
    );
}
