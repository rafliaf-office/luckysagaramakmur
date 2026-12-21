<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\Terminal;
use Illuminate\Database\Seeder;

class TerminalSeeder extends Seeder
{
    public function run(): void
    {
        $terminals = [
            [
                'terminal_slug' => 'jamrud',
                'terminal_name' => 'Jamrud',
                'terminal_second_name' => 'Terminal Jamrud',
                'terminal_code' => 'JMR',
            ],
            [
                'terminal_slug' => 'nilam',
                'terminal_name' => 'Nilam',
                'terminal_second_name' => 'Terminal Nilam',
                'terminal_code' => 'NLM',
            ],
            [
                'terminal_slug' => 'mirah',
                'terminal_name' => 'Mirah',
                'terminal_second_name' => 'Terminal Mirah',
                'terminal_code' => 'MRH',
            ],
        ];

        foreach ($terminals as $terminal) {
            Terminal::updateOrCreate(
                ['terminal_slug' => $terminal['terminal_slug']],
                $terminal
            );
        }
    }
}
