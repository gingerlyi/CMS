import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ReactNode, type TouchEvent } from 'react';
import { Tape, Words } from './poster-type';

export interface CarouselItem {
    tag?: string | null;
    titleLine1: string;
    titleLine2?: string | null;
    desc?: string | null;
    img?: string | null;
    /** Shown on a flat brand colour when there is no photo. */
    icon?: ReactNode;
    ctaText?: string;
    ctaUrl?: string;
}

export interface CoverFlowCarouselProps {
    items: CarouselItem[];
    sectionLabel?: string;
    title?: string;
    autoplay?: boolean;
    autoplayDelay?: number;
    className?: string;
    id?: string;
    onCtaClick?: (item: CarouselItem) => void;
}

// Position of each card relative to the centre one: [translateX px, scale, rotateY deg, opacity, zIndex, filter]
// Only the job in front is in colour; the ones waiting beside it stay black and white.
const slots: Record<string, [number, number, number, number, number, string]> = {
    '0': [0, 1, 0, 1, 30, 'grayscale(0)'],
    '1': [300, 0.84, -24, 1, 20, 'grayscale(1)'],
    '2': [540, 0.68, -38, 1, 10, 'grayscale(1)'],
    '-1': [-300, 0.84, 24, 1, 20, 'grayscale(1)'],
    '-2': [-540, 0.68, 38, 1, 10, 'grayscale(1)'],
};
const hidden: [number, number, number, number, number, string] = [0, 0.4, 0, 0, 0, 'grayscale(1)'];

export function CoverFlowCarousel({
    items,
    sectionLabel,
    title,
    autoplay = true,
    autoplayDelay = 5000,
    className = '',
    id,
    onCtaClick,
}: CoverFlowCarouselProps) {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isHovered, setIsHovered] = useState(false);
    // Shrinks the card spread on narrow screens so side cards still peek in.
    const [spread, setSpread] = useState(1);
    const touchStartX = useRef(0);
    const total = items.length;

    const nextSlide = useCallback(() => setCurrentIndex((prev) => (prev + 1) % total), [total]);
    const prevSlide = useCallback(() => setCurrentIndex((prev) => (prev - 1 + total) % total), [total]);

    useEffect(() => {
        const onResize = () => setSpread(Math.min(1, window.innerWidth / 1100));
        onResize();
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);

    useEffect(() => {
        if (!autoplay || isHovered || total <= 1) return;
        const interval = setInterval(nextSlide, autoplayDelay);
        return () => clearInterval(interval);
    }, [autoplay, autoplayDelay, isHovered, nextSlide, total]);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            // Don't hijack arrow keys while the visitor is typing in a form.
            if ((e.target as HTMLElement).closest('input, textarea, select, [contenteditable]')) return;
            if (e.key === 'ArrowLeft') prevSlide();
            if (e.key === 'ArrowRight') nextSlide();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [nextSlide, prevSlide]);

    const handleTouchEnd = (e: TouchEvent) => {
        const diff = e.changedTouches[0].clientX - touchStartX.current;
        if (Math.abs(diff) > 45) {
            if (diff < 0) nextSlide();
            else prevSlide();
        }
    };

    if (total === 0) return null;

    return (
        <section
            id={id}
            className={`bg-paper text-ink relative w-full overflow-hidden px-4 py-20 select-none sm:px-8 md:py-28 ${className}`}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            onTouchStart={(e) => (touchStartX.current = e.touches[0].clientX)}
            onTouchEnd={handleTouchEnd}
        >
            <div className="relative mx-auto w-full max-w-[1400px]">
                {sectionLabel && <Tape tone="brand">{sectionLabel}</Tape>}
                {title && (
                    <h2 data-drift className="poster mt-3 text-[clamp(3rem,7vw,8.5rem)]">
                        <Words text={title} />
                    </h2>
                )}

                {/* 3D coverflow stage */}
                <div data-reveal="zoom" className="relative mt-10 flex h-[560px] w-full items-center justify-center [perspective:1400px] md:mt-14">
                    {items.map((item, idx) => {
                        let offset = (idx - currentIndex + total) % total;
                        if (offset > total / 2) offset -= total;
                        const [x, scale, rotate, opacity, zIndex, filter] = slots[offset] ?? hidden;
                        const isCenter = offset === 0;

                        return (
                            <article
                                key={idx}
                                onClick={() => !isCenter && setCurrentIndex(idx)}
                                className={`border-ink absolute flex h-[550px] w-[min(350px,80vw)] flex-col border bg-white transition-all duration-[800ms] ease-[cubic-bezier(0.25,1,0.5,1)] ${isCenter ? 'shadow-[0_40px_60px_-30px_rgb(0_0_0/0.5)]' : 'cursor-pointer'}`}
                                style={{ transform: `translateX(${x * spread}px) scale(${scale}) rotateY(${rotate}deg)`, opacity, zIndex, filter }}
                            >
                                <div className="bg-brand-2 relative min-h-0 flex-1 overflow-hidden">
                                    {item.img ? (
                                        <img src={item.img} alt={item.titleLine1} loading="lazy" className="size-full object-cover" />
                                    ) : (
                                        <div className="grid size-full place-items-center text-white/90 [&_svg]:size-28 [&_svg]:stroke-[1.25]">{item.icon}</div>
                                    )}
                                    {item.tag && (
                                        <span className="bg-ink text-paper absolute top-3 left-3 -rotate-2 px-2 py-0.5 font-mono text-[11px] tracking-wider uppercase">
                                            {item.tag}
                                        </span>
                                    )}
                                </div>

                                <div className="p-4 text-left">
                                    <h3 className="poster text-[2.1rem]">{item.titleLine1}</h3>
                                    {item.titleLine2 && (
                                        <p className="text-brand mt-1.5 font-mono text-xs font-medium tracking-wider uppercase">{item.titleLine2}</p>
                                    )}
                                    {item.desc && <p className="text-ink/75 mt-2 min-h-[3.75rem] text-sm leading-snug">{item.desc}</p>}
                                    {item.ctaText && (
                                        <a
                                            href={item.ctaUrl || '#'}
                                            tabIndex={isCenter ? 0 : -1}
                                            onClick={(e) => {
                                                if (onCtaClick) {
                                                    e.preventDefault();
                                                    onCtaClick(item);
                                                }
                                            }}
                                            className={`group border-ink hover:text-brand mt-3 flex items-center justify-between border-t pt-3 text-sm font-semibold transition-[color,opacity] duration-500 ${isCenter ? '' : 'pointer-events-none opacity-0'}`}
                                        >
                                            {item.ctaText}
                                            <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
                                        </a>
                                    )}
                                </div>
                            </article>
                        );
                    })}
                </div>

                {total > 1 && (
                    <div data-reveal className="mt-8 flex items-center gap-4 md:mt-10">
                        <span className="font-mono text-sm tabular-nums">
                            {String(currentIndex + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
                        </span>
                        {/* One segment per job; the current one fills up until the next card comes round. */}
                        <div className="flex flex-1 gap-1.5">
                            {items.map((item, idx) => (
                                <button
                                    key={idx}
                                    type="button"
                                    onClick={() => setCurrentIndex(idx)}
                                    aria-label={`Ke ${item.titleLine1}`}
                                    className="group flex-1 py-2"
                                >
                                    <span className={`relative block h-1 overflow-hidden transition-colors ${idx < currentIndex ? 'bg-ink' : 'bg-ink/20 group-hover:bg-ink/40'}`}>
                                        {idx === currentIndex && (
                                            <span
                                                key={isHovered ? 'held' : 'running'}
                                                className={`bg-brand absolute inset-0 origin-left ${autoplay && !isHovered ? 'animate-fill' : ''}`}
                                                style={{ animationDuration: `${autoplayDelay}ms` }}
                                            />
                                        )}
                                    </span>
                                </button>
                            ))}
                        </div>
                        <div className="flex">
                            {(['prev', 'next'] as const).map((dir) => (
                                <button
                                    key={dir}
                                    type="button"
                                    onClick={dir === 'prev' ? prevSlide : nextSlide}
                                    aria-label={dir === 'prev' ? 'Sebelumnya' : 'Berikutnya'}
                                    className="border-ink hover:bg-ink hover:text-paper -ml-px grid size-11 place-items-center border transition-colors active:scale-95"
                                >
                                    {dir === 'prev' ? <ArrowLeft className="size-4" /> : <ArrowRight className="size-4" />}
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </section>
    );
}

export default CoverFlowCarousel;
