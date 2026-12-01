<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class JobPosting extends Model
{
    protected $fillable = ['rank_id', 'rank_name', 'description', 'available_slots', 'is_open'];

    protected function casts(): array
    {
        return ['is_open' => 'boolean', 'available_slots' => 'integer'];
    }
}
