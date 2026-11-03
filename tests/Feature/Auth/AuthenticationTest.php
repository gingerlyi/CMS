<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AuthenticationTest extends TestCase
{
    use RefreshDatabase;

    public function test_login_screen_can_be_rendered()
    {
        $response = $this->get('/login');

        $response->assertStatus(200);
    }

    public function test_password_reset_is_only_offered_when_email_can_actually_be_sent()
    {
        config(['mail.default' => 'log']);
        $this->get('/login')->assertInertia(fn (Assert $page) => $page->where('canResetPassword', false)->etc());

        config(['mail.default' => 'smtp']);
        $this->get('/login')->assertInertia(fn (Assert $page) => $page->where('canResetPassword', true)->etc());
    }

    public function test_password_reset_answers_in_indonesian()
    {
        $this->post('/forgot-password', ['email' => 'siapa@saja.id'])
            ->assertSessionHas('status', 'Kalau emailnya terdaftar, tautan atur ulang kata sandi sudah kami kirim.');
    }

    public function test_users_can_authenticate_using_the_login_screen()
    {
        $user = User::factory()->create();

        $response = $this->post('/login', [
            'email' => $user->email,
            'password' => 'password',
        ]);

        $this->assertAuthenticated();
        $response->assertRedirect(route('dashboard', absolute: false));
    }

    public function test_users_can_not_authenticate_with_invalid_password()
    {
        $user = User::factory()->create();

        $this->post('/login', [
            'email' => $user->email,
            'password' => 'wrong-password',
        ]);

        $this->assertGuest();
    }

    public function test_login_errors_are_in_indonesian()
    {
        app()->setLocale('id');
        $user = User::factory()->create();

        $this->post('/login', ['email' => $user->email, 'password' => 'wrong-password'])
            ->assertSessionHasErrors(['email' => 'Email atau kata sandi salah.']);
    }

    public function test_users_can_logout()
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->post('/logout');

        $this->assertGuest();
        $response->assertRedirect('/');
    }
}
