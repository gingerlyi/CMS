<?php

namespace App\Http\Middleware;

use App\Models\Order;
use App\Models\SiteSetting;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'settings' => fn () => SiteSetting::current(),
            'newOrderCount' => fn () => $request->user() ? Order::where('status', 'baru')->count() : 0,
            'flash' => [
                'wa_url' => fn () => $request->session()->get('wa_url'),
                'nota' => fn () => $request->session()->get('nota'),
                'tracked' => fn () => $request->session()->get('tracked'),
            ],
            'auth' => [
                'user' => $request->user(),
            ],
        ];
    }
}
