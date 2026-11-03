<?php

namespace Database\Seeders;

use App\Models\Service;
use App\Models\Showcase;
use App\Models\SiteSetting;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $password = config('app.admin_password');
        if (! $password && app()->isProduction()) {
            throw new \RuntimeException('Set ADMIN_PASSWORD in .env before seeding production.');
        }

        User::firstOrCreate(['email' => config('app.admin_email')], [
            'name' => 'Admin',
            'password' => $password ?: 'password',
            'email_verified_at' => now(),
        ]);

        SiteSetting::firstOrCreate([], [
            'site_name' => 'Cover Multimedia Solution',
            'logo_path' => '/images/logo.webp',
            'primary_color' => '#9b111e',
            'secondary_color' => '#24303e',
            'whatsapp' => '6281234567890',
            'address' => 'Jl. Contoh No. 1, Jakarta',
            // Example point in central Jakarta; set the real one in Admin > Tampilan Situs.
            'latitude' => -6.1753924,
            'longitude' => 106.8271528,
            'hero_title' => 'Jangan beli baru dulu. Bawa ke sini.',
            'hero_subtitle' => 'TV, AC, kulkas, mesin cuci, laptop, atau HP yang bermasalah kami cek dulu. Biayanya kami sampaikan sebelum dikerjakan.',
        ]);

        $services = [
            ['Servis TV', 'TV & Audio', 'LED, LCD, Smart TV: layar bergaris, mati total, tidak ada suara.', 75000, 'tv-papan'],
            ['Servis AC', 'Pendingin', 'Cuci AC, isi freon, AC tidak dingin, bocor air.', 85000, 'hasil-ac'],
            ['Servis Kulkas', 'Pendingin', 'Kulkas tidak dingin, bunga es berlebih, kompresor mati.', 100000, 'kulkas-panel'],
            ['Servis Mesin Cuci', 'Rumah Tangga', 'Tidak berputar, bocor, tidak mau buang air.', 90000, 'cuci-motor'],
            ['Servis Laptop', 'Komputer', 'Ganti LCD, keyboard, upgrade SSD, install ulang, mati total.', 50000, 'teknisi-solder'],
            ['Servis HP', 'Gadget', 'Ganti layar, baterai, konektor charger, HP bootloop.', 50000, 'hp-papan-2'],
        ];

        foreach ($services as $i => [$name, $category, $description, $price, $photo]) {
            Service::firstOrCreate(['name' => $name], [
                'category' => $category,
                'description' => $description,
                'price_from' => $price,
                'sort_order' => $i,
                'image_path' => "/images/dummy/{$photo}.webp", // dummy photo, see public/images/dummy/CREDITS.txt
            ]);
        }

        // Example entries; replace with real repair photos from the admin "Galeri Hasil" page.
        $showcases = [
            ['TV', 'TV LED 43 Inci', 'Mati total', 'Kapasitor di modul power supply gosong. Modulnya diganti, lalu dites 24 jam sebelum diserahkan.', 'tv-kapasitor'],
            ['AC', 'AC Split 1 PK', 'Tidak dingin', 'Freon diisi ulang dan evaporator dicuci. Dinginnya kembali normal.', 'hasil-ac'],
            ['Laptop', 'Laptop Gaming', 'Cepat panas', 'Kipas dibersihkan dan thermal paste diganti. Tidak lagi mati sendiri saat dipakai lama.', 'laptop-keyboard'],
            ['HP', 'Smartphone', 'Layar pecah', 'LCD diganti. Sentuhannya kembali responsif.', 'hp-papan'],
            ['Kulkas', 'Kulkas 2 Pintu', 'Bunga es menumpuk', 'Timer defrost dan thermostat diperbaiki.', 'kulkas-panel'],
        ];

        foreach ($showcases as $i => [$tag, $title, $subtitle, $description, $photo]) {
            Showcase::firstOrCreate(['title' => $title], compact('tag', 'subtitle', 'description') + [
                'sort_order' => $i,
                'image_path' => "/images/dummy/{$photo}.webp", // dummy photo, see public/images/dummy/CREDITS.txt
            ]);
        }
    }
}
