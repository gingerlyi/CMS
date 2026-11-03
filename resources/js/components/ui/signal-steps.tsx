import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useEffect, useRef, useState } from 'react';
import { graphPaper, Tape, Words } from './poster-type';

gsap.registerPlugin(ScrollTrigger);

export type SignalStep = { title: string; text: string; status: string };

// What the scope draws across the three steps: flat (dead), erratic (being diagnosed), a clean sine (working again).
// t runs 0..1 over the whole chart, the result is -1..1.
function signal(t: number) {
    if (t < 1 / 3) return Math.sin(t * 700) * 0.012;
    if (t < 2 / 3) {
        const u = (t - 1 / 3) * 3;
        return (Math.sin(u * 55) * 0.45 + Math.sin(u * 131) * 0.3 + Math.sin(u * 307) * 0.25) * Math.min(1, u * 1.6) * Math.min(1, (1 - u) * 8);
    }
    const u = (t - 2 / 3) * 3;
    return Math.sin(u * Math.PI * 14) * 0.85 * Math.min(1, u * 6);
}

const POINTS = 1500;
const tracePath = Array.from({ length: POINTS + 1 }, (_, i) => {
    const t = i / POINTS;
    return `${i ? 'L' : 'M'}${(t * 3000).toFixed(1)} ${(100 - signal(t) * 90).toFixed(1)}`;
}).join('');

const lamps = ['bg-red-600', 'bg-amber-500 animate-pulse', 'bg-emerald-600'];

// How far along the paper is for scroll progress p (both 0..1): it pauses at each of the three steps so they can
// be read and slides between them, while the pen keeps drawing.
function paperAt(p: number) {
    const half = Math.min(p * 2, 1.999);
    const leg = Math.floor(half);
    const v = gsap.utils.clamp(0, 1, (half - leg - 0.25) / 0.5);
    return (leg + v * v * (3 - 2 * v)) / 2;
}

// A chart recorder: the graph paper slides left under a pen that draws the signal. Native sticky keeps the stage
// in place, so this stays smooth on phones. Everything moves with transforms only.
export function SignalSteps({ id, label, title, steps }: { id?: string; label: string; title: string; steps: SignalStep[] }) {
    const root = useRef<HTMLElement>(null);
    const track = useRef<HTMLDivElement>(null);
    const clipOuter = useRef<HTMLDivElement>(null);
    const clipInner = useRef<HTMLDivElement>(null);
    const penCarrier = useRef<HTMLDivElement>(null);
    const pen = useRef<HTMLDivElement>(null);
    const digits = useRef<(HTMLSpanElement | null)[]>([]);
    const [phase, setPhase] = useState(0);

    useEffect(() => {
        const mm = gsap.matchMedia();
        mm.add('(prefers-reduced-motion: no-preference)', () => {
            const state = { p: 0 };
            const set = (el: Element | null, property: string) => gsap.quickSetter(el, property) as (value: number) => void;
            const setTrack = set(track.current, 'xPercent');
            const setOuter = set(clipOuter.current, 'xPercent');
            const setInner = set(clipInner.current, 'xPercent');
            const setCarrier = set(penCarrier.current, 'xPercent');
            const setPen = set(pen.current, 'yPercent');
            const setDigits = digits.current.map((el) => set(el, 'x'));
            const apply = () => {
                const p = state.p;
                const paper = paperAt(p);
                setTrack((-200 / 3) * paper);
                // Two opposite slides reveal the trace up to the pen without repainting it every frame.
                setOuter(-100 * (1 - p));
                setInner(100 * (1 - p));
                setCarrier(-100 * (1 - p));
                setPen(-signal(p) * 45);
                // The big numbers lag a little behind the paper they are printed on, and line up at each pause.
                setDigits.forEach((setX, i) => setX((i / 2 - paper) * 240));
                setPhase(Math.min(steps.length - 1, Math.floor(p * steps.length)));
            };
            apply();
            gsap.to(state, {
                p: 1,
                ease: 'none',
                onUpdate: apply,
                scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom bottom', scrub: 0.35 },
            });
        });
        return () => mm.revert();
    }, [steps.length]);

    return (
        <section ref={root} id={id} className="bg-paper text-ink relative h-[360vh] motion-reduce:h-auto">
            <div className="sticky top-0 h-[100svh] overflow-hidden motion-reduce:static motion-reduce:h-auto">
                <div className="absolute inset-x-0 top-0 z-10 px-4 pt-20 sm:px-8 md:pt-24 motion-reduce:static">
                    <div className="flex items-center justify-between gap-4">
                        <Tape>{label}</Tape>
                        <p
                            aria-hidden
                            className="bg-paper border-ink/30 flex shrink-0 items-center gap-2 border px-2.5 py-1.5 font-mono text-[11px] tracking-wider whitespace-nowrap uppercase motion-reduce:hidden sm:text-xs"
                        >
                            <span className={`size-2 rounded-full ${lamps[phase]}`} />
                            {steps[phase]?.status}
                        </p>
                    </div>
                    <h2 className="poster mt-3 text-[clamp(2.5rem,6vw,6.5rem)]">
                        <Words text={title} />
                    </h2>
                </div>

                <div
                    ref={track}
                    className="relative flex h-full w-[300vw] will-change-transform motion-reduce:block motion-reduce:w-full"
                    style={graphPaper}
                >
                    {steps.map((step, i) => (
                        <article
                            key={i}
                            className="border-ink/25 relative flex h-full w-[100vw] flex-col justify-end border-l px-4 pb-24 first:border-l-0 sm:px-8 md:pb-12 motion-reduce:h-auto motion-reduce:w-full motion-reduce:border-l-0 motion-reduce:py-10"
                        >
                            <div className="grid items-end gap-x-10 gap-y-3 md:grid-cols-[auto_minmax(0,36rem)]">
                                <span
                                    ref={(el) => {
                                        digits.current[i] = el;
                                    }}
                                    aria-hidden
                                    className="poster inline-block text-[length:min(38vw,42svh)] leading-[0.76] will-change-transform"
                                >
                                    {i + 1}
                                </span>
                                <div>
                                    <h3 className="poster text-[clamp(2.1rem,4.6vw,4.5rem)]">{step.title}</h3>
                                    <p className="text-ink/75 mt-3 max-w-[44ch] text-base leading-snug md:text-lg">{step.text}</p>
                                </div>
                            </div>
                        </article>
                    ))}

                    {/* The pen line, over the paper and between the title and the step text. */}
                    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-[27svh] h-[17svh] motion-reduce:hidden md:top-[31svh] md:h-[21svh]">
                        <div ref={clipOuter} className="absolute inset-0 overflow-hidden will-change-transform">
                            <div ref={clipInner} className="absolute inset-0 will-change-transform">
                                <svg viewBox="0 0 3000 200" preserveAspectRatio="none" fill="none" className="text-brand size-full">
                                    <path d={tracePath} stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                                </svg>
                            </div>
                        </div>
                        <div ref={penCarrier} className="absolute inset-0 will-change-transform">
                            <div ref={pen} className="absolute inset-y-0 right-0 w-0">
                                <span className="bg-brand border-paper absolute top-1/2 -mt-[7px] -ml-[7px] size-3.5 rounded-full border-2" />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
