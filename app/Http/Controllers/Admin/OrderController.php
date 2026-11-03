<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Service;
use App\Models\SiteSetting;
use Illuminate\Contracts\View\View;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class OrderController extends Controller
{
    public function index(Request $request): Response|RedirectResponse
    {
        $status = $request->query('status');
        $search = trim((string) $request->query('q'));
        $orders = Order::with('service:id,name')
            ->when(in_array($status, Order::STATUSES), fn ($q) => $q->where('status', $status))
            ->when($search !== '', function ($q) use ($search) {
                // The same phone can be stored or typed as 0812, 62812 or +62 812, so only the part after the prefix is compared.
                $digits = preg_replace('/^(62|0)/', '', preg_replace('/\D/', '', $search));

                $q->where(fn ($q) => $q
                    ->where('name', 'like', "%{$search}%")
                    ->orWhere('device', 'like', "%{$search}%")
                    ->when($digits !== '', fn ($q) => $q->orWhere('id', $digits))
                    ->when(strlen($digits) >= 5, fn ($q) => $q->orWhereRaw("REPLACE(REPLACE(phone, '-', ''), ' ', '') like ?", ["%{$digits}%"])));
            })
            ->latest()
            ->paginate(20)
            ->withQueryString();

        // The last row of the last page was just removed: without this the admin is left on an empty page with no links.
        if ($orders->isEmpty() && $orders->currentPage() > 1) {
            return to_route('admin.orders.index', ['page' => $orders->lastPage()] + $request->query());
        }

        return Inertia::render('admin/orders', [
            'orders' => $orders,
            'status' => $status,
            'search' => $search,
            'counts' => Order::selectRaw('status, count(*) as total')->groupBy('status')->pluck('total', 'status'),
            'services' => Service::orderBy('sort_order')->get(['id', 'name']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        Order::create($request->validate($this->rules()));

        return back();
    }

    public function update(Request $request, Order $order): RedirectResponse
    {
        // The dropdown in the list sends only the status, the edit form sends everything.
        $order->update($request->validate(Arr::map($this->rules(), fn ($rules) => ['sometimes', ...$rules])));

        return back();
    }

    public function destroy(Order $order): RedirectResponse
    {
        $order->delete();

        return back();
    }

    public function nota(Order $order): View
    {
        return view('nota', ['order' => $order->load('service:id,name'), 'site' => SiteSetting::current()]);
    }

    private function rules(): array
    {
        return Order::CUSTOMER_RULES + [
            'status' => ['required', Rule::in(Order::STATUSES)],
            'final_cost' => ['nullable', 'integer', 'min:0', 'max:999999999'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ];
    }
}
