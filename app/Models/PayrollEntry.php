<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PayrollEntry extends Model
{
    protected $fillable = [
        'payroll_period_id', 'client_id', 'contract_id', 'seafarer_name', 'position',
        'vessel_name', 'principal_name', 'contract_status', 'basic_monthly_salary',
        'overtime', 'leave_pay', 'allotment_amount', 'net_pay', 'status',
    ];

    protected $casts = [
        'basic_monthly_salary' => 'decimal:2',
        'overtime' => 'decimal:2',
        'leave_pay' => 'decimal:2',
        'allotment_amount' => 'decimal:2',
        'net_pay' => 'decimal:2',
    ];

    public function period(): BelongsTo
    {
        return $this->belongsTo(PayrollPeriod::class, 'payroll_period_id');
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    public function contract(): BelongsTo
    {
        return $this->belongsTo(SeafarerContract::class, 'contract_id');
    }
}
