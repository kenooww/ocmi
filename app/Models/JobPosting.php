<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class JobPosting extends Model
{
    public const MAX_AVAILABLE_SLOTS = 4294967295;

    protected $fillable = ['rank_id', 'rank_name', 'principal_id', 'description', 'available_slots', 'is_open'];

    protected function casts(): array
    {
        return ['is_open' => 'boolean', 'available_slots' => 'integer'];
    }

    public function principal(): BelongsTo
    {
        return $this->belongsTo(Principal::class);
    }

    public function endorsements(): HasMany
    {
        return $this->hasMany(JobEndorsement::class);
    }
}
