<?php

use App\Http\Middleware\HandleInertiaRequests;
use App\Http\Middleware\RedirectToHttps;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets;
use Symfony\Component\HttpFoundation\Response;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware) {
        // Runs behind Nginx / Nginx Proxy Manager, which terminates HTTPS and forwards X-Forwarded-* headers.
        $middleware->trustProxies(at: '*');
        $middleware->prepend(RedirectToHttps::class);

        $middleware->web(append: [
            HandleInertiaRequests::class,
            AddLinkHeadersForPreloadedAssets::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions) {
        // Inertia shows these bare error pages in a popup. Stay on the form and say what happened instead; the next try works.
        $exceptions->respond(fn (Response $response) => match ($response->getStatusCode()) {
            419 => back(303)->withErrors(['form' => 'Halaman ini sudah terlalu lama terbuka. Silakan kirim sekali lagi.']),
            429 => back(303)->withErrors(['form' => 'Terlalu banyak percobaan. Tunggu sebentar, lalu kirim lagi.']),
            default => $response,
        });
    })->create();
