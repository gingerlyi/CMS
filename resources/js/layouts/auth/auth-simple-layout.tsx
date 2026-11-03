import InputError from '@/components/input-error';
import { CrowdCanvas, type CrowdHandle } from '@/components/ui/skiper39';
import { type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { ArrowLeft, Wrench } from 'lucide-react';
import { useRef, type FocusEvent, type SyntheticEvent } from 'react';

interface AuthLayoutProps {
    children: React.ReactNode;
    name?: string;
    title?: string;
    description?: string;
}

// The landing page's red poster, with the same crowd: it turns to watch while the form is being filled in, and jumps when it's sent.
export default function AuthSimpleLayout({ children, title, description }: AuthLayoutProps) {
    const { settings, errors } = usePage<SharedData>().props;
    const crowd = useRef<CrowdHandle>(null);

    const watch = (e: SyntheticEvent<HTMLElement>) => {
        const r = e.currentTarget.getBoundingClientRect();
        crowd.current?.face(r.left + r.width / 2);
    };
    const release = (e: FocusEvent<HTMLElement>) => {
        // Moving between fields stays inside the form: only let go when focus leaves it altogether.
        if (!e.currentTarget.contains(e.relatedTarget)) crowd.current?.face(null);
    };

    return (
        <div className="bg-background text-foreground grid min-h-svh md:grid-cols-[minmax(0,1.2fr)_minmax(24rem,1fr)]">
            <div className="bg-brand relative isolate flex flex-col overflow-hidden text-white">
                <Link
                    href={route('home')}
                    className="border-ink bg-paper text-ink relative z-10 m-2 flex w-fit items-center gap-2 border py-1.5 pr-3 pl-2 sm:m-4"
                >
                    <span className="size-8 shrink-0">
                        {settings.logo_url ? (
                            <img src={settings.logo_url} alt="" className="size-full object-contain" />
                        ) : (
                            <Wrench className="text-brand size-full p-1" />
                        )}
                    </span>
                    <span className="poster text-[1.3rem] leading-none">
                        <span className="text-brand-2">{settings.site_name.split(' ')[0]}</span>{' '}
                        <span className="text-brand">{settings.site_name.split(' ').slice(1).join(' ')}</span>
                    </span>
                </Link>

                <div className="relative z-10 px-4 pt-3 sm:px-8 sm:pt-6">
                    <h1 className="poster motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-6 text-[length:min(19vw,17svh)] motion-safe:duration-700 md:text-[length:min(10.5vw,23svh)]">
                        Buka bengkel.
                    </h1>
                    <p className="mt-3 max-w-[34ch] text-[15px] leading-snug text-balance sm:mt-4 sm:text-lg">
                        Pesanan, harga, dan isi website diurus dari sini.
                    </p>
                </div>

                <div className="motion-safe:animate-in motion-safe:slide-in-from-bottom-16 relative mt-auto h-[20svh] min-h-[130px] motion-safe:duration-1000 md:h-[46svh]">
                    <CrowdCanvas ref={crowd} src="/images/peeps.png" className="pointer-events-none absolute inset-0 size-full" />
                </div>
            </div>

            <div
                className="flex flex-col justify-center px-5 py-8 sm:px-12 lg:px-20"
                onFocusCapture={watch}
                onInputCapture={watch}
                onBlurCapture={release}
                onSubmitCapture={(e) => {
                    watch(e);
                    crowd.current?.jump();
                }}
            >
                <div className="mx-auto w-full max-w-sm">
                    <h2 className="poster text-[3.25rem]">{title}</h2>
                    {description && <p className="text-muted-foreground mt-2 text-sm leading-snug">{description}</p>}

                    {/* Login page left open too long: see bootstrap/app.php. */}
                    <InputError message={errors.form} className="mt-4" />

                    <div className="mt-7">{children}</div>

                    <Link
                        href={route('home')}
                        className="text-muted-foreground hover:text-foreground mt-8 inline-flex items-center gap-2 border-t pt-4 text-sm transition-colors"
                    >
                        <ArrowLeft className="size-4" /> Kembali ke website
                    </Link>
                </div>
            </div>
        </div>
    );
}
