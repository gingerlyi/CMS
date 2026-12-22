<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

// Visitors who type http:// get the https:// address, as Cloudflare's "Always Use HTTPS" would do.
// Only requests the proxy marks as plain http; Docker's own health check carries no such header.
class RedirectToHttps
{
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->header('X-Forwarded-Proto') === 'http') {
            return redirect()->secure($request->getRequestUri(), 301);
        }

        return $next($request);
    }
}
