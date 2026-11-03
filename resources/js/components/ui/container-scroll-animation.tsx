import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useEffect, useRef, type ReactNode } from 'react';

gsap.registerPlugin(ScrollTrigger);

// Adapted from Aceternity UI's ContainerScroll: same effect, driven by GSAP ScrollTrigger (already installed) instead of framer-motion.
export const ContainerScroll = ({ titleComponent, children, id }: { titleComponent: ReactNode; children: ReactNode; id?: string }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const headerRef = useRef<HTMLDivElement>(null);
    const cardRef = useRef<HTMLDivElement>(null);
    const mediaRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const mm = gsap.matchMedia();
        // matchMedia only runs the callback when at least one condition matches, so desktop needs its own query.
        mm.add({ isMobile: '(max-width: 768px)', isDesktop: '(min-width: 769px)', reduceMotion: '(prefers-reduced-motion: reduce)' }, (context) => {
            const { isMobile, reduceMotion } = context.conditions as { isMobile: boolean; reduceMotion: boolean };
            if (reduceMotion) return;

            // Starts as the section enters the viewport, finishes when it is centred, so the motion stays in view.
            // scrub: 1 adds a short catch-up so the frame glides instead of following the wheel step by step.
            const tl = gsap.timeline({ scrollTrigger: { trigger: containerRef.current, start: 'top bottom', end: 'center center', scrub: 1 } });
            tl.fromTo(cardRef.current, { rotateX: 42, scale: isMobile ? 0.72 : 0.8, y: 110 }, { rotateX: 0, scale: 1, y: 0, ease: 'power1.out' }, 0);
            // The photo starts out black and white and comes on, in colour, as the frame stands up.
            tl.fromTo(
                mediaRef.current,
                { scale: 1.35, filter: 'grayscale(1) contrast(1.15)' },
                { scale: 1, filter: 'grayscale(0) contrast(1)', ease: 'power1.out' },
                0,
            );
            tl.fromTo(headerRef.current, { y: 70 }, { y: -20, ease: 'power1.out' }, 0);
        });
        return () => mm.revert();
    }, []);

    return (
        <div id={id} ref={containerRef} className="bg-paper relative flex items-center justify-center px-4 pt-6 pb-20 sm:px-8 md:pb-32">
            <div className="relative mx-auto w-full max-w-[1400px] [perspective:1000px]">
                <div ref={headerRef} className="mb-6 md:mb-10">
                    {titleComponent}
                </div>
                <div
                    ref={cardRef}
                    className="bg-ink h-[26rem] w-full origin-bottom p-1.5 shadow-[0_50px_80px_-40px_rgb(0_0_0/0.55)] sm:h-[32rem] md:h-[44rem] md:p-2.5"
                >
                    <div className="h-full w-full overflow-hidden">
                        <div ref={mediaRef} className="h-full w-full">
                            {children}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ContainerScroll;
