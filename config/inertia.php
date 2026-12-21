<?php

// Only what differs from the package defaults: pages live in js/pages, not js/Pages.
// Windows ignores the case, Linux (CI, server) does not.
return [

    'page_paths' => [resource_path('js/pages')],

    'testing' => [
        'ensure_pages_exist' => true,
        'page_paths' => [resource_path('js/pages')],
        'page_extensions' => ['js', 'jsx', 'svelte', 'ts', 'tsx', 'vue'],
    ],

];
