<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * The location section no longer has a globe. Drop the old text that told visitors to tap it, but only where it is
     * still the seeded wording, so the current default shows through. Anything edited from the admin stays.
     */
    public function up(): void
    {
        foreach (DB::table('site_settings')->get() as $row) {
            $content = json_decode($row->content ?? '[]', true) ?: [];
            if (($content['location_text'] ?? null) !== 'Tekan titik merah di globe untuk melihat letak kami di peta.') {
                continue;
            }
            unset($content['location_text']);
            DB::table('site_settings')->where('id', $row->id)->update(['content' => json_encode($content)]);
        }
    }
};
