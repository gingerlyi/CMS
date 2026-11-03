// Adapted from the 21st.dev "perspective tunnel hero": driven by page scroll (a sticky stage inside a tall section)
// instead of hijacking the mouse wheel, so the page can still be scrolled past it. Brand colours, photos from props.
import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Tape } from './poster-type';

export type TunnelImage = { src: string; title: string };

type Card = { item: TunnelImage; cos: number; sin: number; rx: number; ry: number; rotate: number; index: number };
type Stage = { width: number; height: number; isMobile: boolean };

// Fewer photos than this are repeated, otherwise the tunnel looks empty.
const MIN_CARDS = 9;
const SPRING = { stiffness: 60, damping: 25, mass: 0.5 };

function buildCards(images: TunnelImage[]): Card[] {
    const items = Array.from({ length: Math.max(MIN_CARDS, images.length) }, (_, i) => images[i % images.length]);
    return items.map((item, i) => {
        const angle = i * 137.5 * (Math.PI / 180); // golden angle spreads the cards around the centre
        return {
            item,
            cos: Math.cos(angle),
            sin: Math.sin(angle),
            rx: 0.28 + (i % 3) * 0.08,
            ry: 0.26 + (i % 2) * 0.09,
            rotate: (i % 2 === 0 ? 1 : -1) * (3 + (i % 5) * 2),
            index: i,
        };
    });
}

const readStage = (): Stage => ({ width: window.innerWidth, height: window.innerHeight, isMobile: window.innerWidth < 768 });

function useStage() {
    const [stage, setStage] = useState(readStage);
    useEffect(() => {
        // Phones fire resize when the address bar slides away; following that would make the cards jump mid-scroll.
        const onResize = () => setStage((s) => (s.isMobile && s.width === window.innerWidth ? s : readStage()));
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);
    return stage;
}

function useCameraParallax(enabled: boolean) {
    const rawX = useMotionValue(0);
    const rawY = useMotionValue(0);
    const x = useSpring(rawX, SPRING);
    const y = useSpring(rawY, SPRING);

    useEffect(() => {
        if (!enabled) return;
        const onMove = (e: PointerEvent) => {
            rawX.set((e.clientX / window.innerWidth - 0.5) * 2);
            rawY.set((e.clientY / window.innerHeight - 0.5) * 2);
        };
        window.addEventListener('pointermove', onMove, { passive: true });
        return () => window.removeEventListener('pointermove', onMove);
    }, [enabled, rawX, rawY]);

    return { x, y };
}

function TunnelCard({
    card,
    progress,
    pointer,
    total,
    stage,
}: {
    card: Card;
    progress: MotionValue<number>;
    pointer: { x: MotionValue<number>; y: MotionValue<number> };
    total: number;
    stage: Stage;
}) {
    const span = 0.55;
    const start = (card.index / total) * (1 - span);
    const local = useTransform(progress, [start, start + span], [0, 1]);
    const z = useTransform(local, [0, 1], stage.isMobile ? [-1200, 350] : [-1700, 500]);
    const opacity = useTransform(local, [0, 0.18, 0.82, 0.98], [0, 1, 1, 0]);

    const width = stage.isMobile ? Math.max(130, Math.min(180, stage.width * 0.38)) : Math.max(180, Math.min(270, stage.width * 0.18));
    const baseX = card.cos * stage.width * card.rx;
    const baseY = card.sin * stage.height * card.ry;
    const pan = stage.isMobile ? 20 : 45;

    const transform = useTransform(
        [z, pointer.x, pointer.y],
        ([zz, px, py]: number[]) =>
            `translate3d(calc(-50% + ${baseX - px * pan}px), calc(-50% + ${baseY - py * pan}px), ${zz}px) rotateZ(${card.rotate}deg)`,
    );

    return (
        <motion.div
            style={{ width, transform, opacity, zIndex: card.index + 1 }}
            className="absolute top-1/2 left-1/2 flex aspect-[4/5] flex-col bg-white p-1.5 select-none will-change-transform sm:p-2"
        >
            {/* A printed photo: black and white, with the job written along the bottom edge. */}
            <img
                src={card.item.src}
                alt={card.item.title}
                draggable={false}
                loading="lazy"
                decoding="async"
                className="min-h-0 w-full flex-1 bg-neutral-400 object-cover grayscale"
            />
            <span className="text-ink truncate pt-1.5 font-mono text-[10px] tracking-wider uppercase sm:text-xs">{card.item.title}</span>
        </motion.div>
    );
}

export function PerspectiveTunnel({ images, label, title, text, id }: { images: TunnelImage[]; label?: string; title: string; text?: string; id?: string }) {
    const ref = useRef<HTMLElement>(null);
    const reduce = useReducedMotion();
    const stage = useStage();
    const cards = useMemo(() => buildCards(images), [images]);

    // 0 when the section's top hits the top of the screen, 1 when its bottom reaches the bottom.
    const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
    const progress = useSpring(scrollYProgress, { stiffness: 80, damping: 30, restDelta: 0.0001 });
    const pointer = useCameraParallax(!reduce);

    const titleScale = useTransform(progress, [0, 0.5, 1], stage.isMobile ? [0.92, 1, 1.08] : [0.7, 1, 1.3]);
    const titleOpacity = useTransform(progress, [0, 0.1, 0.86, 1], [0.15, 1, 1, 0]);
    const promptOpacity = useTransform(progress, [0, 0.1], [1, 0]);

    return (
        <section ref={ref} id={id} className="bg-ink relative h-[300vh] text-white">
            <div className="sticky top-0 h-[100svh] overflow-hidden select-none" style={{ perspective: stage.isMobile ? '900px' : '1200px' }}>
                {/* One 3D scene, so the title sits at depth 0: photos start out behind it and fly through to the front.
                    (This needs its own layer: overflow-hidden on the stage above would flatten the scene.) */}
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center" style={{ transformStyle: 'preserve-3d' }}>
                    {/* A dark veil just behind the title: photos emerge from it, and the text stays readable. */}
                    <div
                        className="absolute inset-0 bg-[radial-gradient(closest-side,rgb(14_16_19/0.88)_45%,transparent)]"
                        style={{ transform: 'translateZ(-1px)' }}
                    />
                    <motion.div style={{ scale: titleScale, opacity: titleOpacity }} className="flex flex-col items-center px-4 text-center">
                        {label && <Tape tone="brand">{label}</Tape>}
                        <h2 className="poster mt-4 max-w-[9ch] text-[length:min(19vw,26svh)] leading-[0.84] md:max-w-none md:text-[length:min(15vw,30svh)]">
                            {title}
                        </h2>
                        {text && <p className="mt-4 max-w-[34ch] text-sm leading-snug text-white/80 sm:text-base">{text}</p>}
                    </motion.div>
                    {cards.map((card) => (
                        <TunnelCard key={card.index} card={card} progress={progress} pointer={pointer} total={cards.length} stage={stage} />
                    ))}
                </div>

                <motion.span
                    style={{ opacity: promptOpacity }}
                    className="pointer-events-none absolute inset-x-0 bottom-24 text-center font-mono text-xs tracking-[0.2em] text-white/60 uppercase md:bottom-8"
                    aria-hidden
                >
                    Gulir terus
                </motion.span>
            </div>
        </section>
    );
}
