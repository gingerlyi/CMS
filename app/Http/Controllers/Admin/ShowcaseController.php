<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Showcase;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class ShowcaseController extends Controller
{
    private const PHOTOS = ['image' => 'image_path', 'before_image' => 'before_image_path'];

    public function index(): Response
    {
        return Inertia::render('admin/showcases', [
            'showcases' => Showcase::orderBy('sort_order')->get(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        Showcase::create($this->validated($request));

        return back();
    }

    public function update(Request $request, Showcase $showcase): RedirectResponse
    {
        $data = $this->validated($request);

        foreach (self::PHOTOS as $column) {
            if (array_key_exists($column, $data) && $showcase->{$column}) {
                Storage::disk('public')->delete($showcase->{$column});
            }
        }

        $showcase->update($data);

        return back();
    }

    public function destroy(Showcase $showcase): RedirectResponse
    {
        Storage::disk('public')->delete(array_filter([$showcase->image_path, $showcase->before_image_path]));

        $showcase->delete();

        return back();
    }

    private function validated(Request $request): array
    {
        $data = $request->validate([
            'tag' => ['nullable', 'string', 'max:50'],
            'title' => ['required', 'string', 'max:100'],
            'subtitle' => ['nullable', 'string', 'max:100'],
            'description' => ['nullable', 'string', 'max:500'],
            'is_active' => ['boolean'],
            'sort_order' => ['integer', 'min:0', 'max:999999'],
            'image' => ['nullable', 'image', 'max:4096'],
            'before_image' => ['nullable', 'image', 'max:4096'],
            'remove_before_image' => ['boolean'],
        ]);

        foreach (self::PHOTOS as $field => $column) {
            if ($request->hasFile($field)) {
                $data[$column] = $request->file($field)->store('showcases', 'public');
            }
            unset($data[$field]);
        }

        if ($request->boolean('remove_before_image')) {
            $data['before_image_path'] ??= null;
        }
        unset($data['remove_before_image']);

        return $data;
    }
}
