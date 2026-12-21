<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\Service;
use App\Models\Showcase;
use App\Models\SiteSetting;
use App\Models\Testimonial;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use RuntimeException;
use Tests\TestCase;

class ShopToolsTest extends TestCase
{
    use RefreshDatabase;

    private function order(array $attributes = []): Order
    {
        return Order::create($attributes + ['name' => 'Budi Santoso', 'phone' => '0812-3456-7890', 'device' => 'TV LG 43', 'complaint' => 'Mati total']);
    }

    private function customerFields(array $overrides = []): array
    {
        return $overrides + ['name' => 'Sari', 'phone' => '0813', 'device' => 'Kulkas', 'complaint' => 'Tidak dingin', 'status' => 'diproses'];
    }

    public function test_customer_sees_the_status_with_the_phone_written_any_way()
    {
        $order = $this->order(['status' => 'selesai', 'final_cost' => 250000, 'notes' => 'Pelanggan susah dihubungi']);

        foreach (['0812-3456-7890', '081234567890', '+62 812 3456 7890', '6281234567890'] as $phone) {
            $response = $this->from('/cek')->post('/cek', ['nota' => "#{$order->id}", 'phone' => $phone])->assertRedirect('/cek');
            $response->assertSessionHasNoErrors();

            $tracked = session('tracked');
            $this->assertSame($order->id, $tracked['id']);
            $this->assertSame('selesai', $tracked['status']);
            $this->assertSame(250000, $tracked['final_cost']);
            $this->assertNotNull($tracked['completed_at']);
            // The shop's own notes and the customer's details never leave through this page.
            $this->assertArrayNotHasKey('notes', $tracked);
            $this->assertArrayNotHasKey('phone', $tracked);
        }
    }

    public function test_status_check_gives_one_answer_for_a_wrong_nota_and_a_wrong_phone()
    {
        $order = $this->order();

        foreach ([['nota' => $order->id, 'phone' => '0899'], ['nota' => $order->id + 1, 'phone' => '081234567890']] as $try) {
            $this->from('/cek')->post('/cek', $try)
                ->assertSessionHasErrors(['nota' => 'Nota tidak ditemukan. Cek lagi nomor nota dan nomor HP-nya.'])
                ->assertSessionMissing('tracked');
        }

        $this->from('/cek')->post('/cek', ['nota' => 'abc', 'phone' => '---'])->assertSessionHasErrors(['nota', 'phone']);
    }

    public function test_status_check_cannot_be_guessed_at_endlessly()
    {
        foreach (range(1, 10) as $i) {
            $this->from('/cek')->post('/cek', ['nota' => $i, 'phone' => '0812'])->assertSessionHasErrors('nota');
        }

        $this->from('/cek')->post('/cek', ['nota' => 1, 'phone' => '0812'])->assertRedirect('/cek')->assertSessionHasErrors('form');
    }

    public function test_status_page_opens_with_the_nota_from_the_link()
    {
        $this->get('/cek?nota=12')->assertInertia(fn (Assert $page) => $page->component('track')->where('nota', 12));
        $this->get('/cek?nota[]=x')->assertOk();
    }

    public function test_website_order_message_carries_the_nota_and_status_link()
    {
        SiteSetting::current()->update(['whatsapp' => '0812']);

        $this->post('/orders', ['name' => 'Budi', 'phone' => '0812', 'device' => 'TV', 'complaint' => 'Mati'])
            ->assertSessionHas('nota', fn ($nota) => $nota === Order::first()->id)
            ->assertSessionHas('wa_url', fn ($url) => str_contains(rawurldecode($url), 'Nota #'.Order::first()->id)
                && str_contains(rawurldecode($url), route('track', ['nota' => Order::first()->id])));
    }

    public function test_admin_can_add_a_walk_in_order_and_guests_cannot()
    {
        $this->post('/admin/orders', $this->customerFields())->assertRedirect('/login');
        $this->assertDatabaseCount('orders', 0);

        $this->actingAs(User::factory()->create());
        $service = Service::create(['name' => 'Servis Kulkas', 'category' => 'Kulkas']);

        $this->post('/admin/orders', $this->customerFields(['service_id' => $service->id, 'final_cost' => '', 'notes' => '']))->assertSessionHasNoErrors();
        $this->assertDatabaseHas('orders', ['name' => 'Sari', 'status' => 'diproses', 'service_id' => $service->id, 'final_cost' => null]);

        $this->post('/admin/orders', ['name' => 'Sari'])->assertSessionHasErrors(['phone', 'device', 'complaint', 'status']);
        $this->post('/admin/orders', $this->customerFields(['final_cost' => 9999999999]))->assertSessionHasErrors('final_cost');
        $this->assertDatabaseCount('orders', 1);
    }

    public function test_changing_only_the_status_keeps_everything_else()
    {
        $this->actingAs(User::factory()->create());
        $order = $this->order(['notes' => 'Tunggu sparepart', 'final_cost' => 100000]);

        $this->put("/admin/orders/{$order->id}", ['status' => 'diproses'])->assertSessionHasNoErrors();
        $this->assertDatabaseHas('orders', ['id' => $order->id, 'status' => 'diproses', 'notes' => 'Tunggu sparepart', 'final_cost' => 100000, 'name' => 'Budi Santoso']);

        // The edit form sends everything and may clear the optional ones, but not the required ones.
        $this->put("/admin/orders/{$order->id}", $this->customerFields(['final_cost' => null, 'notes' => null]))->assertSessionHasNoErrors();
        $this->assertDatabaseHas('orders', ['id' => $order->id, 'name' => 'Sari', 'final_cost' => null, 'notes' => null]);
        $this->put("/admin/orders/{$order->id}", ['name' => ''])->assertSessionHasErrors('name');
        $this->put("/admin/orders/{$order->id}", ['status' => 'hilang'])->assertSessionHasErrors('status');
    }

    public function test_revenue_counts_the_day_the_job_was_finished()
    {
        $this->actingAs(User::factory()->create());
        $order = $this->order(['final_cost' => 250000]);
        $this->order(['final_cost' => 900000, 'status' => 'diproses']);
        $this->order(['final_cost' => 50000, 'status' => 'selesai']);
        $this->order(['status' => 'selesai']);

        $this->put("/admin/orders/{$order->id}", ['status' => 'selesai']);
        $this->get('/dashboard')->assertInertia(fn (Assert $page) => $page->where('daily.89.pendapatan', 300000)->where('daily.89.selesai', 3)->etc());

        // A note added later must not move the money to another day.
        $this->travel(2)->days();
        $this->put("/admin/orders/{$order->id}", ['notes' => 'Garansi 30 hari']);
        $this->get('/dashboard')->assertInertia(fn (Assert $page) => $page->where('daily.87.pendapatan', 300000)->where('daily.89.pendapatan', 0)->etc());

        // Reopening a job takes it back out.
        $this->put("/admin/orders/{$order->id}", ['status' => 'diproses']);
        $this->assertNull($order->fresh()->completed_at);
        $this->get('/dashboard')->assertInertia(fn (Assert $page) => $page->where('daily.87.pendapatan', 50000)->where('daily.87.selesai', 2)->etc());
    }

    public function test_nota_prints_the_order_but_not_the_shop_notes()
    {
        $order = $this->order(['complaint' => '<script>alert(1)</script>', 'notes' => 'Pelanggan susah dihubungi', 'final_cost' => 1250000]);

        $this->get("/admin/orders/{$order->id}/nota")->assertRedirect('/login');

        $this->actingAs(User::factory()->create());
        $this->get("/admin/orders/{$order->id}/nota")
            ->assertOk()
            ->assertSee('Budi Santoso')
            ->assertSee('Rp 1.250.000')
            ->assertSee("#{$order->id}")
            ->assertSee(route('track', ['nota' => $order->id]))
            ->assertDontSee('<script>alert(1)</script>', false)
            ->assertDontSee('Pelanggan susah dihubungi');
    }

    public function test_order_search_finds_by_name_device_nota_and_phone()
    {
        $this->actingAs(User::factory()->create());
        $budi = $this->order();
        $sari = $this->order(['name' => 'Sari', 'phone' => '+62 857 1111 2222', 'device' => 'Kulkas Sharp', 'status' => 'selesai']);

        $search = fn (string $query) => $this->get('/admin/orders?'.http_build_query(['q' => $query]))->viewData('page')['props']['orders']['data'];
        $found = fn (string $query) => array_column($search($query), 'id');

        $this->assertSame([$budi->id], $found('budi'));
        $this->assertSame([$sari->id], $found('sharp'));
        $this->assertSame([$sari->id], $found("#{$sari->id}"));
        $this->assertSame([$budi->id], $found('081234567890'));
        $this->assertSame([$budi->id], $found('62 812 3456'));
        $this->assertSame([$sari->id], $found('0857-1111'));
        $this->assertSame([], $found('tidak ada'));

        // Search and status tab narrow each other, and the page links keep both.
        $this->get('/admin/orders?q=budi&status=selesai')->assertInertia(fn (Assert $page) => $page->has('orders.data', 0)->where('search', 'budi'));
    }

    public function test_bots_filling_the_hidden_field_are_turned_away_with_a_message()
    {
        $order = ['name' => 'Bot', 'phone' => '0812', 'device' => 'TV', 'complaint' => 'Beli obat'];

        $this->from('/')->post('/orders', $order + ['website' => 'http://spam.test'])->assertRedirect('/')->assertSessionHasErrors('website');
        $this->assertDatabaseCount('orders', 0);

        $this->from('/')->post('/orders', $order + ['website' => ''])->assertSessionHasNoErrors();
        $this->assertDatabaseCount('orders', 1);
    }

    public function test_shop_gets_a_telegram_message_for_a_website_order()
    {
        config(['services.telegram.token' => 'TOKEN', 'services.telegram.chat_id' => '123']);
        Http::fake(['api.telegram.org/*' => Http::response(['ok' => true])]);
        $service = Service::create(['name' => 'Servis TV', 'category' => 'TV']);

        $this->post('/orders', ['service_id' => $service->id, 'name' => 'Budi', 'phone' => '0812', 'device' => 'TV LG', 'complaint' => 'Mati total']);

        Http::assertSent(fn ($request) => $request->url() === 'https://api.telegram.org/botTOKEN/sendMessage'
            && $request['chat_id'] === '123'
            && str_contains($request['text'], 'Pesanan baru #'.Order::first()->id)
            && str_contains($request['text'], 'Budi (0812)')
            && str_contains($request['text'], 'Servis TV / TV LG')
            && str_contains($request['text'], 'Mati total'));
    }

    public function test_telegram_trouble_never_costs_an_order()
    {
        config(['services.telegram.token' => 'TOKEN', 'services.telegram.chat_id' => '123']);
        Http::fake(['api.telegram.org/*' => Http::response(['ok' => false], 401)]);

        $this->post('/orders', ['name' => 'Budi', 'phone' => '0812', 'device' => 'TV', 'complaint' => 'Mati'])->assertRedirect()->assertSessionHasNoErrors();

        $this->assertDatabaseCount('orders', 1);
    }

    public function test_no_telegram_settings_means_no_telegram_call()
    {
        config(['services.telegram.token' => null, 'services.telegram.chat_id' => null]);
        Http::fake();

        $this->post('/orders', ['name' => 'Budi', 'phone' => '0812', 'device' => 'TV', 'complaint' => 'Mati']);

        Http::assertNothingSent();
    }

    public function test_home_page_tells_google_and_link_previews_about_the_shop()
    {
        SiteSetting::current()->update([
            'site_name' => 'Bengkel </script><b>Kita',
            'whatsapp' => '0812',
            'address' => 'Jl. Merdeka 1',
            'latitude' => -6.2,
            'longitude' => 106.8,
            'content' => ['seo_title' => 'Servis TV Bandung', 'seo_text' => 'Servis TV di Bandung'],
        ]);

        $html = $this->get('/')->assertOk()->getContent();

        $this->assertStringContainsString('<meta property="og:description" content="Servis TV di Bandung">', $html);
        $this->assertStringContainsString('<meta property="og:image" content="'.url(SiteSetting::SHARE_IMAGE).'">', $html);
        $this->assertStringContainsString('Servis TV Bandung | Bengkel &lt;/script&gt;', $html);
        $this->assertStringNotContainsString('name="robots"', $html);
        $this->assertFileExists(public_path(SiteSetting::SHARE_IMAGE));

        // Whatever the admin types can't break out of the data block, and the data still reads back correctly.
        preg_match('#<script type="application/ld\+json">(.*?)</script>#s', $html, $block);
        $schema = json_decode($block[1], true);
        $this->assertSame('LocalBusiness', $schema['@type']);
        $this->assertSame('Bengkel </script><b>Kita', $schema['name']);
        $this->assertSame('+62812', $schema['telephone']);
        $this->assertSame('Jl. Merdeka 1', $schema['address']['streetAddress']);
        $this->assertSame(-6.2, $schema['geo']['latitude']);
    }

    public function test_empty_contact_details_stay_out_of_the_google_data()
    {
        SiteSetting::current()->update(['whatsapp' => null, 'address' => null, 'latitude' => null, 'longitude' => null]);

        $schema = SiteSetting::current()->businessSchema();

        foreach (['telephone', 'address', 'geo'] as $key) {
            $this->assertArrayNotHasKey($key, $schema);
        }
    }

    public function test_every_section_has_its_own_address_on_the_landing_page()
    {
        foreach (['tentang', 'hasil', 'layanan', 'cara-kerja', 'pesan', 'lokasi'] as $section) {
            $this->get("/{$section}")
                ->assertOk()
                ->assertInertia(fn (Assert $page) => $page->component('welcome')->etc())
                // One page to search engines, however it was reached.
                ->assertSee('<link rel="canonical" href="'.url('/').'">', false)
                ->assertDontSee('name="robots"', false);
        }

        $this->get('/bukan-bagian')->assertNotFound();
    }

    public function test_order_from_a_section_address_returns_to_it()
    {
        $this->from('/pesan')->post('/orders', ['name' => 'Budi', 'phone' => '0812', 'device' => 'TV', 'complaint' => 'Mati'])
            ->assertRedirect('/pesan');
    }

    public function test_only_the_home_page_is_offered_to_search_engines()
    {
        foreach (['/login', '/cek'] as $url) {
            $this->get($url)->assertOk()->assertSee('<meta name="robots" content="noindex">', false);
        }
    }

    public function test_missing_page_explains_itself_in_indonesian()
    {
        $this->get('/tidak-ada-halaman-ini')->assertNotFound()->assertSee('Halaman ini tidak ada.')->assertSee('Ke halaman depan');
    }

    public function test_server_error_page_works_even_without_the_database()
    {
        config(['app.debug' => false]);
        Route::get('/_boom', fn () => throw new RuntimeException('secret detail'));

        $this->get('/_boom')->assertStatus(500)->assertSee('Lagi ada yang rusak.')->assertDontSee('secret detail');

        // A dead connection also takes the shop's name and colours with it, but the page must still come up.
        $database = config('database.connections.mysql.database');
        config(['database.connections.mysql.database' => 'tidak_ada']);
        $this->app['db']->purge();
        $this->get('/_boom')->assertStatus(500)->assertSee('Lagi ada yang rusak.');
        config(['database.connections.mysql.database' => $database]);
        $this->app['db']->purge();
    }

    public function test_only_active_testimonials_reach_the_website_and_guests_cannot_change_them()
    {
        $this->post('/admin/testimonials', ['name' => 'Sari', 'quote' => 'Cepat'])->assertRedirect('/login');
        $this->get('/admin/testimonials')->assertRedirect('/login');

        $this->actingAs(User::factory()->create());
        $this->get('/admin/testimonials')->assertOk();
        $this->post('/admin/testimonials', ['name' => 'Sari', 'device' => 'TV', 'quote' => 'TV saya nyala lagi', 'is_active' => true, 'sort_order' => 1])->assertSessionHasNoErrors();
        $this->post('/admin/testimonials', ['name' => 'Dedi', 'quote' => 'Disembunyikan dulu', 'is_active' => false])->assertSessionHasNoErrors();
        $this->post('/admin/testimonials', ['name' => '', 'quote' => str_repeat('x', 501)])->assertSessionHasErrors(['name', 'quote']);

        $this->get('/')->assertInertia(fn (Assert $page) => $page->has('testimonials', 1)->where('testimonials.0.quote', 'TV saya nyala lagi')->etc());
        $this->get('/dashboard')->assertInertia(fn (Assert $page) => $page->where('content.testimonials', 1)->etc());

        $testimonial = Testimonial::where('name', 'Sari')->first();
        $this->put("/admin/testimonials/{$testimonial->id}", ['name' => 'Sari', 'quote' => 'Sudah diubah', 'is_active' => false])->assertSessionHasNoErrors();
        $this->get('/')->assertInertia(fn (Assert $page) => $page->has('testimonials', 0)->etc());

        $this->delete("/admin/testimonials/{$testimonial->id}");
        $this->assertDatabaseCount('testimonials', 1);
    }

    public function test_before_photo_can_be_added_replaced_and_removed()
    {
        Storage::fake('public');
        $this->actingAs(User::factory()->create());
        $photo = fn () => UploadedFile::fake()->create('a.jpg', 10, 'image/jpeg');

        $this->post('/admin/showcases', ['title' => 'TV', 'image' => $photo(), 'before_image' => $photo()])->assertSessionHasNoErrors();
        $showcase = Showcase::first();
        $first = $showcase->before_image_path;
        $main = $showcase->image_path;
        Storage::disk('public')->assertExists([$first, $main]);
        $this->get('/')->assertInertia(fn (Assert $page) => $page->where('showcases.0.before_image_url', Storage::disk('public')->url($first))->etc());

        // Saving without a new file keeps both photos.
        $this->put("/admin/showcases/{$showcase->id}", ['title' => 'TV LED'])->assertSessionHasNoErrors();
        $this->assertSame($first, $showcase->fresh()->before_image_path);

        $this->put("/admin/showcases/{$showcase->id}", ['title' => 'TV LED', 'before_image' => $photo()])->assertSessionHasNoErrors();
        $second = $showcase->fresh()->before_image_path;
        $this->assertNotSame($first, $second);
        Storage::disk('public')->assertMissing($first);
        Storage::disk('public')->assertExists($main);

        // Removing one photo leaves the other, and a new file sent along with the tick wins.
        $this->put("/admin/showcases/{$showcase->id}", ['title' => 'TV LED', 'remove_before_image' => true])->assertSessionHasNoErrors();
        $this->assertNull($showcase->fresh()->before_image_path);
        Storage::disk('public')->assertMissing($second);
        Storage::disk('public')->assertExists($main);

        $this->put("/admin/showcases/{$showcase->id}", ['title' => 'TV LED', 'remove_before_image' => true, 'before_image' => $photo()])->assertSessionHasNoErrors();
        $third = $showcase->fresh()->before_image_path;
        $this->assertNotNull($third);

        $this->delete("/admin/showcases/{$showcase->id}");
        Storage::disk('public')->assertMissing([$third, $main]);
    }
}
