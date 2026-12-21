import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export const rupiah = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });

// Per scroll instead of CSS scroll-behavior: ScrollTrigger moves the page while it measures, and CSS would stretch those
// moves into drifts it then cuts short, leaving the page in the wrong place.
export const scrollMotion = (): ScrollBehavior => (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}
