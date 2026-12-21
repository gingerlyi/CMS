import { field, fieldLabel, Tape, tornEdge, wipe, Wordmark } from '@/components/ui/poster-type';
import { rupiah, scrollMotion } from '@/lib/utils';
import { type OrderStatus, type SharedData, type Tracked } from '@/types';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { ArrowRight, ArrowUpRight, LoaderCircle, MessageCircle } from 'lucide-react';
import { useEffect, useRef, type FormEventHandler, type ReactNode } from 'react';

const statusWords: Record<OrderStatus, string> = { baru: 'Diterima', diproses: 'Dikerjakan', selesai: 'Selesai', batal: 'Dibatalkan' };
const stages: OrderStatus[] = ['baru', 'diproses', 'selesai'];
const date = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

function Row({ label, children }: { label: string; children: ReactNode }) {
    return (
        <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-3 py-2">
            <dt className="text-ink/60 font-mono text-[11px] tracking-[0.12em] uppercase">{label}</dt>
            <dd className="font-medium [overflow-wrap:anywhere]">{children}</dd>
        </div>
    );
}

function Result({ order, statusText, whatsapp }: { order: Tracked; statusText: string; whatsapp: string | null }) {
    const reached = stages.indexOf(order.status);
    const ask = `Halo, saya mau tanya tentang nota #${order.id}.`;

    return (
        <section
            aria-live="polite"
            className="bg-paper text-ink motion-safe:animate-in motion-safe:slide-in-from-top-6 motion-safe:fade-in mt-4 px-5 pt-6 pb-10 motion-safe:duration-500 sm:px-7"
            style={tornEdge}
        >
            <p className="text-ink/60 font-mono text-xs">Nota #{order.id}</p>
            <p className="poster mt-1 text-[clamp(3.25rem,10vw,5.5rem)]">{statusWords[order.status]}</p>
            <p className="mt-3 text-[15px] leading-snug">{statusText}</p>

            {reached >= 0 && (
                <ol className="mt-5 grid grid-cols-3 gap-px">
                    {stages.map((stage, i) => (
                        <li key={stage} aria-current={i === reached ? 'step' : undefined}>
                            <span className={`block h-2 ${i <= reached ? 'bg-brand' : 'bg-ink/15'}`} />
                            <span className={`mt-1.5 block font-mono text-[11px] tracking-wider uppercase ${i <= reached ? '' : 'text-ink/45'}`}>
                                {statusWords[stage]}
                            </span>
                        </li>
                    ))}
                </ol>
            )}

            <dl className="divide-ink/20 border-ink/40 mt-5 divide-y border-t border-dashed">
                <Row label="Alat">{order.device}</Row>
                {order.service && <Row label="Layanan">{order.service}</Row>}
                <Row label="Diterima">{date.format(new Date(order.received_at))}</Row>
                {order.status === 'selesai' && order.completed_at && <Row label="Selesai">{date.format(new Date(order.completed_at))}</Row>}
                {order.final_cost !== null && <Row label="Biaya akhir">{rupiah.format(order.final_cost)}</Row>}
            </dl>

            {whatsapp && (
                <a
                    href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(ask)}`}
                    target="_blank"
                    rel="noreferrer"
                    className={`${wipe} bg-ink before:bg-brand mt-5 flex items-center justify-between gap-2 px-5 py-4 font-semibold text-white`}
                >
                    Tanya lewat WhatsApp <MessageCircle className="size-5" />
                </a>
            )}
        </section>
    );
}

export default function Track({ nota }: { nota: number | null }) {
    const { settings, flash, errors: pageErrors } = usePage<SharedData>().props;
    const c = settings.content;
    const { data, setData, post, processing, errors } = useForm({ nota: nota ? String(nota) : '', phone: '' });
    const result = useRef<HTMLDivElement>(null);
    const tracked = flash.tracked;

    // On phones the answer lands below the fold.
    useEffect(() => {
        if (tracked) result.current?.scrollIntoView({ behavior: scrollMotion(), block: 'nearest' });
    }, [tracked]);

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('track.check'), { preserveScroll: true });
    };

    return (
        <div className="bg-brand selection:bg-ink min-h-svh font-sans text-white antialiased selection:text-white">
            <Head title={`Cek Status Nota | ${settings.site_name}`} />

            <header className="px-2 pt-2 sm:px-4 sm:pt-3">
                <nav className="border-ink bg-paper text-ink mx-auto flex max-w-[1400px] items-stretch justify-between overflow-hidden rounded-full border">
                    <Link href="/" className="min-w-0 py-1.5 pr-2 pl-2.5">
                        <Wordmark settings={settings} />
                    </Link>
                    <Link
                        href="/pesan"
                        className={`${wipe} border-ink bg-brand before:bg-ink flex shrink-0 items-center gap-2 border-l px-4 text-sm font-semibold text-white sm:px-6`}
                    >
                        Pesan <ArrowUpRight className="hidden size-4 sm:block" />
                    </Link>
                </nav>
            </header>

            <main className="mx-auto grid max-w-[1400px] gap-10 px-4 pt-10 pb-20 sm:px-8 md:pt-16 lg:grid-cols-12 lg:gap-8">
                <div className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 motion-safe:duration-500 lg:sticky lg:top-8 lg:col-span-6 lg:self-start">
                    <Tape>{c.track_label}</Tape>
                    <h1 className="poster mt-3 text-[clamp(3.25rem,8.5vw,9rem)]">{c.track_title}</h1>
                    <p className="mt-5 max-w-[40ch] text-base leading-snug sm:text-lg">{c.track_text}</p>
                </div>

                <div className="lg:col-span-6 xl:col-span-5 xl:col-start-8">
                    <div aria-hidden className="bg-ink relative z-10 h-3 shadow-[0_6px_10px_rgb(0_0_0/0.35)]" />
                    <div className="-mt-1.5 overflow-hidden px-2 sm:px-3">
                        <form
                            onSubmit={submit}
                            className="bg-paper text-ink motion-safe:animate-in motion-safe:slide-in-from-top-full px-5 pt-7 pb-10 motion-safe:duration-700 sm:px-7"
                            style={tornEdge}
                        >
                            <div className="space-y-5">
                                <label className="block">
                                    <span className={fieldLabel}>Nomor nota</span>
                                    <input
                                        className={field}
                                        inputMode="numeric"
                                        value={data.nota}
                                        onChange={(e) => setData('nota', e.target.value)}
                                        required
                                        maxLength={11}
                                        placeholder="mis. 128"
                                    />
                                    {errors.nota && (
                                        <span role="alert" className="text-brand mt-1 block text-sm font-medium">
                                            {errors.nota}
                                        </span>
                                    )}
                                </label>
                                <label className="block">
                                    <span className={fieldLabel}>No. HP saat pesan</span>
                                    <input
                                        className={field}
                                        type="tel"
                                        value={data.phone}
                                        onChange={(e) => setData('phone', e.target.value)}
                                        required
                                        maxLength={20}
                                        autoComplete="tel"
                                    />
                                    {errors.phone && <span className="text-brand mt-1 block text-xs">{errors.phone}</span>}
                                </label>
                            </div>

                            {pageErrors.form && (
                                <p role="alert" className="text-brand mt-5 text-sm font-medium">
                                    {pageErrors.form}
                                </p>
                            )}

                            <button
                                disabled={processing}
                                className={`${wipe} bg-ink before:bg-brand mt-6 flex w-full items-center justify-between gap-2 px-5 py-4 font-semibold text-white disabled:opacity-60`}
                            >
                                Cek status
                                {processing ? <LoaderCircle className="size-5 animate-spin" /> : <ArrowRight className="size-5" />}
                            </button>
                        </form>

                        <div ref={result}>
                            {tracked && (
                                <Result key={tracked.id} order={tracked} statusText={c[`track_${tracked.status}`]} whatsapp={settings.whatsapp} />
                            )}
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}
