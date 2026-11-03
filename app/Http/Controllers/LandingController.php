<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\Service;
use App\Models\Showcase;
use App\Models\SiteSetting;
use App\Models\Testimonial;
use App\Support\Phone;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Inertia\Inertia;
use Inertia\Response;

use function Illuminate\Support\defer;

class LandingController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('welcome', [
            'services' => Service::where('is_active', true)->orderBy('sort_order')->get(),
            'showcases' => Showcase::where('is_active', true)->orderBy('sort_order')->get(),
            'testimonials' => Testimonial::where('is_active', true)->orderBy('sort_order')->get(),
        ]);
    }

    public function order(Request $request): RedirectResponse
    {
        // A field people never see, which bots fill in. An error rather than a silent drop, in case a browser ever autofills it.
        $request->validate(['website' => ['prohibited']], ['website.prohibited' => 'Pesanan belum bisa dikirim. Silakan hubungi kami lewat WhatsApp.']);

        $order = Order::create($request->validate(Order::CUSTOMER_RULES));
        $wa = SiteSetting::current()->whatsapp;

        $text = "Halo, saya ingin pesan servis (Nota #{$order->id})\n"
            ."Nama: {$order->name}\n"
            .'Layanan: '.($order->service?->name ?? '-')."\n"
            ."Alat: {$order->device}\n"
            ."Keluhan: {$order->complaint}\n"
            .'Cek status: '.route('track', ['nota' => $order->id]);

        $this->notifyShop($order);

        return back()->with([
            'wa_url' => $wa ? "https://wa.me/{$wa}?text=".rawurlencode($text) : null,
            'nota' => $order->id,
        ]);
    }

    public function status(Request $request): Response
    {
        return Inertia::render('track', ['nota' => $request->integer('nota') ?: null]);
    }

    public function checkStatus(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'nota' => ['required', 'regex:/^#?\d{1,10}$/'],
            'phone' => ['required', 'string', 'max:20', 'regex:/\d/'],
        ]);

        $order = Order::with('service:id,name')->find(ltrim($data['nota'], '#'));

        // One answer for a wrong number and a wrong phone, so this can't be used to find out which notas exist.
        if (! $order || $order->wa_number !== Phone::international($data['phone'])) {
            return back()->withErrors(['nota' => 'Nota tidak ditemukan. Cek lagi nomor nota dan nomor HP-nya.']);
        }

        // Only what the customer needs: the admin's notes stay out of this.
        return back()->with('tracked', [
            'id' => $order->id,
            'status' => $order->status,
            'service' => $order->service?->name,
            'device' => $order->device,
            'received_at' => $order->created_at,
            'completed_at' => $order->completed_at,
            'final_cost' => $order->final_cost,
        ]);
    }

    /** Customers don't always press send in WhatsApp, so the shop hears about the order separately. */
    private function notifyShop(Order $order): void
    {
        ['token' => $token, 'chat_id' => $chat] = config('services.telegram');

        if (! $token || ! $chat) {
            return;
        }

        // After the response, so a slow Telegram never keeps the customer waiting or loses the order.
        defer(fn () => rescue(fn () => Http::timeout(5)->post("https://api.telegram.org/bot{$token}/sendMessage", [
            'chat_id' => $chat,
            'text' => "Pesanan baru #{$order->id}\n"
                ."{$order->name} ({$order->phone})\n"
                .($order->service?->name ?? 'Layanan belum dipilih')." / {$order->device}\n"
                ."Keluhan: {$order->complaint}\n\n"
                .route('admin.orders.index', ['status' => 'baru']),
        ])->throw()));
    }
}
