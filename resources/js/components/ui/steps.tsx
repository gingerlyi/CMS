export type Step = { title: string; text: string };

// The three steps a repair goes through, numbered because they happen in this order.
export function Steps({ id, title, steps }: { id?: string; title: string; steps: Step[] }) {
    return (
        <section id={id} className="bg-brand-2 scroll-mt-0 px-5 py-20 text-white sm:px-8 md:py-28">
            <div className="mx-auto w-full max-w-[1240px]">
                <h2 className="poster text-[clamp(2rem,4vw,3.5rem)]">{title}</h2>
                <ol className="mt-10 grid gap-4 md:mt-14 md:grid-cols-3 md:gap-5">
                    {steps.map((step, i) => (
                        <li key={i} className="rounded-[18px] border border-white/12 bg-white/[0.04] p-6 sm:p-7">
                            <span className="bg-brand poster flex size-11 items-center justify-center rounded-full text-xl leading-none">{i + 1}</span>
                            <h3 className="mt-6 text-xl leading-snug font-semibold">{step.title}</h3>
                            <p className="mt-2 max-w-[38ch] text-base leading-relaxed text-white/70">{step.text}</p>
                        </li>
                    ))}
                </ol>
            </div>
        </section>
    );
}
