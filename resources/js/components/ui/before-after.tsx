import { type Showcase } from '@/types';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useEffect, useRef, useState, type CSSProperties } from 'react';

gsap.registerPlugin(ScrollTrigger);

// A native range input lies on top of the photos, invisible: dragging, touch and keyboard all come with it.
function Slider({ item }: { item: Showcase }) {
    const frame = useRef<HTMLDivElement>(null);
    const hint = useRef<gsap.core.Tween | null>(null);
    const [split, setSplit] = useState(50);

    // Sweeps across once on arrival, which is what tells visitors it can be dragged.
    useEffect(() => {
        const mm = gsap.matchMedia();
        mm.add('(prefers-reduced-motion: no-preference)', () => {
            const state = { value: 86 };
            setSplit(state.value);
            hint.current = gsap.to(state, {
                value: 50,
                duration: 1.5,
                ease: 'expo.inOut',
                onUpdate: () => setSplit(state.value),
                scrollTrigger: { trigger: frame.current, start: 'top 65%', once: true },
            });
        });
        return () => mm.revert();
    }, []);

    return (
        <figure>
            <div
                ref={frame}
                className="relative aspect-[4/3] overflow-hidden rounded-[6px] border border-white/10 bg-black"
                // The browser keeps the 44px thumb inside the track, so this is where its centre really is.
                style={{ '--split': `calc(22px + (100% - 44px) * ${split / 100})` } as CSSProperties}
            >
                <img src={item.image_url as string} alt={`${item.title}, sesudah`} loading="lazy" className="absolute inset-0 size-full object-cover" />
                <span className="text-ink absolute top-3 right-3 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold">Sesudah</span>

                <div className="absolute inset-0" style={{ clipPath: 'inset(0 calc(100% - var(--split)) 0 0)' }}>
                    <img
                        src={item.before_image_url as string}
                        alt={`${item.title}, sebelum`}
                        loading="lazy"
                        className="absolute inset-0 size-full object-cover"
                    />
                    <span className="bg-brand-2/90 absolute top-3 left-3 rounded-full px-3 py-1 text-xs font-semibold text-white">Sebelum</span>
                </div>

                <input
                    type="range"
                    min={0}
                    max={100}
                    step={0.5}
                    value={split}
                    aria-label={`Geser untuk membandingkan ${item.title} sebelum dan sesudah`}
                    onChange={(e) => {
                        hint.current?.kill();
                        setSplit(Number(e.target.value));
                    }}
                    className="peer absolute inset-0 z-10 size-full cursor-ew-resize touch-pan-y appearance-none bg-transparent opacity-0 [&::-moz-range-thumb]:size-11 [&::-moz-range-thumb]:border-0 [&::-webkit-slider-thumb]:size-11 [&::-webkit-slider-thumb]:appearance-none"
                />
                <span aria-hidden className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white" style={{ left: 'var(--split)' }} />
                <span
                    aria-hidden
                    className="text-ink peer-focus-visible:outline-brand absolute top-1/2 grid size-11 -translate-1/2 place-items-center rounded-full bg-white shadow-lg outline-offset-2 peer-focus-visible:outline-2"
                    style={{ left: 'var(--split)' }}
                >
                    {/* Grip lines, the way a slider knob is ridged so a thumb can find it. */}
                    <span className="flex gap-1">
                        <span className="bg-ink/40 h-4 w-0.5 rounded-full" />
                        <span className="bg-ink/40 h-4 w-0.5 rounded-full" />
                    </span>
                </span>
            </div>
            <figcaption className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4">
                <span className="poster text-[clamp(1.6rem,3vw,2.4rem)]">{item.title}</span>
                {item.subtitle && <span className="text-sm text-white/65">{item.subtitle}</span>}
            </figcaption>
        </figure>
    );
}

export function BeforeAfter({ title, items }: { title: string; items: Showcase[] }) {
    if (items.length === 0) return null;

    return (
        <section id="sebelum-sesudah" className="relative scroll-mt-0 border-t border-white/10 px-5 pt-20 pb-16 sm:pb-20 text-white sm:px-8 md:py-32">
            <div className="mx-auto max-w-[1240px]">
                <h2 className="display overflow-hidden pb-[0.05em] text-[clamp(min(9vw,2.6rem),7vw,6.5rem)]">
                    <span data-reveal className="block">
                        {title}
                    </span>
                </h2>
                <div data-stagger className={`mt-10 grid gap-10 md:mt-14 ${items.length === 1 ? 'max-w-4xl' : 'md:grid-cols-2 md:gap-6'}`}>
                    {items.map((item) => (
                        <Slider key={item.id} item={item} />
                    ))}
                </div>
            </div>
        </section>
    );
}
