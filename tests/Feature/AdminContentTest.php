<?php

namespace Tests\Feature;

use App\Models\Service;
use App\Models\SiteSetting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AdminContentTest extends TestCase
{
    use RefreshDatabase;

    public function test_whatsapp_number_always_comes_out_international()
    {
        $typed = [
            '0812-3456' => '628123456',
            '+62 812 3456' => '628123456',
            '812 3456' => '628123456',
            '628123456' => '628123456',
            // A foreign number stays as it is, even when it starts with 8.
            '+81 90 1234' => '81901234',
        ];

        foreach ($typed as $number => $expected) {
            SiteSetting::current()->update(['whatsapp' => $number]);
            $this->assertSame($expected, SiteSetting::current()->whatsapp, $number);
        }

        SiteSetting::current()->update(['whatsapp' => null]);
        $this->assertNull(SiteSetting::current()->whatsapp);
    }

    public function test_photo_is_stored_replaced_and_removed_along_with_its_service()
    {
        Storage::fake('public');
        $this->actingAs(User::factory()->create());
        $fields = ['name' => 'Servis TV', 'category' => 'TV', 'price_from' => 50000];

        $this->post('/admin/services', [...$fields, 'image' => UploadedFile::fake()->create('a.jpg', 10, 'image/jpeg')])->assertSessionHasNoErrors();
        $service = Service::firstOrFail();
        $first = $service->image_path;
        Storage::disk('public')->assertExists($first);

        // Saving without a new photo keeps the old one.
        $this->put("/admin/services/{$service->id}", $fields)->assertSessionHasNoErrors();
        Storage::disk('public')->assertExists($first);

        $this->put("/admin/services/{$service->id}", [...$fields, 'image' => UploadedFile::fake()->create('b.jpg', 10, 'image/jpeg')])->assertSessionHasNoErrors();
        $second = $service->fresh()->image_path;
        Storage::disk('public')->assertMissing($first);
        Storage::disk('public')->assertExists($second);

        $this->delete("/admin/services/{$service->id}");
        Storage::disk('public')->assertMissing($second);
    }

    public function test_numbers_too_big_for_the_database_get_a_message_instead_of_an_error_page()
    {
        $this->actingAs(User::factory()->create());

        $this->post('/admin/services', ['name' => 'Servis TV', 'category' => 'TV', 'price_from' => 99999999999, 'sort_order' => 99999999999])
            ->assertSessionHasErrors(['price_from', 'sort_order']);
        $this->post('/admin/showcases', ['title' => 'TV', 'sort_order' => 99999999999])->assertSessionHasErrors('sort_order');
    }

    public function test_guests_cannot_change_anything()
    {
        $service = Service::create(['name' => 'Servis TV', 'category' => 'TV']);

        $this->post('/admin/services', ['name' => 'X', 'category' => 'X', 'price_from' => 1])->assertRedirect('/login');
        $this->put("/admin/services/{$service->id}", ['name' => 'X', 'category' => 'X', 'price_from' => 1])->assertRedirect('/login');
        $this->delete("/admin/services/{$service->id}")->assertRedirect('/login');
        $this->post('/admin/showcases', ['title' => 'X'])->assertRedirect('/login');
        $this->put('/admin/orders/1', ['status' => 'selesai'])->assertRedirect('/login');
        $this->delete('/admin/orders/1')->assertRedirect('/login');
        $this->post('/admin/settings', ['site_name' => 'X'])->assertRedirect('/login');

        $this->assertSame('Servis TV', $service->fresh()->name);
    }
}
