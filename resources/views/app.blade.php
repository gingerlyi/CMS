<!DOCTYPE html>
@php($site = \App\Models\SiteSetting::current())
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" style="--brand: {{ $site->primary_color }}; --brand-2: {{ $site->secondary_color }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">

        <link rel="icon" href="{{ $site->logo_url ?? '/favicon.ico' }}">

        <title inertia>{{ request()->routeIs('home*') ? "{$site->content['seo_title']} | {$site->site_name}" : $site->site_name }}</title>

        @unless (request()->routeIs('home*'))
            <meta name="robots" content="noindex">
        @endunless

        @if (request()->routeIs('home*'))
            {{-- Written here and not in React: WhatsApp and most crawlers never run the JavaScript. --}}
            <meta name="description" content="{{ $site->content['seo_text'] }}">
            <link rel="canonical" href="{{ url('/') }}">
            <meta property="og:type" content="website">
            <meta property="og:locale" content="id_ID">
            <meta property="og:site_name" content="{{ $site->site_name }}">
            <meta property="og:title" content="{{ $site->site_name }}">
            <meta property="og:description" content="{{ $site->content['seo_text'] }}">
            <meta property="og:url" content="{{ url('/') }}">
            <meta property="og:image" content="{{ url($site::SHARE_IMAGE) }}">
            <meta property="og:image:width" content="1200">
            <meta property="og:image:height" content="630">
            <meta name="twitter:card" content="summary_large_image">
            <script type="application/ld+json">@json($site->businessSchema())</script>

            {{-- Everything the opening screen needs, fetched ahead of the JavaScript. --}}
            <link rel="preload" as="font" type="font/woff2" href="/fonts/big-shoulders-display-900.woff2" crossorigin>
            <link rel="preload" as="font" type="font/woff2" href="/fonts/ibm-plex-sans-400.woff2" crossorigin>
            <link rel="preload" as="image" href="/images/peeps.png">
            @if ($site->logo_url)
                <link rel="preload" as="image" href="{{ $site->logo_url }}" fetchpriority="high">
            @endif
            {{-- The first paint matches the intro's opening frame, which takes over as soon as React mounts. --}}
            <style>
                #app:empty { position: fixed; inset: 0; background: #0e1013; }
                @if ($site->logo_url)
                    #app:empty::before { content: ''; position: absolute; top: 50%; left: 50%; width: 112px; height: 112px; transform: translate(-50%, -50%); background: #fff url('{{ $site->logo_url }}') center / 80px no-repeat; }
                @endif
            </style>
        @endif

        @routes
        @viteReactRefresh
        @vite(['resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
        @inertiaHead
    </head>
    <body class="font-sans antialiased">
        @inertia
    </body>
</html>
