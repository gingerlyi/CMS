import { field, fieldLabel, Printer, tornEdge, wipe, Wordmark } from '@/components/ui/poster-type';
import { RepairScene } from '@/components/ui/repair-scene';
import { rupiah, scrollMotion } from '@/lib/utils';
import { type OrderStatus, type SharedData, type Tracked } from '@/types';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { useEffect, useRef, type FormEventHandler, type ReactNode } from 'react';

const statusWords: Record<OrderStatus, string> = { baru: 'Diterima', diproses: 'Dikerjakan', selesai: 'Selesai', batal: 'Dibatalkan' };
const stages: OrderStatus[] = ['baru', 'diproses', 'selesai'];
// Where the phone beside the form is in its repair: whole until a nota is found, taken apart once received,
// a close look at the faulty chip while being worked on, and back together with the screen on once done.
const repaired: Record<OrderStatus, number> = { baru: 0.3, diproses: 0.5, selesai: 1, batal: 0 };
const date = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

function Row({ label, children }: { label: string; children: ReactNode }) {
    return (
        <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-3 py-2">
            <dt className="text-ink/55 text-sm">{label}</dt>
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
            <p className="text-ink/60 text-sm">Nota #{order.id}</p>
            <p className="poster mt-1 text-[clamp(3.25rem,10vw,5.5rem)]">{statusWords[order.status]}</p>
            <p className="mt-3 text-[15px] leading-snug">{statusText}</p>

            {reached >= 0 && (
                <ol className="mt-5 grid grid-cols-3 gap-1.5">
                    {stages.map((stage, i) => (
                        <li key={stage} aria-current={i === reached ? 'step' : undefined}>
                            <span className={`block h-2 rounded-full ${i <= reached ? 'bg-brand' : 'bg-ink/15'}`} />
                            <span className={`mt-1.5 block text-sm ${i <= reached ? 'font-medium' : 'text-ink/45'}`}>{statusWords[stage]}</span>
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
                    className={`${wipe} bg-brand before:bg-ink mt-5 flex items-center justify-center gap-2 rounded-full px-5 py-4 font-semibold text-white`}
                >
                    Tanya lewat WhatsApp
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
        <div className="text-ink selection:bg-brand min-h-svh bg-white font-sans antialiased selection:text-white">
            <Head title={`Cek Status Nota | ${settings.site_name}`} />

            <header className="px-2 pt-2 sm:px-4 sm:pt-3">
                <nav className="border-ink/10 mx-auto flex max-w-[1240px] items-center justify-between gap-4 rounded-2xl border bg-white py-2 pr-2 pl-3 shadow-[0_1px_2px_rgb(14_16_19/0.06)]">
                    <Link href="/" className="min-w-0">
                        <Wordmark settings={settings} />
                    </Link>
                    <Link
                        href="/pesan"
                        className={`${wipe} bg-brand before:bg-ink flex shrink-0 items-center rounded-full px-5 py-2.5 text-sm font-semibold text-white`}
                    >
                        Pesan
                    </Link>
                </nav>
            </header>

            <main className="mx-auto grid w-full max-w-[1240px] gap-10 px-5 pt-12 pb-20 sm:px-8 md:pt-20 lg:grid-cols-12 lg:gap-8">
                <div className="lg:col-span-5 lg:row-start-1">
                    <h1 className="poster text-[clamp(2.4rem,5vw,4.5rem)]">{c.track_title}</h1>
                    <p className="text-ink/70 mt-5 max-w-[40ch] text-base leading-relaxed sm:text-lg">{c.track_text}</p>
                    {settings.whatsapp && (
                        <p className="text-ink/70 border-ink/15 mt-8 border-t pt-5 text-[15px]">
                            Lupa nomor notanya?{' '}
                            <a
                                href={`https://wa.me/${settings.whatsapp}`}
                                target="_blank"
                                rel="noreferrer"
                                className="text-ink decoration-brand font-semibold underline underline-offset-4"
                            >
                                Tanya lewat WhatsApp
                            </a>
                        </p>
                    )}
                </div>

                <div className="lg:col-span-6 lg:col-start-7 lg:row-span-2 lg:row-start-1 xl:col-span-5 xl:col-start-8">
                    <Printer />
                    <div className="-mt-3 overflow-hidden px-4 sm:px-5">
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
                                className={`${wipe} bg-brand before:bg-ink mt-6 flex w-full items-center justify-center gap-2 rounded-full px-5 py-4 font-semibold text-white disabled:opacity-60`}
                            >
                                {processing ? 'Mengecek…' : 'Cek status'}
                            </button>
                        </form>

                        <div ref={result}>
                            {tracked && (
                                <Result key={tracked.id} order={tracked} statusText={c[`track_${tracked.status}`]} whatsapp={settings.whatsapp} />
                            )}
                        </div>
                    </div>
                </div>
                {/* After the form on phones, where it would push the form down; beside it on wide screens. */}
                <div className="relative isolate h-[300px] overflow-hidden rounded-[20px] bg-[#141414] sm:h-[380px] lg:col-span-5 lg:row-start-2 lg:-mt-2">
                    <RepairScene
                        progress={tracked ? repaired[tracked.status] : 0}
                        logoUrl={settings.logo_url}
                        brand={settings.primary_color}
                        navy={settings.secondary_color}
                        className="absolute inset-0"
                    />
                </div>
            </main>
        </div>
    );
}
