import { type SiteSettings } from '@/types';
import { Wrench } from 'lucide-react';
import { Fragment, type CSSProperties, type ReactNode } from 'react';

// Hover for buttons and links: a solid block rises from the bottom edge. Add before:bg-* and hover:text-* per use.
export const wipe =
    'relative isolate overflow-hidden transition-colors duration-300 before:absolute before:inset-0 before:-z-10 before:origin-bottom before:scale-y-0 before:transition-transform before:duration-300 before:ease-[cubic-bezier(0.16,1,0.3,1)] hover:before:scale-y-100';

export const fieldLabel = 'text-ink/60 mb-0.5 block font-mono text-[11px] font-medium tracking-[0.12em] uppercase';

// text-base on phones: iOS zooms the whole page into any input smaller than 16px.
export const field =
    'border-ink/35 text-ink placeholder:text-ink/35 focus:border-brand w-full rounded-none border-0 border-b bg-transparent py-2 text-base transition-colors outline-none focus:shadow-[0_1px_0_0_var(--brand)] sm:text-[15px]';

// Torn edge along the bottom, like a slip off a receipt roll.
const tornMask = 'conic-gradient(from -45deg at bottom, #0000, #000 1deg 89deg, #0000 90deg) 50% 100% / 18px 100%';
export const tornEdge: CSSProperties = { mask: tornMask, WebkitMask: tornMask };

export function Logo({ settings, className = 'size-10' }: { settings: SiteSettings; className?: string }) {
    return settings.logo_url ? (
        <img src={settings.logo_url} alt={settings.site_name} width={96} height={96} fetchPriority="high" className={`${className} object-contain`} />
    ) : (
        <span className={`${className} bg-brand grid place-items-center text-white`}>
            <Wrench className="size-1/2" />
        </span>
    );
}

// Two-tone like the logo: first word navy, the rest red.
export function Wordmark({ settings, nameClassName = '' }: { settings: SiteSettings; nameClassName?: string }) {
    const [first, ...rest] = settings.site_name.split(' ');

    return (
        <span className="flex min-w-0 items-center gap-2 sm:gap-3">
            <Logo settings={settings} className="size-9 shrink-0 sm:size-10" />
            <span className={`grid min-w-0 ${nameClassName}`}>
                <span className="poster min-w-0 truncate py-0.5 text-nowrap! text-[min(1.3rem,5vw)] leading-none group-data-[compact=true]/nav:[text-overflow:clip] sm:text-[1.65rem]">
                    <span className="text-brand-2">{first}</span> <span className="text-brand">{rest.join(' ')}</span>
                </span>
            </span>
        </span>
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

const tones = {
    ink: 'bg-ink text-paper',
    brand: 'bg-brand text-white',
    paper: 'bg-paper text-ink',
};

// A strip of label-maker tape, the kind stuck on a device at the repair bench. Used for the small section labels.
export function Tape({ children, tone = 'ink', className = '' }: { children: ReactNode; tone?: keyof typeof tones; className?: string }) {
    return (
        <span
            data-tape
            className={`${tones[tone]} ${className} inline-block -rotate-2 px-2.5 py-1 font-mono text-xs font-medium tracking-[0.14em] whitespace-nowrap uppercase shadow-[0_1px_2px_rgb(0_0_0/0.35)] sm:text-[13px]`}
        >
            {children}
        </span>
    );
}

// Each word in its own clipping box so it can rise into view (driven by the [data-word] tween in welcome.tsx).
export function Words({ text }: { text: string }) {
    return text.split(' ').map((word, i) => (
        <Fragment key={i}>
            <span className="-my-[0.05em] inline-block overflow-hidden py-[0.05em] align-bottom">
                <span data-word className="inline-block">
                    {word}
                </span>
            </span>{' '}
        </Fragment>
    ));
}
