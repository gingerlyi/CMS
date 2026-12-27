import { cn } from '@/lib/utils';
import { AnimatePresence, motion, MotionConfig, useMotionValueEvent, useScroll } from 'framer-motion';
import { Children, cloneElement, isValidElement, useEffect, useState, type MouseEvent, type ReactElement, type ReactNode } from 'react';

// One timing for everything that changes together, so the bar moves as a single piece.
export const navMotion = 'duration-[600ms] ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:duration-0';
const barShadow =
    'shadow-[0_1px_2px_rgb(14_16_19/0.06)] after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:opacity-0 after:shadow-[0_12px_32px_-8px_rgb(14_16_19/0.25)] after:transition-opacity data-[compact=true]:after:opacity-100 after:duration-[600ms] after:ease-[cubic-bezier(0.4,0,0.2,1)]';
const easeOut = [0.16, 1, 0.3, 1] as const;

// Full width at the top of the page, a floating box once scrolled. Children can style themselves for the pill with
// group-data-[compact=true]/nav:*.
export function Navbar({ children, className }: { children: ReactNode; className?: string }) {
    const { scrollY } = useScroll();
    const [visible, setVisible] = useState(false);
    const [away, setAway] = useState(false);

    // Two thresholds, so resting right at the edge doesn't make the bar flicker between its two shapes.
    // Out of the way while scrolling down; back as soon as the visitor scrolls up.
    useMotionValueEvent(scrollY, 'change', (latest) => {
        setVisible((was) => latest > (was ? 60 : 120));
        const delta = latest - (scrollY.getPrevious() ?? latest);
        if (latest < 120 || delta < -4) setAway(false);
        else if (delta > 4) setAway(true);
    });

    return (
        <MotionConfig reducedMotion="user">
            {/* Wider than the pill, so it must not catch clicks meant for the page beside it. */}
            <header
                className={cn(
                    'pointer-events-none fixed inset-x-0 top-0 z-50 px-2 pt-2 transition-transform sm:px-4 sm:pt-3',
                    navMotion,
                    away && '-translate-y-[140%]',
                    className,
                )}
            >
                <div data-nav>
                    {Children.map(children, (child) =>
                        isValidElement(child) ? cloneElement(child as ReactElement<{ visible?: boolean }>, { visible }) : child,
                    )}
                </div>
            </header>
        </MotionConfig>
    );
}

export function NavBody({ children, className, visible }: { children: ReactNode; className?: string; visible?: boolean }) {
    return (
        <nav
            data-compact={!!visible}
            className={cn(
                'group/nav border-white/10 text-white pointer-events-auto relative mx-auto hidden items-center justify-between gap-4 rounded-2xl border py-2 pr-2 pl-3 backdrop-blur-xl transition-[width,transform,background-color] will-change-[width] lg:flex',
                navMotion,
                barShadow,
                visible ? 'w-[820px] translate-y-3 bg-[#1c1c1c]/85' : 'w-[min(100%,1400px)] bg-[#1c1c1c]/60',
                className,
            )}
        >
            {children}
        </nav>
    );
}

export function NavItems({
    items,
    active,
    onItemClick,
    className,
}: {
    items: { name: string; link: string }[];
    active?: string;
    onItemClick?: (event: MouseEvent<HTMLAnchorElement>, link: string) => void;
    className?: string;
}) {
    const [hovered, setHovered] = useState<number | null>(null);

    return (
        <div onMouseLeave={() => setHovered(null)} className={cn('flex flex-1 shrink-0 items-center justify-center text-[14px] font-medium', className)}>
            {items.map((item, idx) => (
                <a
                    key={item.link}
                    href={item.link}
                    onMouseEnter={() => setHovered(idx)}
                    onClick={(e) => onItemClick?.(e, item.link)}
                    className={cn(
                        'text-white/60 hover:text-white relative px-3.5 py-2 whitespace-nowrap transition-colors duration-300',
                        active === item.link && 'text-white',
                    )}
                >
                    {hovered === idx && (
                        <motion.span
                            layoutId="nav-hover"
                            transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                            className="absolute inset-0 rounded-full bg-white/[0.08]"
                        />
                    )}
                    <span className="relative">{item.name}</span>
                    {/* The section on screen: a small brand-coloured dot under its name. */}
                    <span
                        aria-hidden
                        className={cn(
                            'bg-brand absolute bottom-0.5 left-1/2 size-1 -translate-x-1/2 rounded-full transition-[opacity,transform] duration-300',
                            active === item.link ? 'scale-100 opacity-100' : 'scale-0 opacity-0',
                        )}
                    />
                </a>
            ))}
        </div>
    );
}

export function MobileNav({ children, className, visible }: { children: ReactNode; className?: string; visible?: boolean }) {
    return (
        <nav
            data-compact={!!visible}
            className={cn(
                'group/nav border-white/10 text-white pointer-events-auto relative mx-auto rounded-2xl border py-1 pr-1 pl-2 backdrop-blur-xl transition-[width,transform,background-color] will-change-[width] lg:hidden',
                navMotion,
                barShadow,
                visible ? 'w-[94%] translate-y-1.5 bg-[#1c1c1c]/85' : 'w-full bg-[#1c1c1c]/60',
                className,
            )}
        >
            {children}
        </nav>
    );
}

export function MobileNavHeader({ children, className }: { children: ReactNode; className?: string }) {
    return <div className={cn('flex w-full items-center justify-between gap-2', className)}>{children}</div>;
}

// Covers the whole screen under the bar, growing out of the menu button. Sits outside the bar in the DOM: the bar's
// transform and blur would otherwise trap `fixed` inside it.
export function MobileNavMenu({ children, className, isOpen, onClose }: { children: ReactNode; className?: string; isOpen: boolean; onClose: () => void }) {
    useEffect(() => {
        if (!isOpen) return;
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
        // A rotated tablet can end up wide enough that the button to close this is gone.
        const desktop = window.matchMedia('(min-width: 1024px)');
        const page = document.documentElement;
        const overflow = page.style.overflow;
        window.addEventListener('keydown', onKey);
        desktop.addEventListener('change', onClose);
        page.style.overflow = 'hidden';
        return () => {
            window.removeEventListener('keydown', onKey);
            desktop.removeEventListener('change', onClose);
            page.style.overflow = overflow;
        };
    }, [isOpen, onClose]);

    return (
        <MotionConfig reducedMotion="user">
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        data-mobile-menu
                        initial={{ clipPath: 'circle(0% at calc(100% - 36px) 36px)' }}
                        animate={{ clipPath: 'circle(150% at calc(100% - 36px) 36px)', transition: { duration: 0.7, ease: easeOut } }}
                        exit={{ clipPath: 'circle(0% at calc(100% - 36px) 36px)', transition: { duration: 0.4, ease: [0.7, 0, 0.84, 0] } }}
                        className={cn('fixed inset-0 z-40 bg-[#141414] text-white overflow-y-auto overscroll-contain motion-reduce:[clip-path:none!important] lg:hidden', className)}
                    >
                        {children}
                    </motion.div>
                )}
            </AnimatePresence>
        </MotionConfig>
    );
}

export function MobileNavLink({
    href,
    index,
    active,
    onClick,
    children,
}: {
    href: string;
    index: number;
    active?: boolean;
    onClick: (event: MouseEvent<HTMLAnchorElement>) => void;
    children: ReactNode;
}) {
    return (
        <a href={href} onClick={onClick} className="block overflow-hidden border-b border-white/15">
            <motion.span
                initial={{ y: '105%' }}
                animate={{ y: 0 }}
                transition={{ duration: 0.7, ease: easeOut, delay: 0.1 + index * 0.05 }}
                className="block py-3.5"
            >
                {/* Not cn(): it takes the colour for a second font size and drops the first. */}
                <span className={`display text-[clamp(1.9rem,9vw,2.8rem)] ${active ? 'text-[color-mix(in_srgb,var(--brand)_55%,white)]' : ''}`}>{children}</span>
            </motion.span>
        </a>
    );
}

// Two lines that cross into an X.
export function MobileNavToggle({ isOpen, onClick }: { isOpen: boolean; onClick: () => void }) {
    const line = `absolute top-1/2 left-1/2 -ml-[11px] -mt-px h-0.5 w-[22px] bg-current transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]`;

    return (
        <button
            type="button"
            onClick={onClick}
            aria-expanded={isOpen}
            aria-label={isOpen ? 'Tutup menu' : 'Buka menu'}
            className="relative size-11 shrink-0 rounded-full transition-colors hover:bg-white/[0.08]"
        >
            <span aria-hidden className={cn(line, isOpen ? 'rotate-45' : '-translate-y-[4px]')} />
            <span aria-hidden className={cn(line, isOpen ? '-rotate-45' : 'translate-y-[4px]')} />
        </button>
    );
}
