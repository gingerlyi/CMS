import { type ReactNode } from 'react';

export default function Heading({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
    return (
        <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 border-b pb-5 md:mb-8">
            <div className="min-w-0">
                <h1 className="poster motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-3 text-[clamp(2.75rem,6vw,5.25rem)] motion-safe:duration-500">
                    {title}
                </h1>
                {description && <p className="text-muted-foreground mt-2 max-w-[62ch] text-sm leading-snug md:text-[15px]">{description}</p>}
            </div>
            {action}
        </div>
    );
}
