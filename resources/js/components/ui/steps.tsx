export type Step = { title: string; text: string };

// The three steps a repair goes through, numbered because they happen in this order.
// A red rule draws across the top of each as it comes into view (welcome.tsx runs the motion).
export function Steps({ id, title, steps }: { id?: string; title: string; steps: Step[] }) {
    return (
        <section id={id} className="scroll-mt-0 border-t border-white/10 px-5 pt-20 pb-16 sm:pb-20 text-white sm:px-8 md:py-32">
            <div className="mx-auto w-full max-w-[1240px]">
                <h2 className="display overflow-hidden pb-[0.05em] text-[clamp(min(9vw,2.6rem),7vw,6.5rem)]">
                    <span data-reveal className="block">
                        {title}
                    </span>
                </h2>
                <ol data-stagger className="mt-10 grid gap-9 md:mt-16 md:grid-cols-3 md:gap-8">
                    {steps.map((step, i) => (
                        <li key={i} className="relative border-t border-white/15 pt-6 max-md:grid max-md:grid-cols-[3.5rem_minmax(0,1fr)]">
                            <span data-rule aria-hidden className="bg-brand absolute -top-px left-0 h-px w-full" />
                            <span className="display block text-[clamp(3.2rem,6vw,5.5rem)] text-white/30 tabular-nums max-md:row-span-2">{i + 1}</span>
                            <h3 className="text-[1.35rem] text-balance md:mt-4 md:text-2xl leading-snug font-semibold">{step.title}</h3>
                            <p className="mt-2 md:mt-3 max-w-[38ch] text-[17px] text-pretty leading-relaxed text-white/75">{step.text}</p>
                        </li>
                    ))}
                </ol>
            </div>
        </section>
    );
}
