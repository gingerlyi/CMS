export type Step = { title: string; text: string };

// The three steps a repair goes through. Numbered because they happen in this order.
export function Steps({ id, title, steps }: { id?: string; title: string; steps: Step[] }) {
    return (
        <section id={id} className="bg-paper text-ink relative scroll-mt-0 px-4 py-20 sm:px-8 md:py-28">
            <div className="mx-auto max-w-[1400px]">
                <h2 className="poster text-[clamp(2.5rem,5.5vw,5rem)]">{title}</h2>
                <ol className="mt-10 grid gap-10 md:mt-14 md:grid-cols-3 md:gap-8">
                    {steps.map((step, i) => (
                        <li key={i} className="border-ink border-t-2 pt-5">
                            <span aria-hidden className="poster text-brand-2 block text-[3.5rem] leading-none">
                                {i + 1}
                            </span>
                            <h3 className="mt-4 text-xl leading-snug font-semibold">{step.title}</h3>
                            <p className="text-ink/75 mt-2 max-w-[44ch] text-base leading-relaxed">{step.text}</p>
                        </li>
                    ))}
                </ol>
            </div>
        </section>
    );
}
