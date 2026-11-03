@php
    // Also shown when the database is down, so the page has to work without it.
    $site = rescue(fn () => \App\Models\SiteSetting::current(), report: false);
    $code = $exception->getStatusCode();
    [$title, $text] = match (true) {
        $code === 404 => ['Halaman ini tidak ada.', 'Mungkin alamatnya salah ketik, atau halamannya sudah dipindah.'],
        $code === 403 => ['Tidak bisa dibuka.', 'Anda tidak punya akses ke halaman ini.'],
        $code >= 500 => ['Lagi ada yang rusak.', 'Masalahnya di sisi kami, bukan di Anda. Coba lagi beberapa saat.'],
        default => ['Permintaan tidak bisa diproses.', 'Kembali ke halaman sebelumnya, lalu coba lagi.'],
    };
@endphp
<!DOCTYPE html>
<html lang="id">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>{{ $title }}{{ $site ? ' | '.$site->site_name : '' }}</title>
        <style>
            @font-face { font-family: 'Big Shoulders Display'; font-weight: 900; src: url('/fonts/big-shoulders-display-900.woff2') format('woff2'); }
            @font-face { font-family: 'IBM Plex Sans'; font-weight: 400; src: url('/fonts/ibm-plex-sans-400.woff2') format('woff2'); }
            @font-face { font-family: 'IBM Plex Sans'; font-weight: 600; src: url('/fonts/ibm-plex-sans-600.woff2') format('woff2'); }
            * { box-sizing: border-box; margin: 0; }
            body { background: {{ $site->primary_color ?? '#9b111e' }}; color: #fff; display: flex; flex-direction: column; font: 400 18px/1.4 'IBM Plex Sans', sans-serif; justify-content: flex-end; min-height: 100svh; overflow: hidden; padding: clamp(16px, 4vw, 32px); }
            .poster { font-family: 'Big Shoulders Display', sans-serif; font-weight: 900; line-height: 0.85; text-transform: uppercase; }
            .code { font-size: min(52vw, 62svh); letter-spacing: -0.01em; margin-bottom: 0.04em; }
            h1 { font-size: clamp(2.5rem, 7vw, 6rem); }
            p.text { margin-top: 12px; max-width: 42ch; }
            a { background: #fff; color: {{ $site->primary_color ?? '#9b111e' }}; display: inline-block; font-weight: 600; margin-top: 24px; padding: 14px 24px; text-decoration: none; transition: background 0.2s, color 0.2s; }
            a:hover { background: #0e1013; color: #fff; }
        </style>
    </head>
    <body>
        <p class="poster code" aria-hidden="true">{{ $code }}</p>
        <h1 class="poster">{{ $title }}</h1>
        <p class="text">{{ $text }}</p>
        <div><a href="/">Ke halaman depan</a></div>
    </body>
</html>
