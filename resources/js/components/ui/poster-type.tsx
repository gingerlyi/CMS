import { type SiteSettings } from '@/types';
import { type CSSProperties } from 'react';

// Hover for buttons and links: a solid block rises from the bottom edge. Add before:bg-* and hover:text-* per use.
export const wipe =
    'relative isolate overflow-hidden transition-colors duration-300 before:absolute before:inset-0 before:-z-10 before:origin-bottom before:scale-y-0 before:transition-transform before:duration-300 before:ease-[cubic-bezier(0.16,1,0.3,1)] hover:before:scale-y-100';

export const fieldLabel = 'text-ink/60 mb-0.5 block text-sm';

// text-base on phones: iOS zooms the whole page into any input smaller than 16px.
export const field =
    'border-ink/35 text-ink placeholder:text-ink/35 focus:border-brand w-full rounded-none border-0 border-b bg-transparent py-2 text-base transition-colors outline-none focus:shadow-[0_1px_0_0_var(--brand)] sm:text-[15px]';

// Torn edge along the bottom, like a slip off a receipt roll.
const tornMask = 'conic-gradient(from -45deg at bottom, #0000, #000 1deg 89deg, #0000 90deg) 50% 100% / 18px 100%';
export const tornEdge: CSSProperties = { mask: tornMask, WebkitMask: tornMask };

// `dark`: the logo's deep red and navy sink into a dark ground, so it is shown brighter there.
export function Logo({ settings, className = 'size-10', dark = false }: { settings: SiteSettings; className?: string; dark?: boolean }) {
    return settings.logo_url ? (
        <img src={settings.logo_url} alt={settings.site_name} width={96} height={96} fetchPriority="high" className={`${className} object-contain ${dark ? 'brightness-150' : ''}`} />
    ) : (
        <span className={`${className} bg-brand grid place-items-center rounded-[10px] font-semibold text-white`}>{settings.site_name.charAt(0)}</span>
    );
}

// Two-tone like the logo and stacked beside it: first word navy on top, the rest red underneath.
// `dark`: for dark pages, the name turns light. The logo is a cut-out, a touch larger there to hold its own.
export function Wordmark({ settings, nameClassName = '', dark = false }: { settings: SiteSettings; nameClassName?: string; dark?: boolean }) {
    const [first, ...rest] = settings.site_name.split(' ');

    return (
        <span className="flex min-w-0 items-center gap-1.5">
            <Logo dark={dark} settings={settings} className={`shrink-0 ${dark ? 'size-10 sm:size-12' : 'size-9 sm:size-10'}`} />
            <span className={`grid min-w-0 ${nameClassName}`}>
                <span className="logotype flex min-w-0 flex-col pr-1 text-[0.8rem] whitespace-nowrap sm:text-[0.9rem]">
                    <span className={`${dark ? 'text-white' : 'text-brand-2'} truncate group-data-[compact=true]/nav:[text-overflow:clip]`}>{first}</span>
                    <span className={`${dark ? 'text-[color-mix(in_srgb,var(--brand)_45%,white)]' : 'text-brand'} truncate group-data-[compact=true]/nav:[text-overflow:clip]`}>
                        {rest.join(' ')}
                    </span>
                </span>
            </span>
        </span>
    );
}

// The slot of the receipt printer the order and nota slips feed out of.
export function Printer() {
    return (
        <div aria-hidden className="bg-brand-2 relative z-10 rounded-[14px] p-2.5 shadow-[0_14px_24px_-12px_rgb(14_16_19/0.5)]">
            <div className="h-2 rounded-full bg-black/60" />
        </div>
    );
}

// Graph paper: fine lines every 28px, heavier every fifth, tinted with the brand colour.
export const graphPaper: CSSProperties = {
    backgroundImage: [
        'linear-gradient(to right, color-mix(in srgb, var(--brand) 26%, transparent) 1px, transparent 1px)',
        'linear-gradient(to bottom, color-mix(in srgb, var(--brand) 26%, transparent) 1px, transparent 1px)',
        'linear-gradient(to right, color-mix(in srgb, var(--brand) 11%, transparent) 1px, transparent 1px)',
        'linear-gradient(to bottom, color-mix(in srgb, var(--brand) 11%, transparent) 1px, transparent 1px)',
    ].join(','),
    backgroundSize: '140px 140px, 140px 140px, 28px 28px, 28px 28px',
};
