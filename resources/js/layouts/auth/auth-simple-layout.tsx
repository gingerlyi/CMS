import InputError from '@/components/input-error';
import { Wordmark } from '@/components/ui/poster-type';
import { type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';

interface AuthLayoutProps {
    children: React.ReactNode;
    name?: string;
    title?: string;
    description?: string;
}

// The landing page's navy, with the photo of the bench fading in underneath.
export default function AuthSimpleLayout({ children, title, description }: AuthLayoutProps) {
    const { settings, errors } = usePage<SharedData>().props;

    return (
        <div className="bg-background text-foreground grid min-h-svh md:grid-cols-[minmax(0,1.2fr)_minmax(24rem,1fr)]">
            <div className="bg-brand-2 relative isolate flex min-h-[44svh] flex-col overflow-hidden text-white">
                <img src={settings.scroll_image_url} alt="" className="absolute inset-0 -z-10 size-full object-cover opacity-35" />
                <div className="from-brand-2 via-brand-2/80 absolute inset-0 -z-10 bg-gradient-to-b to-transparent" />

                <Link href={route('home')} className="m-2 w-fit rounded-sm bg-white py-1.5 pr-2 pl-2.5 sm:m-4">
                    <Wordmark settings={settings} />
                </Link>

                <div className="px-4 pt-6 pb-10 sm:px-8 sm:pt-10">
                    <h1 className="poster text-[clamp(2.75rem,6vw,5.5rem)]">Buka bengkel.</h1>
                    <p className="mt-3 max-w-[34ch] text-[15px] leading-snug text-balance text-white/75 sm:mt-4 sm:text-lg">
                        Pesanan, harga, dan isi website diurus dari sini.
                    </p>
                </div>
            </div>

            <div className="flex flex-col justify-center px-5 py-8 sm:px-12 lg:px-20">
                <div className="mx-auto w-full max-w-sm">
                    <h2 className="poster text-[2.75rem]">{title}</h2>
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
