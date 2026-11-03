<?php

use App\Models\SiteSetting;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * New copy and dummy photos for the redesigned landing page. Only text and images still exactly as they were
     * seeded get replaced, so anything edited from the admin stays untouched.
     */
    public function up(): void
    {
        // Saving the admin form stores every default in the row, which would keep the old text showing.
        // Dropping those entries lets the current CONTENT_DEFAULTS through.
        $oldDefaults = [
            'marquee' => 'Bergaransi, Teknisi berpengalaman, Harga transparan',
            'scroll_label' => 'Kenali kami',
            'scroll_title' => 'Bengkel elektronik modern, teknisi berpengalaman',
            'tunnel_label' => 'Jejak Perbaikan',
            'tunnel_title' => 'Ratusan alat kembali hidup',
            'tunnel_text' => 'Gulir pelan-pelan dan lihat sebagian alat yang sudah kami tangani.',
            'showcase_label' => 'Hasil Perbaikan',
            'showcase_title' => 'Bukti kerja kami',
            'services_label' => 'Katalog Layanan',
            'services_title' => 'Apa yang bisa kami perbaiki?',
            'steps_label' => 'Cara Kerja',
            'steps_title' => 'Tiga langkah, alat kembali normal',
            'step1_title' => 'Pilih layanan',
            'step1_text' => 'Cari jenis servis sesuai alat elektronik Anda.',
            'step2_title' => 'Isi form & chat WA',
            'step2_text' => 'Ceritakan keluhannya, kami balas cepat lewat WhatsApp.',
            'step3_title' => 'Diperbaiki & bergaransi',
            'step3_text' => 'Teknisi kami perbaiki, harga transparan, ada garansi.',
            'order_label' => 'Pesan Servis',
            'order_title' => 'Ceritakan keluhannya, kami yang urus.',
            'order_text' => 'Setelah form dikirim, Anda langsung diarahkan ke WhatsApp kami dengan detail pesanan yang sudah terisi.',
            'location_label' => 'Lokasi Kami',
            'location_title' => 'Datang langsung ke bengkel kami',
            'location_text' => 'Klik titik merah di globe untuk melihat lokasi kami lebih dekat.',
        ];

        foreach (DB::table('site_settings')->get() as $row) {
            $content = json_decode($row->content ?? '[]', true) ?: [];
            DB::table('site_settings')->where('id', $row->id)->update([
                'content' => json_encode(array_diff_assoc($content, $oldDefaults)),
            ]);
        }

        DB::table('site_settings')
            ->where('hero_title', 'Alat elektronik rusak? Kami perbaiki.')
            ->update(['hero_title' => 'Jangan beli baru dulu. Bawa ke sini.']);
        DB::table('site_settings')
            ->where('hero_subtitle', 'Teknisi berpengalaman untuk TV, AC, kulkas, mesin cuci, laptop dan HP. Bisa datang ke rumah.')
            ->update(['hero_subtitle' => 'TV, AC, kulkas, mesin cuci, laptop, atau HP yang bermasalah kami cek dulu. Biayanya kami sampaikan sebelum dikerjakan.']);

        // [title, old tag, new tag, old subtitle, new subtitle, old description, new description, old photo, new photo]
        $showcases = [
            ['TV LED 43 Inci', '#ServisTV', 'TV', 'Mati total jadi normal', 'Mati total', 'Ganti modul power supply, diuji 24 jam sebelum diserahkan.', 'Kapasitor di modul power supply gosong. Modulnya diganti, lalu dites 24 jam sebelum diserahkan.', 'hasil-tv.jpg', 'tv-kapasitor.webp'],
            ['AC Split 1 PK', '#ServisAC', 'AC', 'Tidak dingin jadi sejuk', 'Tidak dingin', 'Isi ulang freon dan cuci evaporator, dingin kembali maksimal.', 'Freon diisi ulang dan evaporator dicuci. Dinginnya kembali normal.', 'hasil-ac.jpg', 'hasil-ac.webp'],
            ['Laptop Gaming', '#ServisLaptop', 'Laptop', 'Overheat jadi stabil', 'Cepat panas', 'Ganti thermal paste dan bersihkan kipas, suhu turun drastis.', 'Kipas dibersihkan dan thermal paste diganti. Tidak lagi mati sendiri saat dipakai lama.', 'scroll-laptop.jpg', 'laptop-keyboard.webp'],
            ['Smartphone', '#ServisHP', 'HP', 'Layar pecah jadi mulus', 'Layar pecah', 'Ganti LCD, touchscreen kembali responsif.', 'LCD diganti. Sentuhannya kembali responsif.', 'hasil-hp.jpg', 'hp-papan.webp'],
            ['Kulkas 2 Pintu', '#ServisKulkas', 'Kulkas', 'Bunga es jadi normal', 'Bunga es menumpuk', 'Perbaikan timer defrost dan thermostat.', 'Timer defrost dan thermostat diperbaiki.', 'hasil-kulkas.jpg', 'kulkas-panel.webp'],
        ];

        foreach ($showcases as [$title, $oldTag, $tag, $oldSubtitle, $subtitle, $oldDescription, $description, $oldPhoto, $photo]) {
            $row = DB::table('showcases')->where('title', $title);
            (clone $row)->where('tag', $oldTag)->update(['tag' => $tag]);
            (clone $row)->where('subtitle', $oldSubtitle)->update(['subtitle' => $subtitle]);
            (clone $row)->where('description', $oldDescription)->update(['description' => $description]);
            (clone $row)->where('image_path', "/images/dummy/{$oldPhoto}")->update(['image_path' => "/images/dummy/{$photo}"]);
        }

        foreach ([
            'Servis TV' => 'tv-papan',
            'Servis AC' => 'hasil-ac',
            'Servis Kulkas' => 'kulkas-panel',
            'Servis Mesin Cuci' => 'cuci-motor',
            'Servis Laptop' => 'teknisi-solder',
            'Servis HP' => 'hp-papan-2',
        ] as $name => $photo) {
            DB::table('services')->where('name', $name)->whereNull('image_path')->update(['image_path' => "/images/dummy/{$photo}.webp"]);
        }

        DB::table('site_settings')
            ->where('scroll_image_path', '/images/dummy/scroll-laptop.jpg')
            ->update(['scroll_image_path' => '/images/dummy/scroll-laptop.webp']);
    }

    public function down(): void
    {
        // Copy only; nothing to undo structurally, and the old text is not worth restoring over later edits.
    }
};
