import { graphPaper } from '@/components/ui/poster-type';
import AppLayout from '@/layouts/app-layout';
import { statusColors, statusLabels } from '@/lib/order-status';
import { rupiah } from '@/lib/utils';
import { type BreadcrumbItem, type Order, type OrderStatus, type SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowRight, ArrowUpRight, ExternalLink, Images, Palette, Quote, Wrench } from 'lucide-react';
import { useEffect, useState, type PointerEvent, type ReactNode } from 'react';

// Laid out like the instrument panel on a workbench: tiles share their edges, every number is the shop's own data.

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Dashboard', href: '/dashboard' }];

type Day = { date: string; masuk: number; selesai: number; pendapatan: number };
type Props = {
    daily: Day[];
    counts: Partial<Record<OrderStatus, number>>;
    topServices: { label: string; value: number }[];
    weekdays: number[];
    newOrders: Order[];
    latest: Order[];
    content: { services: number; showcases: number; testimonials: number };
};

const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';
const STATUSES = Object.keys(statusLabels) as OrderStatus[];
const statusFill: Record<OrderStatus, string> = {
    baru: 'var(--signal)',
    diproses: '#e0a01a',
    selesai: '#16a06e',
    batal: 'var(--muted-foreground)',
};
const serviceFill = [
    'var(--signal)',
    'var(--foreground)',
    'color-mix(in srgb, var(--signal) 50%, var(--card))',
    'color-mix(in srgb, var(--foreground) 45%, var(--card))',
    'var(--muted-foreground)',
];
const weekdayNames = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

const num = new Intl.NumberFormat('id-ID');
const dayLabel = (date: string) => new Date(date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
const rtf = new Intl.RelativeTimeFormat('id', { numeric: 'auto' });
const timeAgo = (iso: string) => {
    const s = (Date.parse(iso) - Date.now()) / 1000;
    for (const [unit, sec] of [
        ['day', 86400],
        ['hour', 3600],
        ['minute', 60],
    ] as const) {
        if (Math.abs(s) >= sec) return rtf.format(Math.round(s / sec), unit);
    }
    return 'baru saja';
};

function useMounted() {
    const [on, setOn] = useState(false);
    useEffect(() => {
        const id = requestAnimationFrame(() => setOn(true));
        return () => cancelAnimationFrame(id);
    }, []);
    return on;
}

function useCountUp(target: number, duration = 1300) {
    const [v, setV] = useState(0);
    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return setV(target);
        let raf = 0;
        const t0 = performance.now();
        const tick = (now: number) => {
            const p = Math.min(1, (now - t0) / duration);
            setV(target * (1 - Math.pow(1 - p, 4)));
            if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [target, duration]);
    return Math.round(v);
}

function Tile({ title, action, className = '', children }: { title?: ReactNode; action?: ReactNode; className?: string; children: ReactNode }) {
    return (
        <section className={`bg-card text-card-foreground relative flex min-w-0 flex-col p-4 sm:p-5 ${className}`}>
            {(title || action) && (
                <header className="mb-4 flex items-center justify-between gap-3">
                    {title && <h3 className="text-muted-foreground font-mono text-[11px] font-medium tracking-[0.12em] uppercase">{title}</h3>}
                    {action}
                </header>
            )}
            {children}
        </section>
    );
}

function Segments<T extends string>({ value, options, onChange, label }: { value: T; options: T[]; onChange: (v: T) => void; label: string }) {
    return (
        <div role="radiogroup" aria-label={label} className="inline-flex divide-x border">
            {options.map((o) => (
                <button
                    key={o}
                    type="button"
                    role="radio"
                    aria-checked={o === value}
                    onClick={() => onChange(o)}
                    className={`focus-visible:ring-ring px-2.5 py-1 font-mono text-[11px] font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none ${o === value ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground'}`}
                >
                    {o}
                </button>
            ))}
        </div>
    );
}

/* Greeting, 30-day total and daily bars */
function HeroTile({ name, daily }: { name: string; daily: Day[] }) {
    const mounted = useMounted();
    const month = daily.slice(-30);
    const total = month.reduce((s, d) => s + d.masuk, 0);
    const prev = daily.slice(-60, -30).reduce((s, d) => s + d.masuk, 0);
    const shown = useCountUp(total);
    const change = total - prev;
    const pct = prev ? (change / prev) * 100 : 0;
    const max = Math.max(...month.map((d) => d.masuk), 1);
    const [hover, setHover] = useState<number | null>(null);

    return (
        <Tile className="sm:col-span-2">
            <h1 className="poster motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-3 text-[clamp(2.75rem,5vw,4.5rem)] motion-safe:duration-500">
                Halo, <span className="text-signal">{name}.</span>
            </h1>
            <p className="text-muted-foreground mt-2 text-sm">Ringkasan bengkel 30 hari terakhir.</p>
            <div className="mt-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
                <div>
                    <p className="text-muted-foreground font-mono text-[11px] tracking-[0.12em] uppercase">Pesanan masuk</p>
                    <p className="poster mt-1 text-[3.5rem] tabular-nums">{num.format(shown)}</p>
                </div>
                <p className="pb-1 font-mono text-xs tabular-nums">
                    <span className={change >= 0 ? 'text-signal' : 'text-muted-foreground'}>
                        {change >= 0 ? '+' : '−'}
                        {Math.abs(change)}
                        {/* No percentage without a previous period to compare against. */}
                        {prev > 0 && ` (${pct.toFixed(0)}%)`}
                    </span>
                    <span className="text-muted-foreground"> vs 30 hari lalu</span>
                </p>
            </div>
            <div className="mt-4 flex flex-1 flex-col">
                <div className="flex flex-1 items-end gap-[2px]" style={{ minHeight: 76 }} onPointerLeave={() => setHover(null)}>
                    {month.map((d, i) => (
                        <button
                            key={d.date}
                            type="button"
                            onPointerEnter={() => setHover(i)}
                            onFocus={() => setHover(i)}
                            onBlur={() => setHover(null)}
                            aria-label={`${dayLabel(d.date)}: ${d.masuk} pesanan`}
                            className="bg-signal focus-visible:ring-ring relative flex-1 focus-visible:ring-2 focus-visible:outline-none"
                            style={{
                                height: mounted ? `${6 + (d.masuk / max) * 94}%` : '3%',
                                opacity: hover === null ? 0.3 + (d.masuk / max) * 0.7 : hover === i ? 1 : 0.2,
                                transition: `height 900ms ${EASE} ${i * 16}ms, opacity 150ms ease`,
                            }}
                        />
                    ))}
                </div>
                <div className="text-muted-foreground mt-2 flex items-center justify-between font-mono text-[11px]">
                    <span>{dayLabel(month[0].date)}</span>
                    <span className="text-foreground" aria-live="polite">
                        {hover !== null ? `${dayLabel(month[hover].date)}: ${month[hover].masuk} pesanan` : 'Pesanan per hari'}
                    </span>
                    <span>Hari ini</span>
                </div>
            </div>
        </Tile>
    );
}

/* Orders by status: segmented bar */
function StatusTile({ counts }: { counts: Props['counts'] }) {
    const mounted = useMounted();
    const total = STATUSES.reduce((s, k) => s + (counts[k] ?? 0), 0);
    const [hover, setHover] = useState<OrderStatus | null>(null);

    return (
        <Tile title="Status pesanan">
            <p className="poster text-[2.75rem] tabular-nums">
                {num.format(total)} <span className="text-muted-foreground font-mono text-xs font-medium tracking-normal normal-case">total</span>
            </p>
            <div className="mt-4 flex h-8 gap-px" onPointerLeave={() => setHover(null)}>
                {total === 0 && <span className="bg-muted flex-1" aria-hidden />}
                {total > 0 &&
                    STATUSES.map((k, i) => (
                        <span
                            key={k}
                            onPointerEnter={() => setHover(k)}
                            className="min-w-1"
                            style={{
                                flexBasis: mounted ? `${((counts[k] ?? 0) / total) * 100}%` : '25%',
                                background: statusFill[k],
                                opacity: hover === null || hover === k ? 1 : 0.3,
                                transition: `flex-basis 1000ms ${EASE} ${200 + i * 60}ms, opacity 150ms ease`,
                            }}
                            aria-hidden
                        />
                    ))}
            </div>
            <ul className="mt-4 divide-y border-y">
                {STATUSES.map((k) => (
                    <li key={k} onPointerEnter={() => setHover(k)} onPointerLeave={() => setHover(null)}>
                        <Link
                            href={`/admin/orders?status=${k}`}
                            className="hover:bg-accent flex items-center justify-between gap-2 px-1 py-1.5 text-[13px] transition-colors"
                        >
                            <span className="flex items-center gap-2">
                                <span className="size-2" style={{ background: statusFill[k] }} aria-hidden />
                                {statusLabels[k]}
                            </span>
                            <span className="font-mono tabular-nums">{counts[k] ?? 0}</span>
                        </Link>
                    </li>
                ))}
            </ul>
        </Tile>
    );
}

/* Completion rate: an analog panel meter */
function CompletionTile({ counts }: { counts: Props['counts'] }) {
    const mounted = useMounted();
    const done = counts.selesai ?? 0;
    const relevant = STATUSES.reduce((s, k) => s + (counts[k] ?? 0), 0) - (counts.batal ?? 0);
    const t = relevant ? done / relevant : 0;
    const len = Math.PI * 62;
    const ticks = Array.from({ length: 11 }, (_, i) => {
        const a = Math.PI * (1 - i / 10);
        const inner = i % 5 === 0 ? 44 : 49;
        return [75 + Math.cos(a) * 54, 78 - Math.sin(a) * 54, 75 + Math.cos(a) * inner, 78 - Math.sin(a) * inner];
    });

    return (
        <Tile title="Tingkat selesai" action={<span className="text-muted-foreground font-mono text-[11px]">tanpa batal</span>}>
            <div className="flex flex-1 flex-col items-center justify-center">
                <svg width="170" height="94" viewBox="0 0 150 86" aria-hidden>
                    <path d="M 13 78 A 62 62 0 0 1 137 78" fill="none" strokeWidth="7" style={{ stroke: 'var(--muted)' }} />
                    <path
                        d="M 13 78 A 62 62 0 0 1 137 78"
                        fill="none"
                        strokeWidth="7"
                        strokeDasharray={len}
                        style={{
                            stroke: 'var(--signal)',
                            strokeDashoffset: len * (1 - (mounted ? t : 0)),
                            transition: `stroke-dashoffset 1200ms ${EASE}`,
                        }}
                    />
                    {ticks.map(([x1, y1, x2, y2], i) => (
                        <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth="1.5" style={{ stroke: 'var(--muted-foreground)' }} />
                    ))}
                    <g
                        style={{
                            transform: `rotate(${-90 + (mounted ? t : 0) * 180}deg)`,
                            transformOrigin: '75px 78px',
                            transition: `transform 1200ms ${EASE}`,
                        }}
                    >
                        <line x1="75" y1="78" x2="75" y2="26" strokeWidth="2" style={{ stroke: 'var(--foreground)' }} />
                    </g>
                    <rect x="71" y="74" width="8" height="8" style={{ fill: 'var(--foreground)' }} />
                </svg>
                <p className="poster mt-2 text-[2.75rem] tabular-nums">{(t * 100).toFixed(0)}%</p>
                <p className="text-muted-foreground mt-1 font-mono text-[11px] tabular-nums">
                    {done} dari {relevant} pesanan selesai
                </p>
            </div>
        </Tile>
    );
}

/* Orders in vs completed, on graph paper */
type Range = '7H' | '30H' | '90H';

function TrendTile({ daily }: { daily: Day[] }) {
    const mounted = useMounted();
    const [range, setRange] = useState<Range>('30H');
    const [hover, setHover] = useState<number | null>(null);
    const days = daily.slice(-{ '7H': 7, '30H': 30, '90H': 90 }[range]);
    const a = days.map((d) => d.masuk);
    const b = days.map((d) => d.selesai);
    const W = 640;
    const H = 220;
    const hi = Math.max(...a, ...b, 1);
    const y = (v: number) => H - 16 - (v / hi) * (H - 40);
    const pa = a.map((v, i) => [(i / (a.length - 1)) * W, y(v)] as const);
    const pb = b.map((v, i) => [(i / (b.length - 1)) * W, y(v)] as const);
    const line = (pts: typeof pa) => pts.map(([x, py], i) => `${i ? 'L' : 'M'} ${x.toFixed(1)} ${py.toFixed(1)}`).join(' ');
    const idx = hover ?? a.length - 1;
    const left = `${(pa[idx][0] / W) * 100}%`;
    const sum = (arr: number[]) => arr.reduce((s, v) => s + v, 0);

    const onMove = (e: PointerEvent<HTMLDivElement>) => {
        const r = e.currentTarget.getBoundingClientRect();
        setHover(Math.max(0, Math.min(a.length - 1, Math.round(((e.clientX - r.left) / r.width) * (a.length - 1)))));
    };

    return (
        <Tile
            title="Pesanan masuk vs selesai"
            className="sm:col-span-2 lg:row-span-2"
            action={<Segments label="Rentang" value={range} options={['7H', '30H', '90H']} onChange={setRange} />}
        >
            <div className="flex flex-wrap items-end gap-x-8 gap-y-2">
                <div>
                    <p className="text-muted-foreground flex items-center gap-2 text-xs">
                        <span className="bg-signal h-[3px] w-4" aria-hidden />
                        Masuk
                    </p>
                    <p className="poster mt-1 text-[2.75rem] tabular-nums">{hover === null ? sum(a) : a[idx]}</p>
                </div>
                <div>
                    <p className="text-muted-foreground flex items-center gap-2 text-xs">
                        <span className="border-foreground h-0 w-4 border-t-2 border-dashed" aria-hidden />
                        Selesai
                    </p>
                    <p className="poster mt-1 text-[2.75rem] tabular-nums">{hover === null ? sum(b) : b[idx]}</p>
                </div>
                <span className="bg-foreground text-background ml-auto px-2 py-1 font-mono text-[11px] font-medium tabular-nums">
                    {hover === null ? range.replace('H', ' hari') : dayLabel(days[idx].date)}
                </span>
            </div>

            <div
                className="relative mt-4 flex-1 touch-pan-y border"
                style={{ minHeight: 230, ...graphPaper }}
                onPointerMove={onMove}
                onPointerLeave={() => setHover(null)}
                role="img"
                aria-label={`${sum(a)} pesanan masuk dan ${sum(b)} selesai dalam ${range}`}
            >
                {/* Inked left to right when the page opens, like a chart recorder. */}
                <svg
                    viewBox={`0 0 ${W} ${H}`}
                    preserveAspectRatio="none"
                    className="absolute inset-0 h-full w-full"
                    style={{ clipPath: mounted ? 'inset(-10% -1% -10% -1%)' : 'inset(-10% 100% -10% -1%)', transition: `clip-path 1400ms ${EASE}` }}
                    aria-hidden
                >
                    <path
                        d={line(pb)}
                        fill="none"
                        strokeWidth={1.5}
                        strokeDasharray="5 5"
                        vectorEffect="non-scaling-stroke"
                        style={{ stroke: 'var(--foreground)' }}
                    />
                    <path
                        d={line(pa)}
                        fill="none"
                        strokeWidth={2.5}
                        strokeLinejoin="round"
                        vectorEffect="non-scaling-stroke"
                        style={{ stroke: 'var(--signal)' }}
                    />
                </svg>
                <span
                    aria-hidden
                    className="bg-foreground/40 pointer-events-none absolute inset-y-0 w-px -translate-x-1/2"
                    style={{ left, opacity: hover !== null ? 1 : 0 }}
                />
                <span
                    aria-hidden
                    className="border-card bg-signal pointer-events-none absolute size-3.5 -translate-1/2 border-2"
                    style={{ left, top: `${(pa[idx][1] / H) * 100}%`, opacity: mounted ? 1 : 0 }}
                />
                <span
                    aria-hidden
                    className="border-card bg-foreground pointer-events-none absolute size-2.5 -translate-1/2 border-2"
                    style={{ left, top: `${(pb[idx][1] / H) * 100}%`, opacity: hover !== null ? 1 : 0 }}
                />
            </div>
            <div className="text-muted-foreground mt-2 flex justify-between font-mono text-[11px]" aria-hidden>
                <span>{dayLabel(days[0].date)}</span>
                <span>{dayLabel(days[Math.floor(days.length / 2)].date)}</span>
                <span>Hari ini</span>
            </div>
        </Tile>
    );
}

/* Most ordered services: segmented bar */
function ServicesTile({ topServices }: { topServices: Props['topServices'] }) {
    const mounted = useMounted();
    const total = topServices.reduce((s, a) => s + a.value, 0);
    const [hover, setHover] = useState<number | null>(null);

    return (
        <Tile title="Layanan terlaris · 90 hari">
            {total === 0 ? (
                <p className="text-muted-foreground text-sm">Belum ada pesanan.</p>
            ) : (
                <>
                    <p className="poster text-[2.75rem] tabular-nums">
                        {num.format(total)}{' '}
                        <span className="text-muted-foreground font-mono text-xs font-medium tracking-normal normal-case">pesanan</span>
                    </p>
                    <div className="mt-4 flex h-8 gap-px" onPointerLeave={() => setHover(null)}>
                        {topServices.map((a, i) => (
                            <span
                                key={a.label}
                                onPointerEnter={() => setHover(i)}
                                style={{
                                    flexBasis: mounted ? `${(a.value / total) * 100}%` : `${100 / topServices.length}%`,
                                    background: serviceFill[i % serviceFill.length],
                                    opacity: hover === null || hover === i ? 1 : 0.3,
                                    transition: `flex-basis 1000ms ${EASE} ${200 + i * 60}ms, opacity 150ms ease`,
                                }}
                                aria-hidden
                            />
                        ))}
                    </div>
                    <ul className="mt-4 divide-y border-y">
                        {topServices.map((a, i) => (
                            <li
                                key={a.label}
                                className="flex items-center justify-between gap-2 px-1 py-1.5 text-[13px]"
                                onPointerEnter={() => setHover(i)}
                                onPointerLeave={() => setHover(null)}
                            >
                                <span className="flex min-w-0 items-center gap-2">
                                    <span className="size-2 shrink-0" style={{ background: serviceFill[i % serviceFill.length] }} aria-hidden />
                                    <span className="truncate">{a.label}</span>
                                </span>
                                <span className="font-mono tabular-nums">{((a.value / total) * 100).toFixed(0)}%</span>
                            </li>
                        ))}
                    </ul>
                </>
            )}
        </Tile>
    );
}

/* New orders: the one solid red block on the panel, because it's the one that needs doing */
function NewOrdersTile({ count, orders, daily }: { count: number; orders: Order[]; daily: Day[] }) {
    const last10 = daily.slice(-10).map((d) => d.masuk);
    const max = Math.max(...last10, 1);

    return (
        <section className="bg-brand relative flex min-w-0 flex-col p-4 text-white sm:p-5 lg:row-span-2">
            <header className="flex items-center justify-between">
                <h3 className="font-mono text-[11px] font-medium tracking-[0.12em] text-white/80 uppercase">Pesanan baru</h3>
                <span className="text-brand bg-white px-1.5 py-0.5 font-mono text-[10px] font-medium tracking-wider uppercase">
                    {count ? 'Menunggu' : 'Aman'}
                </span>
            </header>

            <p className="poster mt-4 text-[6rem] tabular-nums">{count}</p>
            <p className="mt-1 text-[13px] text-white/85">{count ? 'pesanan belum ditangani' : 'Semua pesanan sudah ditangani'}</p>

            <ul className="mt-4 divide-y divide-white/25 border-y border-white/25">
                {orders.map((o) => (
                    <li key={o.id} className="py-2">
                        <div className="flex items-baseline justify-between gap-2 text-[13px] font-semibold">
                            <span className="truncate">{o.name}</span>
                            <span className="shrink-0 font-mono text-[11px] font-medium text-white/75">{timeAgo(o.created_at)}</span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-white/80">
                            {o.service?.name ?? 'Lainnya'} · {o.device}
                        </p>
                    </li>
                ))}
            </ul>

            <div className="mt-auto pt-6">
                <div className="flex h-12 items-end gap-[2px]" aria-hidden>
                    {last10.map((v, i) => (
                        <span
                            key={i}
                            className="flex-1 bg-white"
                            style={{ height: `${8 + (v / max) * 92}%`, opacity: 0.25 + (i / last10.length) * 0.6 }}
                        />
                    ))}
                </div>
                <p className="mt-1.5 font-mono text-[10px] text-white/70">Pesanan masuk 10 hari terakhir</p>

                <Link
                    href={count > 0 ? '/admin/orders?status=baru' : '/admin/orders'}
                    className="text-brand hover:bg-ink mt-4 flex w-full items-center justify-between gap-2 bg-white px-4 py-3 text-sm font-semibold transition-colors hover:text-white"
                >
                    {count > 0 ? 'Tangani sekarang' : 'Lihat semua pesanan'} <ArrowRight className="size-4" />
                </Link>
            </div>
        </section>
    );
}

/* Website content shortcuts */
function ContentTile({ content }: { content: Props['content'] }) {
    const links = [
        { href: '/admin/services', icon: Wrench, label: 'Layanan aktif', value: content.services },
        { href: '/admin/showcases', icon: Images, label: 'Galeri hasil aktif', value: content.showcases },
        { href: '/admin/testimonials', icon: Quote, label: 'Testimoni aktif', value: content.testimonials },
        { href: '/admin/settings', icon: Palette, label: 'Tampilan situs', value: null },
    ];

    return (
        <Tile
            title="Isi website"
            className="sm:col-span-2 lg:col-span-1"
            action={
                <a
                    href="/"
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Buka website"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                >
                    <ExternalLink className="size-4" />
                </a>
            }
        >
            <ul className="divide-y border-y">
                {links.map(({ href, icon: Icon, label, value }) => (
                    <li key={href}>
                        <Link href={href} className="hover:bg-accent flex items-center gap-2.5 px-1 py-2.5 transition-colors">
                            <Icon className="text-muted-foreground size-4 shrink-0" />
                            <span className="flex-1 text-[13px]">{label}</span>
                            {value !== null ? (
                                <span className="poster text-[1.6rem] tabular-nums">{value}</span>
                            ) : (
                                <ArrowUpRight className="size-4" />
                            )}
                        </Link>
                    </li>
                ))}
            </ul>
        </Tile>
    );
}

/* Money in, from the final cost on finished orders */
function RevenueTile({ daily }: { daily: Day[] }) {
    const month = daily.slice(-30);
    const total = month.reduce((s, d) => s + d.pendapatan, 0);
    const prev = daily.slice(-60, -30).reduce((s, d) => s + d.pendapatan, 0);
    const shown = useCountUp(total);
    const change = total - prev;
    const max = Math.max(...month.map((d) => d.pendapatan), 1);

    return (
        <Tile title="Pendapatan · 30 hari" className="lg:col-span-2 xl:col-span-1">
            {/* Sized from the tile's own width, so a nine-digit month still fits on one line. */}
            <div className="@container">
                <p className="poster text-[min(2.75rem,15cqw)] tabular-nums">{rupiah.format(shown)}</p>
            </div>
            <p className="mt-1 font-mono text-xs tabular-nums">
                <span className={change >= 0 ? 'text-signal' : 'text-muted-foreground'}>
                    {change >= 0 ? '+' : '−'}
                    {rupiah.format(Math.abs(change))}
                </span>
                <span className="text-muted-foreground"> vs 30 hari lalu</span>
            </p>
            <div className="mt-4 flex flex-1 items-end gap-[2px]" style={{ minHeight: 76 }} aria-hidden>
                {month.map((d) => (
                    <span
                        key={d.date}
                        className="bg-signal flex-1"
                        style={{ height: `${4 + (d.pendapatan / max) * 96}%`, opacity: d.pendapatan ? 1 : 0.2 }}
                    />
                ))}
            </div>
            <p className="text-muted-foreground mt-3 text-xs leading-snug">Dihitung dari biaya akhir pesanan yang sudah selesai.</p>
        </Tile>
    );
}

/* Busiest weekdays */
function WeekdaysTile({ weekdays }: { weekdays: number[] }) {
    const mounted = useMounted();
    const max = Math.max(...weekdays, 1);
    const total = weekdays.reduce((s, v) => s + v, 0);
    const busiest = total ? weekdays.indexOf(Math.max(...weekdays)) : -1;

    return (
        <Tile title="Hari tersibuk · 90 hari" className="lg:col-span-2 xl:col-span-1">
            <div className="flex flex-1 items-end gap-2 sm:gap-3" style={{ minHeight: 120 }}>
                {weekdays.map((v, i) => (
                    <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                        <span className="text-muted-foreground font-mono text-[11px] tabular-nums">{v}</span>
                        <span
                            className={`w-full ${i === busiest ? 'bg-signal' : 'bg-foreground'}`}
                            style={{
                                height: mounted ? `${6 + (v / max) * 80}%` : '3%',
                                opacity: i === busiest ? 1 : 0.14 + (v / max) * 0.4,
                                transition: `height 900ms ${EASE} ${i * 60}ms`,
                            }}
                        />
                        <span className={`font-mono text-[11px] ${i === busiest ? 'text-signal font-medium' : 'text-muted-foreground'}`}>
                            {weekdayNames[i]}
                        </span>
                    </div>
                ))}
            </div>
            <dl className="mt-4 grid grid-cols-3 gap-3 border-t pt-3">
                {[
                    ['Total', num.format(total)],
                    ['Rata-rata / hari', (total / 90).toFixed(1)],
                    ['Paling ramai', busiest >= 0 ? weekdayNames[busiest] : '-'],
                ].map(([k, v]) => (
                    <div key={k} className="min-w-0">
                        <dt className="text-muted-foreground text-[11px]">{k}</dt>
                        <dd className="mt-0.5 font-mono text-sm font-medium tabular-nums">{v}</dd>
                    </div>
                ))}
            </dl>
        </Tile>
    );
}

/* Latest orders */
function LatestTile({ orders }: { orders: Order[] }) {
    const mounted = useMounted();

    return (
        <Tile
            title="Pesanan terbaru"
            className="sm:col-span-2 lg:col-span-4 xl:col-span-2"
            action={
                <Link href="/admin/orders" className="text-signal inline-flex items-center gap-1 text-xs font-medium hover:underline">
                    Semua <ArrowRight className="size-3.5" />
                </Link>
            }
        >
            {orders.length === 0 && <p className="text-muted-foreground text-sm">Belum ada pesanan.</p>}
            <ul className="divide-y">
                {orders.map((o, i) => (
                    <li
                        key={o.id}
                        className="flex items-center gap-3 py-2"
                        style={{
                            opacity: mounted ? 1 : 0,
                            transform: mounted ? 'none' : 'translateY(6px)',
                            transition: `opacity 400ms ease ${200 + i * 60}ms, transform 500ms ${EASE} ${200 + i * 60}ms`,
                        }}
                    >
                        <span className="poster w-9 shrink-0 text-[1.6rem] tabular-nums">{o.id}</span>
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-[13px] font-medium">
                                {o.name} · {o.device}
                            </p>
                            <p className="text-muted-foreground truncate text-xs">
                                {o.service?.name ?? 'Lainnya'} · {timeAgo(o.created_at)}
                            </p>
                        </div>
                        <span
                            className={`shrink-0 px-1.5 py-0.5 font-mono text-[10px] font-medium tracking-wider uppercase ${statusColors[o.status]}`}
                        >
                            {statusLabels[o.status]}
                        </span>
                    </li>
                ))}
            </ul>
        </Tile>
    );
}

export default function Dashboard({ daily, counts, topServices, weekdays, newOrders, latest, content }: Props) {
    const { auth } = usePage<SharedData>().props;

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Dashboard" />
            <div className="mx-auto w-full max-w-[1400px] p-3 md:p-6">
                {/* The 1px gaps over a border-coloured background draw the lines between tiles. */}
                <div className="bg-border grid grid-cols-1 gap-px border sm:grid-cols-2 lg:grid-cols-4">
                    <HeroTile name={auth.user.name} daily={daily} />
                    <StatusTile counts={counts} />
                    <CompletionTile counts={counts} />
                    <TrendTile daily={daily} />
                    <ServicesTile topServices={topServices} />
                    <NewOrdersTile count={counts.baru ?? 0} orders={newOrders} daily={daily} />
                    <ContentTile content={content} />
                    <WeekdaysTile weekdays={weekdays} />
                    <RevenueTile daily={daily} />
                    <LatestTile orders={latest} />
                </div>
            </div>
        </AppLayout>
    );
}
