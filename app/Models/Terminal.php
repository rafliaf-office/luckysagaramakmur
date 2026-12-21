<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Terminal extends Model
{
    protected $table = 'terminal';

    protected $primaryKey = 'terminal_id';

    protected $fillable = [
        'terminal_slug',
        'terminal_name',
        'terminal_second_name',
        'terminal_code',
    ];
}
