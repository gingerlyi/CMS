<?php

namespace Tests\Feature;

use App\Models\Service;
use App\Models\Showcase;
use App\Models\SiteSetting;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class LandingCopyTest extends TestCase
{
    use RefreshDatabase;

    public function test_refresh_replaces_untouched_seed_copy_and_keeps_admin_edits(): void
    {
        $setting = SiteSetting::current();
        DB::table('site_settings')->where('id', $setting->id)->update([
            'hero_title' => 'Alat elektronik rusak? Kami perbaiki.',
            'hero_subtitle' => 'Teks buatan pemilik',
            'content' => json_encode([
                'marquee' => 'Bergaransi, Teknisi berpengalaman, Harga transparan',
                'order_title' => 'Judul buatan pemilik',
                'map_zoom' => '18',
            ]),
        ]);
        $seeded = Showcase::create(['title' => 'TV LED 43 Inci', 'tag' => '#ServisTV', 'subtitle' => 'Teks pemilik', 'image_path' => '/images/dummy/hasil-tv.jpg']);
        $uploaded = Service::create(['name' => 'Servis TV', 'category' => 'TV', 'price_from' => 1, 'image_path' => 'services/foto-asli.jpg']);
        $empty = Service::create(['name' => 'Servis HP', 'category' => 'HP', 'price_from' => 1]);

        (require database_path('migrations/2026_11_03_000000_refresh_landing_copy.php'))->up();

        $setting->refresh();
        $this->assertSame('Jangan beli baru dulu. Bawa ke sini.', $setting->hero_title);
        $this->assertSame('Teks buatan pemilik', $setting->hero_subtitle);
        $this->assertSame(SiteSetting::CONTENT_DEFAULTS['marquee'], $setting->content['marquee']);
        $this->assertSame('Judul buatan pemilik', $setting->content['order_title']);
        $this->assertSame('18', $setting->content['map_zoom']);

        $seeded->refresh();
        $this->assertSame('TV', $seeded->tag);
        $this->assertSame('Teks pemilik', $seeded->subtitle);
        $this->assertSame('/images/dummy/tv-kapasitor.webp', $seeded->image_path);

        $this->assertSame('services/foto-asli.jpg', $uploaded->fresh()->image_path);
        $this->assertSame('/images/dummy/hp-papan-2.webp', $empty->fresh()->image_path);
    }

    public function test_every_bundled_photo_the_seeder_and_migration_point_at_exists(): void
    {
        $this->seed();

        $urls = [SiteSetting::current()->scroll_image_url, ...Service::all()->pluck('image_url'), ...Showcase::all()->pluck('image_url')];
        foreach ($urls as $url) {
            $this->assertStringStartsWith('/images/dummy/', $url);
            $this->assertFileExists(public_path(ltrim($url, '/')));
        }
    }
}
