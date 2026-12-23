<?php

namespace App\Models;

use App\Support\Phone;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

class SiteSetting extends Model
{
    /** Landing page texts editable from the admin; a blank value falls back to these. */
    public const CONTENT_DEFAULTS = [
        'hero_order' => 'Pesan servis',
        'hero_more' => 'Selengkapnya',
        'hero_price' => 'Servis mulai',
        'marquee' => 'Mati total, Layar bergaris, Tidak dingin, Bocor air, Tidak mau menyala, Baterai cepat habis, Lemot, Tidak berputar, Bunyi aneh',
        'scroll_label' => 'Kenali kami',
        'about_text' => 'Banyak alat yang dibilang mati total ternyata cuma perlu ganti satu komponen. Sebelum Anda beli yang baru, biar kami buka dulu.',
        'scroll_title' => 'Di meja ini alat Anda diperiksa.',
        'tunnel_label' => 'Isi bengkel',
        'tunnel_title' => 'Masuk ke bengkel.',
        'tunnel_text' => 'Gulir terus. Ini sebagian alat yang pernah kami buka.',
        'showcase_label' => 'Hasil kerja',
        'showcase_title' => 'Masuk rusak, pulang menyala.',
        'showcase_cta' => 'Alat saya juga begini',
        'compare_label' => 'Sebelum dan sesudah',
        'compare_title' => 'Geser, lihat bedanya.',
        'services_label' => 'Daftar harga',
        'services_title' => 'Servis apa, mulai berapa.',
        'services_text' => 'Angka di bawah adalah harga awal. Harga pastinya kami kabari setelah alat dicek.',
        'steps_label' => 'Cara kerja',
        'steps_title' => 'Dari mati total sampai nyala lagi.',
        'step1_title' => 'Ceritakan keluhannya',
        'step1_text' => 'Isi form atau chat WhatsApp. Cukup sebutkan alatnya dan gejalanya.',
        'step1_status' => 'Tidak ada sinyal',
        'step2_title' => 'Kami cari sumber masalahnya',
        'step2_text' => 'Setelah ketemu, kami kabari apa yang rusak dan berapa biayanya. Lanjut atau tidak, Anda yang putuskan.',
        'step2_status' => 'Sedang dicek',
        'step3_title' => 'Nyala lagi, siap dibawa pulang',
        'step3_text' => 'Alat kami tes sampai normal sebelum diserahkan. Soal garansi, kami jelaskan waktu serah terima.',
        'step3_status' => 'Normal',
        'testimonials_label' => 'Kata pelanggan',
        'testimonials_title' => 'Dari yang sudah pernah ke sini.',
        'order_label' => 'Pesan servis',
        'order_title' => 'Tulis keluhannya di sini.',
        'order_text' => 'Setelah dikirim, WhatsApp kami terbuka dengan pesan yang sudah terisi. Tinggal tekan kirim.',
        'order_ticket' => 'Nota servis',
        'order_button' => 'Kirim ke WhatsApp',
        'order_track' => 'Sudah pesan? Cek status nota',
        'location_label' => 'Lokasi',
        'location_title' => 'Mampir ke bengkel.',
        'location_text' => 'Datang langsung ke bengkel, atau buka petanya untuk petunjuk arah dari tempat Anda.',
        'map_zoom' => '16',
        'track_label' => 'Cek nota',
        'track_title' => 'Sudah sampai mana servisnya?',
        'track_text' => 'Masukkan nomor nota dan nomor HP yang dipakai saat pesan. Nomor nota ada di chat WhatsApp dan di nota cetak.',
        'track_baru' => 'Pesanan sudah kami terima, tapi belum mulai dikerjakan.',
        'track_diproses' => 'Alat Anda sedang kami cek atau perbaiki.',
        'track_selesai' => 'Servis sudah selesai. Alat bisa diambil.',
        'track_batal' => 'Pesanan ini dibatalkan. Hubungi kami kalau ada pertanyaan.',
        'seo_title' => 'Servis TV, AC, Kulkas, Mesin Cuci, Laptop, dan HP',
        'seo_text' => 'Servis elektronik dengan harga awal yang jelas. Biaya pastinya kami kabari setelah alat dicek, lanjut atau tidak Anda yang putuskan.',
    ];

    /** Shown when the link is shared. /images is cached for a year, so a new picture needs a new file name. */
    public const SHARE_IMAGE = '/images/share-1.jpg';

    protected $guarded = ['id'];

    protected $casts = ['latitude' => 'float', 'longitude' => 'float'];

    protected $appends = ['logo_url', 'scroll_image_url'];

    public static function current(): self
    {
        return static::firstOrCreate([], ['site_name' => config('app.name'), 'hero_title' => config('app.name')]);
    }

    public function getWhatsappAttribute(?string $value): ?string
    {
        return $value ? Phone::international($value) : null;
    }

    /** What Google shows for a local business. Fields with nothing to say are left out. */
    public function businessSchema(): array
    {
        return array_filter([
            '@context' => 'https://schema.org',
            '@type' => 'LocalBusiness',
            'name' => $this->site_name,
            'description' => $this->content['seo_text'],
            'url' => url('/'),
            'image' => url(self::SHARE_IMAGE),
            'telephone' => $this->whatsapp ? "+{$this->whatsapp}" : null,
            'address' => $this->address ? ['@type' => 'PostalAddress', 'streetAddress' => $this->address, 'addressCountry' => 'ID'] : null,
            'geo' => $this->latitude !== null ? ['@type' => 'GeoCoordinates', 'latitude' => $this->latitude, 'longitude' => $this->longitude] : null,
        ]);
    }

    public function getContentAttribute(?string $value): array
    {
        return array_merge(self::CONTENT_DEFAULTS, json_decode($value ?? '[]', true) ?: []);
    }

    public function setContentAttribute(array $value): void
    {
        $this->attributes['content'] = json_encode($value);
    }

    public function getLogoUrlAttribute(): ?string
    {
        if (! $this->logo_path) {
            return null;
        }

        // Paths starting with "/" are bundled files in public/, the rest are uploads.
        return str_starts_with($this->logo_path, '/') ? $this->logo_path : Storage::disk('public')->url($this->logo_path);
    }

    public function getScrollImageUrlAttribute(): string
    {
        if (! $this->scroll_image_path) {
            return '/images/dummy/scroll-laptop.webp';
        }

        // Paths starting with "/" are bundled files in public/, the rest are uploads.
        return str_starts_with($this->scroll_image_path, '/') ? $this->scroll_image_path : Storage::disk('public')->url($this->scroll_image_path);
    }
}
