<?php

namespace App\Support;

class Phone
{
    /** wa.me only accepts international numbers: 0812-3456 becomes 628123456. */
    public static function international(string $phone): string
    {
        return preg_replace('/\D/', '', preg_replace('/^(0|(?=8))/', '62', $phone));
    }
}
