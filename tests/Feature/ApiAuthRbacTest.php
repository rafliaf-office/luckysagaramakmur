<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\User;
use Database\Seeders\UserRoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class ApiAuthRbacTest extends TestCase
{
    use RefreshDatabase;

    public function test_all_seven_seeded_roles_can_login_and_fetch_profile(): void
    {
        $this->seed(UserRoleSeeder::class);

        $emails = [
            'superadmin@pbm.test' => 'superadmin',
            'admin@pbm.test' => 'admin_ops',
            'tally@pbm.test' => 'tally',
            'doc@pbm.test' => 'doc_officer',
            'security@pbm.test' => 'security',
            'finance@pbm.test' => 'finance',
            'customer@pbm.test' => 'customer',
        ];

        foreach ($emails as $email => $expectedRole) {
            $loginResponse = $this->postJson('/api/auth/login', [
                'email' => $email,
                'password' => 'password123',
            ]);

            $loginResponse
                ->assertOk()
                ->assertJsonPath('status', 'success')
                ->assertJsonPath('data.user.role', $expectedRole);

            $token = $loginResponse->json('data.token');
            $this->assertNotEmpty($token);

            $meResponse = $this->withToken($token)->getJson('/api/auth/me');
            $meResponse
                ->assertOk()
                ->assertJsonPath('data.user.email', $email)
                ->assertJsonPath('data.user.role', $expectedRole);
        }
    }

    public function test_inactive_user_cannot_login_and_is_blocked_mid_session(): void
    {
        $user = User::factory()->create([
            'email' => 'disabled@pbm.test',
            'password' => 'password123',
            'role' => UserRole::Tally,
            'is_active' => false,
        ]);

        $this->postJson('/api/auth/login', [
            'email' => 'disabled@pbm.test',
            'password' => 'password123',
        ])
            ->assertForbidden()
            ->assertJsonPath('message', 'Akun Anda dinonaktifkan. Hubungi Superadmin.')
            ->assertJsonPath('data.code', 'ACCOUNT_DISABLED');

        // Active user logs in, then gets deactivated mid-session
        $user->update(['is_active' => true]);
        $login = $this->postJson('/api/auth/login', [
            'email' => 'disabled@pbm.test',
            'password' => 'password123',
        ])->assertOk();

        $token = $login->json('data.token');

        $user->update(['is_active' => false]);

        $this->withToken($token)
            ->getJson('/api/auth/me')
            ->assertForbidden()
            ->assertJsonPath('data.code', 'ACCOUNT_DISABLED');
    }

    public function test_login_is_rate_limited_after_five_attempts(): void
    {
        User::factory()->create([
            'email' => 'ratelimit@pbm.test',
            'password' => 'password123',
            'role' => UserRole::Customer,
            'is_active' => true,
        ]);

        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/auth/login', [
                'email' => 'ratelimit@pbm.test',
                'password' => 'wrong-password',
            ])->assertUnauthorized();
        }

        $this->postJson('/api/auth/login', [
            'email' => 'ratelimit@pbm.test',
            'password' => 'wrong-password',
        ])->assertStatus(429);
    }

    public function test_logout_revokes_only_current_token_and_change_password_works(): void
    {
        $this->seed(UserRoleSeeder::class);

        $tab1Token = $this->postJson('/api/auth/login', [
            'email' => 'tally@pbm.test',
            'password' => 'password123',
            'device_name' => 'tab-1',
        ])->json('data.token');

        $tab2Token = $this->postJson('/api/auth/login', [
            'email' => 'tally@pbm.test',
            'password' => 'password123',
            'device_name' => 'tab-2',
        ])->json('data.token');

        $this->withToken($tab1Token)->postJson('/api/auth/logout')->assertOk();
        $this->app['auth']->forgetGuards();

        $this->withToken($tab1Token)->getJson('/api/auth/me')->assertUnauthorized();
        $this->withToken($tab2Token)->getJson('/api/auth/me')->assertOk();

        $this->withToken($tab2Token)->putJson('/api/auth/change-password', [
            'current_password' => 'password123',
            'password' => 'newpass1234',
            'password_confirmation' => 'newpass1234',
        ])->assertOk();

        $user = User::where('email', 'tally@pbm.test')->firstOrFail();
        $this->assertTrue(Hash::check('newpass1234', $user->password));
    }

    public function test_role_middleware_enforces_rbac_on_modules(): void
    {
        $this->seed(UserRoleSeeder::class);

        $financeToken = $this->postJson('/api/auth/login', [
            'email' => 'finance@pbm.test',
            'password' => 'password123',
        ])->json('data.token');

        $this->withToken($financeToken)->getJson('/api/modules/finance')->assertOk();
        $this->withToken($financeToken)->getJson('/api/modules/tally')->assertForbidden();
        $this->withToken($financeToken)->getJson('/api/admin/users')->assertForbidden();
    }
}
