import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export const rupiah = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}
