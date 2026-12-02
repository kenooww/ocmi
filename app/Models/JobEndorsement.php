<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class JobEndorsement extends Model
{
    protected $fillable = ['client_id', 'seafarer_name', 'applied_rank', 'principal_id', 'principal_name', 'endorsed_by', 'endorsed_at', 'endorsement_date'];

    protected function casts(): array
    {
        return ['endorsed_at' => 'datetime', 'endorsement_date' => 'date:Y-m-d'];
    }

    public function endorser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'endorsed_by');
    }
}
