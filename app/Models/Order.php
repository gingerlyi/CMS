<?php

namespace App\Models;

use App\Support\Phone;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Order extends Model
{
    public const STATUSES = ['baru', 'diproses', 'selesai', 'batal'];

    /** What a customer tells us, on the website form or at the counter. */
    public const CUSTOMER_RULES = [
        'service_id' => ['nullable', 'exists:services,id'],
        'name' => ['required', 'string', 'max:100'],
        'phone' => ['required', 'string', 'max:20', 'regex:/^[0-9+\-\s]+$/'],
        'device' => ['required', 'string', 'max:100'],
        'complaint' => ['required', 'string', 'max:1000'],
    ];

    protected $guarded = ['id'];

    protected $casts = ['completed_at' => 'datetime'];

    protected $appends = ['wa_number'];

    protected static function booted(): void
    {
        static::saving(function (Order $order) {
            if ($order->isDirty('status')) {
                $order->completed_at = $order->status === 'selesai' ? now() : null;
            }
        });
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class);
    }

    public function getWaNumberAttribute(): string
    {
        return Phone::international($this->phone);
    }
}
