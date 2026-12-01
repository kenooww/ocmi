<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\PayrollEntry;
use App\Models\PayrollPeriod;
use App\Models\SeafarerContract;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class PayrollController extends Controller
{
    private function eligibleContracts(Request $request)
    {
        $lifecycle = trim((string) $request->query('contract_status', ''));

        return SeafarerContract::query()
            ->with('client:id,name,first_name,middle_name,last_name')
            ->where('status', 'Signed')
            ->when($lifecycle !== '', fn ($query) => $query->where('contract_status', $lifecycle))
            ->orderBy('seafarer_name')
            ->get();
    }

    public function index(Request $request)
    {
        $search = trim((string) $request->query('search', ''));

        $periods = PayrollPeriod::query()
            ->withCount('entries')
            ->withSum('entries', 'net_pay')
            ->when($search !== '', fn ($query) => $query->where(function ($query) use ($search) {
                $query->where('period_name', 'like', "%{$search}%")
                    ->orWhere('period_code', 'like', "%{$search}%")
                    ->orWhere('status', 'like', "%{$search}%");
            }))
            ->latest()
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Admin/Payroll/Index', [
            'periods' => $periods,
            'filters' => ['search' => $search],
        ]);
    }

    public function create(Request $request)
    {
        $lifecycle = trim((string) $request->query('contract_status', ''));
        $contracts = $this->eligibleContracts($request);

        $seafarers = $contracts->map(function ($contract) {
            $name = $contract->seafarer_name ?: $contract->client?->name;
            $basic = is_numeric($contract->basic_monthly_salary) ? (float) $contract->basic_monthly_salary : 0;
            $overtime = is_numeric($contract->overtime) ? (float) $contract->overtime : 0;
            $leave = is_numeric($contract->leave_pay) ? (float) $contract->leave_pay : 0;
            $allotment = is_numeric($contract->allotment_amount) ? (float) $contract->allotment_amount : 0;

            return [
                'contract_id' => $contract->id,
                'client_id' => $contract->client_id,
                'seafarer_name' => $name ?: 'Not set',
                'position' => $contract->position,
                'vessel_name' => $contract->vessel_name,
                'principal_name' => $contract->principal_name,
                'contract_status' => $contract->contract_status,
                'basic_monthly_salary' => $basic,
                'overtime' => $overtime,
                'leave_pay' => $leave,
                'allotment_amount' => $allotment,
                'net_pay' => $basic + $overtime + $leave,
            ];
        })->values();

        return Inertia::render('Admin/Payroll/Create', [
            'seafarers' => $seafarers,
            'contract_status' => $lifecycle,
            'suggested_code' => 'PAY-'.now()->format('Y-m').'-'.str_pad((string) (PayrollPeriod::count() + 1), 3, '0', STR_PAD_LEFT),
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'period_name' => ['required', 'string', 'max:255'],
            'period_code' => ['nullable', 'string', 'max:100', 'unique:payroll_periods,period_code'],
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after_or_equal:start_date'],
            'status' => ['required', 'in:Draft,Processing,Completed'],
            'notes' => ['nullable', 'string'],
            'entries' => ['required', 'array', 'min:1'],
            'entries.*.contract_id' => ['required', 'integer', 'exists:seafarer_contracts,id'],
            'entries.*.client_id' => ['nullable', 'integer', 'exists:clients,id'],
            'entries.*.seafarer_name' => ['required', 'string', 'max:255'],
            'entries.*.position' => ['nullable', 'string', 'max:255'],
            'entries.*.vessel_name' => ['nullable', 'string', 'max:255'],
            'entries.*.principal_name' => ['nullable', 'string', 'max:255'],
            'entries.*.contract_status' => ['nullable', 'string', 'max:255'],
            'entries.*.basic_monthly_salary' => ['nullable', 'numeric', 'min:0'],
            'entries.*.overtime' => ['nullable', 'numeric', 'min:0'],
            'entries.*.leave_pay' => ['nullable', 'numeric', 'min:0'],
            'entries.*.allotment_amount' => ['nullable', 'numeric', 'min:0'],
            'entries.*.net_pay' => ['nullable', 'numeric', 'min:0'],
        ]);

        $period = DB::transaction(function () use ($data) {
            $period = PayrollPeriod::create([
                'period_name' => $data['period_name'],
                'period_code' => $data['period_code'] ?: null,
                'start_date' => $data['start_date'],
                'end_date' => $data['end_date'],
                'status' => $data['status'],
                'notes' => $data['notes'] ?? null,
                'created_by' => Auth::id(),
            ]);

            foreach ($data['entries'] as $entry) {
                PayrollEntry::create([
                    'payroll_period_id' => $period->id,
                    'client_id' => $entry['client_id'] ?? null,
                    'contract_id' => $entry['contract_id'],
                    'seafarer_name' => $entry['seafarer_name'],
                    'position' => $entry['position'] ?? null,
                    'vessel_name' => $entry['vessel_name'] ?? null,
                    'principal_name' => $entry['principal_name'] ?? null,
                    'contract_status' => $entry['contract_status'] ?? null,
                    'basic_monthly_salary' => $entry['basic_monthly_salary'] ?? 0,
                    'overtime' => $entry['overtime'] ?? 0,
                    'leave_pay' => $entry['leave_pay'] ?? 0,
                    'allotment_amount' => $entry['allotment_amount'] ?? 0,
                    'net_pay' => $entry['net_pay'] ?? 0,
                    'status' => 'Pending',
                ]);
            }

            return $period;
        });

        return redirect()->route('admin.payroll.show', $period)->with('success', 'Payroll period created successfully.');
    }

    public function show(PayrollPeriod $period)
    {
        $period->load(['entries', 'creator:id,name']);

        return Inertia::render('Admin/Payroll/Show', ['period' => $period]);
    }

    public function updateEntryStatus(Request $request, PayrollEntry $entry)
    {
        $data = $request->validate([
            'status' => ['required', 'in:Pending,Processed,Cancelled'],
        ]);

        $entry->update($data);

        return back()->with('success', 'Payroll entry status updated.');
    }

    public function destroy(PayrollPeriod $period)
    {
        $period->delete();
        return redirect()->route('admin.payroll.index')->with('success', 'Payroll period deleted successfully.');
    }
}
