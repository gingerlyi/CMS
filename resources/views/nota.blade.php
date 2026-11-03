<!DOCTYPE html>
<html lang="id">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="robots" content="noindex">
        <title>Nota #{{ $order->id }} | {{ $site->site_name }}</title>
        <style>
            @font-face { font-family: 'Big Shoulders Display'; font-weight: 900; src: url('/fonts/big-shoulders-display-900.woff2') format('woff2'); }
            @font-face { font-family: 'IBM Plex Sans'; font-weight: 400; src: url('/fonts/ibm-plex-sans-400.woff2') format('woff2'); }
            @font-face { font-family: 'IBM Plex Sans'; font-weight: 600; src: url('/fonts/ibm-plex-sans-600.woff2') format('woff2'); }
            @font-face { font-family: 'IBM Plex Mono'; font-weight: 500; src: url('/fonts/ibm-plex-mono-500.woff2') format('woff2'); }
            * { box-sizing: border-box; margin: 0; }
            body { background: #efefea; color: #0e1013; font: 400 14px/1.4 'IBM Plex Sans', sans-serif; padding: 16px; }
            .slip { background: #fff; border: 1px solid #0e1013; margin: 0 auto; max-width: 148mm; padding: 20px; }
            .shop { align-items: center; display: flex; gap: 12px; }
            .shop img { height: 52px; object-fit: contain; width: 52px; }
            .poster { font-family: 'Big Shoulders Display', sans-serif; font-weight: 900; line-height: 0.95; text-transform: uppercase; }
            .name { font-size: 26px; }
            .contact { font-size: 12px; margin-top: 2px; }
            .head { align-items: flex-end; border-bottom: 1px dashed #0e1013; border-top: 1px dashed #0e1013; display: flex; justify-content: space-between; gap: 12px; margin: 14px 0; padding: 10px 0; }
            .head h1 { font-size: 34px; }
            .mono { font-family: 'IBM Plex Mono', monospace; font-size: 12px; font-weight: 500; }
            .number { font-size: 34px; }
            dl { display: grid; gap: 6px 14px; grid-template-columns: 7.5em minmax(0, 1fr); }
            dt { color: #555; }
            dd { font-weight: 600; overflow-wrap: anywhere; white-space: pre-line; }
            .cost { align-items: baseline; border-top: 1px solid #0e1013; display: flex; justify-content: space-between; gap: 12px; margin-top: 14px; padding-top: 10px; }
            .blank { border-bottom: 1px solid #0e1013; display: inline-block; height: 1.6em; width: 45%; }
            .track { font-size: 12px; margin-top: 14px; overflow-wrap: anywhere; }
            .sign { display: grid; gap: 24px; grid-template-columns: 1fr 1fr; margin-top: 44px; text-align: center; }
            .sign span { border-top: 1px solid #0e1013; display: block; font-size: 12px; padding-top: 4px; }
            .print { background: #0e1013; border: 0; color: #fff; cursor: pointer; display: block; font: 600 14px 'IBM Plex Sans', sans-serif; margin: 12px auto 0; max-width: 148mm; padding: 12px; width: 100%; }
            .print:hover { background: {{ $site->primary_color }}; }
            @media print {
                @page { margin: 8mm; }
                body { background: #fff; padding: 0; }
                .slip { border: 0; max-width: none; padding: 0; }
                .print { display: none; }
            }
        </style>
    </head>
    <body>
        <main class="slip">
            <div class="shop">
                @if ($site->logo_url)
                    <img src="{{ $site->logo_url }}" alt="">
                @endif
                <div>
                    <p class="poster name">{{ $site->site_name }}</p>
                    <p class="contact">
                        {{ $site->address }}
                        @if ($site->address && $site->whatsapp) &middot; @endif
                        @if ($site->whatsapp) +{{ $site->whatsapp }} @endif
                    </p>
                </div>
            </div>

            <div class="head">
                <div>
                    <h1 class="poster">Nota servis</h1>
                    <p class="mono">{{ $order->created_at->translatedFormat('j F Y') }}</p>
                </div>
                <p class="poster number">#{{ $order->id }}</p>
            </div>

            <dl>
                <dt>Pelanggan</dt>
                <dd>{{ $order->name }}</dd>
                <dt>No. HP</dt>
                <dd>{{ $order->phone }}</dd>
                <dt>Layanan</dt>
                <dd>{{ $order->service?->name ?? 'Lainnya' }}</dd>
                <dt>Alat</dt>
                <dd>{{ $order->device }}</dd>
                <dt>Keluhan</dt>
                <dd>{{ $order->complaint }}</dd>
            </dl>

            <div class="cost">
                <span>Biaya akhir</span>
                @if ($order->final_cost !== null)
                    <span class="poster number">Rp {{ number_format($order->final_cost, 0, ',', '.') }}</span>
                @else
                    <span class="blank"></span>
                @endif
            </div>

            <p class="track">Cek status servis: <span class="mono">{{ route('track', ['nota' => $order->id]) }}</span></p>

            <div class="sign">
                <span>Pelanggan</span>
                <span>Bengkel</span>
            </div>
        </main>
        <button type="button" class="print" onclick="print()">Cetak nota</button>
    </body>
</html>
