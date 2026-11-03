<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

class Showcase extends Model
{
    protected $guarded = ['id'];

    protected $casts = ['is_active' => 'boolean'];

    protected $appends = ['image_url', 'before_image_url'];

    public function getImageUrlAttribute(): ?string
    {
        return $this->urlOf($this->image_path);
    }

    public function getBeforeImageUrlAttribute(): ?string
    {
        return $this->urlOf($this->before_image_path);
    }

    private function urlOf(?string $path): ?string
    {
        if (! $path) {
            return null;
        }

        // Paths starting with "/" are bundled files in public/ (the dummy photos), the rest are uploads.
        return str_starts_with($path, '/') ? $path : Storage::disk('public')->url($path);
    }
}
