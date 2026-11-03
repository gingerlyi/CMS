<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\Service;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class DashboardTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_are_redirected_to_the_login_page()
    {
        $this->get('/dashboard')->assertRedirect('/login');
    }

    public function test_authenticated_users_can_visit_the_dashboard()
    {
        $this->actingAs($user = User::factory()->create());

        $this->get('/dashboard')->assertOk();
    }

    public function test_dashboard_reflects_real_orders()
    {
        $this->actingAs(User::factory()->create());
        $service = Service::create(['name' => 'Servis TV', 'category' => 'TV']);

        // A visitor orders through the website form...
        $this->post('/orders', ['service_id' => $service->id, 'name' => 'Budi', 'phone' => '0812', 'device' => 'TV LG', 'complaint' => 'Mati']);

        $this->get('/dashboard')->assertInertia(fn (Assert $page) => $page
            ->where('counts.baru', 1)
            ->where('daily.89.masuk', 1)
            ->where('topServices.0', ['label' => 'Servis TV', 'value' => 1])
            ->where('weekdays.'.(now()->dayOfWeekIso - 1), 1)
            ->where('newOrders.0.name', 'Budi')
            ->where('content.services', 1)
            ->etc());

        // ...and the admin finishes it.
        $this->put('/admin/orders/'.Order::first()->id, ['status' => 'selesai']);

        $this->get('/dashboard')->assertInertia(fn (Assert $page) => $page
            ->where('counts.selesai', 1)
            ->missing('counts.baru')
            ->where('daily.89.selesai', 1)
            ->has('newOrders', 0)
            ->etc());
    }

    public function test_orders_page_counts_every_status_even_when_filtered()
    {
        $this->actingAs(User::factory()->create());
        foreach (['baru', 'baru', 'selesai'] as $status) {
            $order = Order::create(['name' => 'Budi', 'phone' => '0812', 'device' => 'TV', 'complaint' => 'Mati']);
            $order->forceFill(['status' => $status])->save();
        }

        $this->get('/admin/orders?status=selesai')->assertInertia(fn (Assert $page) => $page
            ->has('orders.data', 1)
            ->where('counts.baru', 2)
            ->where('counts.selesai', 1)
            ->where('newOrderCount', 2)
            ->etc());
    }

    public function test_new_order_badge_also_works_on_the_dashboard_itself()
    {
        $this->actingAs(User::factory()->create());
        Order::create(['name' => 'Budi', 'phone' => '0812', 'device' => 'TV', 'complaint' => 'Mati']);

        // The dashboard has its own "newOrders" list, which must not replace the sidebar's number.
        $this->get('/dashboard')->assertInertia(fn (Assert $page) => $page->where('newOrderCount', 1)->has('newOrders', 1)->etc());
    }

    public function test_removing_the_last_row_of_the_last_page_lands_on_the_page_before()
    {
        $this->actingAs(User::factory()->create());
        foreach (range(1, 20) as $i) {
            Order::create(['name' => "Budi {$i}", 'phone' => '0812', 'device' => 'TV', 'complaint' => 'Mati']);
        }

        $this->get('/admin/orders?status=baru&page=2')->assertRedirect('/admin/orders?page=1&status=baru');
        $this->get('/admin/orders?page=1')->assertOk();
    }

    public function test_guests_are_not_charged_a_query_for_the_new_orders_badge()
    {
        $this->get('/')->assertInertia(fn (Assert $page) => $page->where('newOrderCount', 0)->etc());
    }
}
