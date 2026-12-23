import { BeforeAfter } from '@/components/ui/before-after';
import { field, fieldLabel, Logo, Printer, tornEdge, wipe, Wordmark } from '@/components/ui/poster-type';
import { BenchBackdrop, RepairScene, type RepairStage } from '@/components/ui/repair-scene';
import {
    MobileNav,
    MobileNavHeader,
    MobileNavLink,
    MobileNavMenu,
    MobileNavToggle,
    Navbar,
    NavBody,
    NavItems,
    navMotion,
} from '@/components/ui/resizable-navbar';
import { Steps } from '@/components/ui/steps';
import { rupiah, scrollMotion } from '@/lib/utils';
import { type Service, type SharedData, type Showcase, type SiteSettings, type Testimonial } from '@/types';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
    type ComponentProps,
    type FormEventHandler,
    type MouseEvent,
    type ReactNode,
} from 'react';

gsap.registerPlugin(ScrollTrigger);

const shell = 'mx-auto w-full max-w-[1240px]';
const primaryButton = `${wipe} bg-brand before:bg-ink inline-flex items-center justify-center rounded-full px-6 py-3 text-[15px] font-semibold whitespace-nowrap text-white`;

function scrollToSection(path: string) {
    if (path === '/') window.scrollTo({ top: 0, behavior: scrollMotion() });
    else document.getElementById(path.slice(1))?.scrollIntoView({ behavior: scrollMotion() });
}

// One page, but every section has its own address (/lokasi).
function goToSection(path: string) {
    router.push({ url: path, preserveScroll: true, preserveState: true });
    scrollToSection(path);
}

function SectionLink({ to, ...props }: { to: string } & ComponentProps<'a'>) {
    return (
        <a
            href={to}
            onClick={(e) => {
                // Ctrl-click still opens a new tab.
                if (e.ctrlKey || e.metaKey || e.shiftKey) return;
                e.preventDefault();
                goToSection(to);
            }}
            {...props}
        />
    );
}

function SiteNav({ settings, hasWork }: { settings: SiteSettings; hasWork: boolean }) {
    const { auth } = usePage<SharedData>().props;
    const [active, setActive] = useState('');
    const [menuOpen, setMenuOpen] = useState(false);
    const items = [
        { name: 'Tentang', link: '/tentang' },
        ...(hasWork ? [{ name: 'Hasil', link: '/hasil' }] : []),
        { name: 'Harga', link: '/layanan' },
        { name: 'Cara Kerja', link: '/cara-kerja' },
        ...(settings.latitude !== null ? [{ name: 'Lokasi', link: '/lokasi' }] : []),
        { name: 'Cek Nota', link: '/cek' },
        ...(auth.user ? [{ name: 'Dashboard', link: '/dashboard' }] : []),
    ];
    const pill = `${wipe} bg-brand before:bg-ink items-center rounded-full font-semibold whitespace-nowrap text-white`;
    const closeMenu = useCallback(() => setMenuOpen(false), []);

    const follow = (e: MouseEvent<HTMLAnchorElement>, link: string) => {
        setMenuOpen(false);
        // Ctrl-click still opens a new tab.
        if (e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        if (document.getElementById(link.slice(1))) goToSection(link);
        else router.visit(link);
    };

    // Marks the section crossing the middle of the screen.
    useEffect(() => {
        const observer = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && setActive(`/${e.target.id}`)), {
            rootMargin: '-50% 0px -50% 0px',
        });
        document.querySelectorAll('section[id]').forEach((el) => observer.observe(el));
        return () => observer.disconnect();
    }, []);

    // The name makes way once the bar shrinks; the logo stays. Grid tracks animate from the real width, so it moves in step with the bar.
    const wordmark = (
        <Wordmark
            settings={settings}
            nameClassName={`grid-cols-[1fr] transition-[grid-template-columns,opacity] ${navMotion} group-data-[compact=true]/nav:grid-cols-[0fr] group-data-[compact=true]/nav:opacity-0`}
        />
    );

    return (
        <>
            <Navbar>
                <NavBody>
                    <SectionLink to="/" className="min-w-0 rounded-[10px] pr-2">
                        {wordmark}
                    </SectionLink>
                    <NavItems items={items} active={active} onItemClick={follow} />
                    <a href="/pesan" onClick={(e) => follow(e, '/pesan')} className={`${pill} flex shrink-0 px-5 py-2.5 text-sm`}>
                        Pesan
                    </a>
                </NavBody>

                <MobileNav>
                    <MobileNavHeader>
                        <div className="min-w-0" onClick={closeMenu}>
                            <SectionLink to="/" className="block min-w-0">
                                {wordmark}
                            </SectionLink>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                            {/* Slides out of the bar as the name makes room. */}
                            <span
                                className={`invisible grid grid-cols-[0fr] opacity-0 transition-[grid-template-columns,opacity,visibility] ${navMotion} ${menuOpen ? '' : 'group-data-[compact=true]/nav:visible group-data-[compact=true]/nav:grid-cols-[1fr] group-data-[compact=true]/nav:opacity-100'}`}
                            >
                                <span className="min-w-0 overflow-hidden">
                                    <a href="/pesan" onClick={(e) => follow(e, '/pesan')} className={`${pill} flex px-4 py-2 text-sm`}>
                                        Pesan
                                    </a>
                                </span>
                            </span>
                            <MobileNavToggle isOpen={menuOpen} onClick={() => setMenuOpen((open) => !open)} />
                        </div>
                    </MobileNavHeader>
                </MobileNav>
            </Navbar>

            <MobileNavMenu isOpen={menuOpen} onClose={closeMenu}>
                <div className="flex min-h-full flex-col justify-between gap-8 px-5 pt-20 pb-6">
                    <div className="border-t border-white/15">
                        {items.map((item, i) => (
                            <MobileNavLink
                                key={item.link}
                                href={item.link}
                                index={i}
                                active={active === item.link}
                                onClick={(e) => follow(e, item.link)}
                            >
                                {item.name}
                            </MobileNavLink>
                        ))}
                    </div>
                    <div className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-3 [animation-delay:350ms] [animation-fill-mode:backwards] motion-safe:duration-500">
                        <a
                            href="/pesan"
                            onClick={(e) => follow(e, '/pesan')}
                            className={`${pill} before:bg-paper hover:text-ink flex justify-center px-6 py-4`}
                        >
                            Pesan servis
                        </a>
                        {(settings.whatsapp || settings.address) && (
                            <div className="mt-4 space-y-1.5 text-sm leading-snug text-white/60">
                                {settings.whatsapp && (
                                    <a
                                        href={`https://wa.me/${settings.whatsapp}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="block hover:text-white"
                                    >
                                        WhatsApp +{settings.whatsapp}
                                    </a>
                                )}
                                {settings.address && <p>{settings.address}</p>}
                            </div>
                        )}
                    </div>
                </div>
            </MobileNavMenu>
        </>
    );
}

// Title on the left, a line of context on the right: every section opens the same way.
function SectionHead({ title, children }: { title: string; children?: ReactNode }) {
    return (
        <div className="grid gap-4 lg:grid-cols-12 lg:items-end lg:gap-8">
            <h2 className="poster text-[clamp(2rem,4vw,3.5rem)] lg:col-span-7">{title}</h2>
            {children && <div className="max-w-[44ch] text-[15px] leading-relaxed opacity-70 lg:col-span-4 lg:col-start-9 lg:pb-1.5">{children}</div>}
        </div>
    );
}

const stageNames = ['Dibongkar', 'Dicek dan diperbaiki', 'Normal lagi'];

// The opening: a broken phone in pieces. Scrolling through it puts the phone back together and the screen comes on.
function Hero({ settings }: { settings: SiteSettings }) {
    const c = settings.content;
    const track = useRef<HTMLElement>(null);
    const bar = useRef<HTMLSpanElement>(null);
    const hint = useRef<HTMLParagraphElement>(null);
    const [stage, setStage] = useState<RepairStage>(0);
    const onProgress = useCallback((p: number) => {
        if (bar.current) bar.current.style.transform = `scaleX(${p})`;
        if (hint.current) hint.current.style.opacity = String(Math.max(0, 1 - p * 8));
    }, []);
    // One sentence per line, so the title breaks where a person would break it.
    const lines = settings.hero_title.match(/[^.?!]+[.?!]*/g)?.map((line) => line.trim()) ?? [settings.hero_title];

    return (
        <section id="top" ref={track} className="bg-brand-2 relative h-svh text-white motion-safe:h-[260svh]">
            <div className="sticky top-0 isolate flex h-svh min-h-[600px] flex-col justify-end overflow-hidden">
                <BenchBackdrop light="bg-[radial-gradient(45%_55%_at_70%_45%,rgb(255_255_255/0.14),transparent_70%)] max-lg:bg-[radial-gradient(70%_45%_at_50%_30%,rgb(255_255_255/0.14),transparent_70%)]" />
                <RepairScene
                    track={track}
                    shift
                    logoUrl={settings.logo_url}
                    brand={settings.primary_color}
                    navy={settings.secondary_color}
                    onStage={setStage}
                    onProgress={onProgress}
                    className="absolute inset-0 -z-10"
                />
                {/* Keeps the words readable where the phone passes behind them on small screens. */}
                <div
                    aria-hidden
                    className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-2/3 bg-gradient-to-t from-[#0f151c] via-[#0f151c]/70 to-transparent lg:hidden"
                />

                <div className={`${shell} grid gap-8 px-5 pb-8 sm:px-8 sm:pb-12 lg:h-full lg:grid-cols-12 lg:content-center lg:pb-0`}>
                    <div className="lg:col-span-6">
                        <h1 className="poster text-[clamp(2.6rem,5.6vw,5.25rem)]">
                            {lines.map((line, i) => (
                                <span key={i} className="block overflow-hidden pb-[0.06em]">
                                    <span data-hero-line className="inline-block">
                                        {line}
                                    </span>
                                </span>
                            ))}
                        </h1>
                        {settings.hero_subtitle && (
                            <p data-hero-meta className="mt-5 max-w-[46ch] text-base leading-relaxed text-white/75 sm:text-lg">
                                {settings.hero_subtitle}
                            </p>
                        )}
                        <div data-hero-meta className="mt-8 flex flex-wrap gap-3">
                            <SectionLink to="/pesan" className={`${primaryButton} hover:text-ink before:bg-white sm:px-7 sm:py-3.5`}>
                                {c.hero_order}
                            </SectionLink>
                            <SectionLink
                                to="/layanan"
                                className="inline-flex items-center rounded-full border border-white/35 px-6 py-3 text-[15px] font-semibold whitespace-nowrap transition-colors duration-300 hover:bg-white hover:text-black sm:px-7 sm:py-3.5"
                            >
                                Lihat harga
                            </SectionLink>
                        </div>
                    </div>
                </div>

                {/* Where the repair is, along the bottom. Hidden from screen readers: the phone is decoration. */}
                <div data-hero-meta aria-hidden className={`${shell} px-5 pb-6 sm:px-8 lg:absolute lg:inset-x-0 lg:bottom-8 lg:pb-0`}>
                    <div className="relative h-px bg-white/20">
                        <span ref={bar} className="bg-brand absolute inset-0 origin-left scale-x-0" />
                    </div>
                    <ol className="mt-3 flex justify-between gap-4 text-sm">
                        {stageNames.map((name, i) => (
                            <li
                                key={name}
                                className={`transition-colors duration-500 ${i === stage ? 'text-white' : 'text-white/40'} ${i === 1 ? 'max-sm:hidden' : ''}`}
                            >
                                {name}
                            </li>
                        ))}
                    </ol>
                    <p ref={hint} className="mt-4 text-sm text-white/55 motion-reduce:hidden max-lg:hidden">
                        Gulir pelan-pelan untuk melihat perbaikannya.
                    </p>
                </div>
            </div>
        </section>
    );
}

// What the shop is about, beside the bench where the work happens.
function About({ text, title, image }: { text: string; title: string; image: string }) {
    return (
        <section id="tentang" className="scroll-mt-0 px-5 py-20 sm:px-8 md:py-28">
            <div className={`${shell} grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-8`}>
                <p className="text-[clamp(1.5rem,2.6vw,2.25rem)] leading-[1.25] font-medium tracking-[-0.015em] text-balance lg:col-span-5">{text}</p>
                {image && (
                    <figure className="lg:col-span-6 lg:col-start-7">
                        <div className="overflow-hidden rounded-[20px]">
                            <img data-parallax src={image} alt={title} loading="lazy" className="aspect-[4/3] w-full scale-[1.12] object-cover" />
                        </div>
                        <figcaption className="text-ink/60 mt-3 text-sm">{title}</figcaption>
                    </figure>
                )}
            </div>
        </section>
    );
}

// Jobs that came in broken and went home working, each with what was wrong and what was done.
function Work({ title, cta, items, onCta }: { title: string; cta: string; items: Showcase[]; onCta: () => void }) {
    if (items.length === 0) return null;

    return (
        <section id="hasil" className="bg-paper scroll-mt-0 px-5 py-20 sm:px-8 md:py-28">
            <div className={shell}>
                <SectionHead title={title} />
                <ul className="mt-10 grid gap-5 sm:grid-cols-2 md:mt-14 lg:grid-cols-3">
                    {items.map((item) => (
                        <li key={item.id} className="border-ink/10 overflow-hidden rounded-[18px] border bg-white">
                            <figure>
                                {item.image_url && (
                                    <div className="overflow-hidden">
                                        <img
                                            src={item.image_url}
                                            alt={item.title}
                                            loading="lazy"
                                            className="aspect-[4/3] w-full object-cover transition-transform duration-700 ease-out hover:scale-[1.03]"
                                        />
                                    </div>
                                )}
                                <figcaption className="p-5 sm:p-6">
                                    <h3 className="text-xl leading-snug font-semibold">{item.title}</h3>
                                    {item.subtitle && <p className="text-brand mt-0.5 text-[15px] font-medium">{item.subtitle}</p>}
                                    {item.description && <p className="text-ink/65 mt-2 text-[15px] leading-relaxed">{item.description}</p>}
                                </figcaption>
                            </figure>
                        </li>
                    ))}
                </ul>
                <button
                    type="button"
                    onClick={onCta}
                    className="border-ink/25 hover:bg-ink mt-12 rounded-full border px-6 py-3 text-[15px] font-semibold transition-colors duration-300 hover:text-white"
                >
                    {cta}
                </button>
            </div>
        </section>
    );
}

// The price list, like the board on the shop wall: a photo of the job, what it covers, and where the price starts.
// Picking a row fills it into the order form.
function PriceList({ settings, services, onOrder }: { settings: SiteSettings; services: Service[]; onOrder: (id: number) => void }) {
    const c = settings.content;
    const categories = useMemo(() => ['Semua', ...new Set(services.map((s) => s.category))], [services]);
    const [category, setCategory] = useState('Semua');
    const shown = category === 'Semua' ? services : services.filter((s) => s.category === category);
    const list = useRef<HTMLUListElement>(null);

    const pick = (next: string) => {
        setCategory(next);
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        requestAnimationFrame(() =>
            gsap.fromTo(list.current?.children ?? [], { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.45, stagger: 0.03, ease: 'power2.out' }),
        );
    };

    return (
        <section id="layanan" className="scroll-mt-0 px-5 py-20 sm:px-8 md:py-28">
            <div className={shell}>
                <SectionHead title={c.services_title}>{c.services_text}</SectionHead>

                <div className="bg-paper mt-10 flex w-fit max-w-full gap-1 overflow-x-auto rounded-full p-1 [scrollbar-width:none]">
                    {categories.map((name) => (
                        <button
                            key={name}
                            type="button"
                            aria-pressed={name === category}
                            onClick={() => pick(name)}
                            className={`shrink-0 rounded-full px-4 py-2 text-[15px] font-medium transition-colors duration-300 ${name === category ? 'bg-brand-2 text-white' : 'text-ink/60 hover:text-ink'}`}
                        >
                            {name}
                        </button>
                    ))}
                </div>

                <ul ref={list} className="border-ink/10 divide-ink/10 mt-5 divide-y rounded-[18px] border bg-white px-4 sm:px-6">
                    {shown.map((service) => (
                        <li key={service.id}>
                            <button
                                type="button"
                                onClick={() => onOrder(service.id)}
                                className="group grid w-full grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-4 py-4 text-left sm:grid-cols-[96px_minmax(0,1fr)_auto_5rem] sm:gap-6 sm:py-5"
                            >
                                <span className="bg-paper block aspect-square overflow-hidden rounded-[12px]">
                                    {service.image_url && (
                                        <img
                                            src={service.image_url}
                                            alt=""
                                            loading="lazy"
                                            className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                                        />
                                    )}
                                </span>
                                <span className="min-w-0">
                                    <span className="decoration-brand block text-lg leading-snug font-semibold underline-offset-4 group-hover:underline">
                                        {service.name}
                                    </span>
                                    {service.description && (
                                        <span className="text-ink/60 mt-0.5 line-clamp-2 block text-[15px] leading-snug">{service.description}</span>
                                    )}
                                </span>
                                <span className="text-right whitespace-nowrap tabular-nums">
                                    {service.price_from > 0 ? (
                                        <>
                                            <span className="text-ink/50 block text-xs">mulai</span>
                                            <span className="block font-semibold sm:text-lg">{rupiah.format(service.price_from)}</span>
                                        </>
                                    ) : (
                                        <span className="font-semibold">Tanya harga</span>
                                    )}
                                </span>
                                <span className="text-brand hidden text-right text-sm font-semibold opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 sm:block">
                                    Pesan
                                </span>
                            </button>
                        </li>
                    ))}
                    {services.length === 0 && <li className="text-ink/60 py-10">Belum ada layanan.</li>}
                </ul>
            </div>
        </section>
    );
}

// Customers' own words. Hidden until the admin has real ones to show.
function Testimonials({ title, items }: { title: string; items: Testimonial[] }) {
    if (items.length === 0) return null;

    return (
        <section id="testimoni" className="scroll-mt-0 px-5 py-20 sm:px-8 md:py-28">
            <div className={shell}>
                <SectionHead title={title} />
                <ul className="mt-10 grid gap-5 md:mt-14 md:grid-cols-2 lg:grid-cols-3">
                    {items.map((t) => (
                        <li key={t.id} className="border-ink/10 bg-paper rounded-[18px] border p-6 sm:p-7">
                            <figure>
                                <blockquote className="text-lg leading-relaxed [overflow-wrap:anywhere]">“{t.quote}”</blockquote>
                                <figcaption className="mt-4 text-[15px] [overflow-wrap:anywhere]">
                                    <span className="font-semibold">{t.name}</span>
                                    {t.device && <span className="text-ink/55 block text-sm">{t.device}</span>}
                                </figcaption>
                            </figure>
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}

// Address, a map, and directions from wherever the visitor is.
function LocationSection({ settings, lat, lng }: { settings: SiteSettings; lat: number; lng: number }) {
    const c = settings.content;

    return (
        <section id="lokasi" className="scroll-mt-0 px-5 py-20 sm:px-8 md:py-28">
            <div className={`${shell} grid gap-10 lg:grid-cols-12 lg:gap-8`}>
                <div className="lg:col-span-4">
                    <h2 className="poster text-[clamp(2rem,4vw,3.5rem)]">{c.location_title}</h2>
                    <p className="text-ink/70 mt-4 max-w-[40ch] text-[15px] leading-relaxed">{c.location_text}</p>
                    {settings.address && <p className="mt-6 text-lg leading-snug">{settings.address}</p>}
                    <div className="mt-6 flex flex-wrap gap-2">
                        <a
                            href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`}
                            target="_blank"
                            rel="noreferrer"
                            className={primaryButton}
                        >
                            Petunjuk arah
                        </a>
                        <a
                            href={`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`}
                            target="_blank"
                            rel="noreferrer"
                            className="border-ink/25 hover:bg-ink inline-flex items-center rounded-full border px-6 py-3 text-[15px] font-semibold transition-colors duration-300 hover:text-white"
                        >
                            Buka di Google Maps
                        </a>
                    </div>
                </div>
                <div className="bg-paper aspect-[4/3] overflow-hidden rounded-[20px] sm:aspect-[16/10] lg:col-span-8">
                    <iframe
                        title={`Lokasi ${settings.site_name}`}
                        src={`https://maps.google.com/maps?q=${lat},${lng}&z=${Number(c.map_zoom) || 16}&output=embed`}
                        className="size-full"
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                    />
                </div>
            </div>
        </section>
    );
}

function Footer({ settings }: { settings: SiteSettings }) {
    return (
        <footer className="bg-brand-2 px-5 pt-14 pb-8 text-white sm:px-8">
            <div className={`${shell} grid gap-8 md:grid-cols-12`}>
                <div className="md:col-span-5">
                    <p className="logotype text-lg">{settings.site_name}</p>
                    <p className="mt-3 max-w-[40ch] text-sm leading-relaxed text-white/60">{settings.content.seo_text}</p>
                </div>
                <div className="space-y-2 text-sm text-white/80 md:col-span-4">
                    {settings.whatsapp && (
                        <a
                            href={`https://wa.me/${settings.whatsapp}`}
                            target="_blank"
                            rel="noreferrer"
                            className="block hover:text-white hover:underline"
                        >
                            WhatsApp +{settings.whatsapp}
                        </a>
                    )}
                    {settings.address && <p className="leading-snug">{settings.address}</p>}
                </div>
                <div className="space-y-2 text-sm text-white/80 md:col-span-3">
                    <SectionLink to="/pesan" className="block hover:text-white hover:underline">
                        Pesan servis
                    </SectionLink>
                    <Link href={route('track')} className="block hover:text-white hover:underline">
                        Cek status nota
                    </Link>
                </div>
            </div>
            <p className={`${shell} mt-12 border-t border-white/15 pt-6 text-xs text-white/45`}>
                © {new Date().getFullYear()} {settings.site_name}
            </p>
        </footer>
    );
}

export default function Welcome({ services, showcases, testimonials }: { services: Service[]; showcases: Showcase[]; testimonials: Testimonial[] }) {
    const { settings, errors: pageErrors } = usePage<SharedData>().props;
    const c = settings.content;
    const steps = [1, 2, 3].map((n) => ({ title: c[`step${n}_title`], text: c[`step${n}_text`] }));
    const [sentNota, setSentNota] = useState<number | null>(null);
    const { data, setData, post, processing, errors, reset } = useForm({
        service_id: '',
        name: '',
        phone: '',
        device: '',
        complaint: '',
        website: '',
    });

    const goToForm = () => goToSection('/pesan');
    const orderService = (id: number) => {
        setData('service_id', String(id));
        goToForm();
    };

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        setSentNota(null);
        post(route('orders.store'), {
            preserveScroll: true,
            onSuccess: (page) => {
                const { nota, wa_url } = page.props.flash as SharedData['flash'];
                reset();
                setSentNota(nota);
                if (wa_url) window.location.href = wa_url;
            },
        });
    };

    // Opened directly at /lokasi. Again after the first frame, because Inertia resets the scroll once the page is in,
    // and every time ScrollTrigger re-measures while the page finishes loading, because it puts the scroll back where it
    // noted it. Until the visitor takes over.
    useEffect(() => {
        const section = document.getElementById(location.pathname.slice(1));
        if (!section) return;
        const jump = () => section.scrollIntoView({ behavior: 'instant' });
        const inputs = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
        const stop = () => {
            ScrollTrigger.removeEventListener('refresh', jump);
            inputs.forEach((input) => window.removeEventListener(input, stop));
        };
        jump();
        requestAnimationFrame(jump);
        document.fonts?.ready.then(jump);
        ScrollTrigger.addEventListener('refresh', jump);
        inputs.forEach((input) => window.addEventListener(input, stop, { passive: true }));
        return stop;
    }, []);

    // Inertia rebuilds the page on Back and Forward, which would replay the opening just to move between sections.
    // Capture runs before its own listener; other pages still go through it.
    useEffect(() => {
        const onHistory = (e: PopStateEvent) => {
            const path = location.pathname;
            if (!e.state?.page || (path !== '/' && !document.getElementById(path.slice(1)))) return;
            e.stopImmediatePropagation();
            router.replace({ url: path, preserveScroll: true, preserveState: true });
            scrollToSection(path);
        };
        window.addEventListener('popstate', onHistory, true);
        return () => window.removeEventListener('popstate', onHistory, true);
    }, []);

    useEffect(() => {
        const mm = gsap.matchMedia();
        mm.add('(prefers-reduced-motion: no-preference)', () => {
            // The opening: the photo settles and the title's lines rise into place.
            gsap.timeline({ defaults: { ease: 'expo.out' } })
                .from('[data-hero-line]', { yPercent: 105, duration: 1.1, stagger: 0.09 }, 0.1)
                .from('[data-hero-meta]', { y: 14, opacity: 0, duration: 0.8, stagger: 0.08 }, 0.5)
                .from('[data-nav]', { yPercent: -160, duration: 0.8 }, 0.4);

            // Photos drift a little slower than the page, as if seen through a window.
            gsap.utils.toArray<HTMLElement>('[data-parallax]').forEach((img) =>
                gsap.fromTo(
                    img,
                    { yPercent: -5 },
                    {
                        yPercent: 5,
                        ease: 'none',
                        scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
                    },
                ),
            );

            // The service slip feeds out of the slot in small steps, the way a receipt printer does.
            gsap.from('[data-ticket]', {
                yPercent: -100,
                duration: 1.5,
                ease: 'steps(30)',
                scrollTrigger: { trigger: '[data-printer]', start: 'top 72%', toggleActions: 'play none none reverse' },
            });

            // Web fonts change how headings wrap, which moves everything measured above.
            document.fonts?.ready.then(() => ScrollTrigger.refresh());
        });
        return () => mm.revert();
    }, []);

    return (
        <div className="text-ink selection:bg-brand min-h-screen overflow-x-clip bg-white font-sans antialiased selection:text-white">
            <Head title={`${c.seo_title} | ${settings.site_name}`} />

            <SiteNav settings={settings} hasWork={showcases.length > 0} />

            <main>
                <Hero settings={settings} />
                <About text={c.about_text} title={c.scroll_title} image={settings.scroll_image_url} />
                <Work title={c.showcase_title} cta={c.showcase_cta} items={showcases} onCta={goToForm} />
                <BeforeAfter title={c.compare_title} items={showcases.filter((s) => s.image_url && s.before_image_url)} />
                <PriceList settings={settings} services={services} onOrder={orderService} />
                <Steps id="cara-kerja" title={c.steps_title} steps={steps} />
                <Testimonials title={c.testimonials_title} items={testimonials} />

                <section id="pesan" className="bg-paper text-ink relative scroll-mt-0 px-5 py-20 sm:px-8 md:py-28">
                    <div className={`${shell} grid gap-10 lg:grid-cols-12 lg:gap-8`}>
                        <div className="lg:sticky lg:top-24 lg:col-span-6 lg:self-start">
                            <h2 className="poster text-[clamp(2rem,4vw,3.5rem)]">{c.order_title}</h2>
                            <div>
                                <p className="text-ink/70 mt-5 max-w-[40ch] text-base leading-relaxed sm:text-lg">{c.order_text}</p>
                                {/* How else to reach the shop, for anyone who would rather not fill in a form. */}
                                <dl className="border-ink/15 mt-8 grid gap-5 border-t pt-6 text-[15px] sm:grid-cols-2">
                                    {settings.whatsapp && (
                                        <div>
                                            <dt className="text-ink/55 text-sm">WhatsApp</dt>
                                            <dd className="mt-0.5">
                                                <a
                                                    href={`https://wa.me/${settings.whatsapp}`}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="font-medium hover:underline"
                                                >
                                                    +{settings.whatsapp}
                                                </a>
                                            </dd>
                                        </div>
                                    )}
                                    {settings.address && (
                                        <div>
                                            <dt className="text-ink/55 text-sm">Alamat</dt>
                                            <dd className="mt-0.5 leading-snug">{settings.address}</dd>
                                        </div>
                                    )}
                                </dl>
                                <Link href={route('track')} className="decoration-brand mt-6 inline-block font-semibold underline underline-offset-4">
                                    {c.order_track}
                                </Link>
                            </div>
                        </div>

                        <div data-printer className="lg:col-span-6 xl:col-span-5 xl:col-start-8">
                            <Printer />
                            <div className="-mt-3 overflow-hidden px-4 sm:px-5">
                                <form data-ticket onSubmit={submit} className="text-ink bg-white px-5 pt-7 pb-10 sm:px-7" style={tornEdge}>
                                    <div className="border-ink/40 flex items-center justify-between gap-3 border-b border-dashed pb-4">
                                        <div className="flex items-center gap-3">
                                            <Logo settings={settings} className="size-10 shrink-0" />
                                            <span className="poster text-[1.6rem] leading-none whitespace-nowrap sm:text-[2rem]">
                                                {c.order_ticket}
                                            </span>
                                        </div>
                                        <span className="text-ink/60 text-sm whitespace-nowrap tabular-nums">
                                            {new Date().toLocaleDateString('id-ID')}
                                        </span>
                                    </div>

                                    {sentNota && (
                                        <p className="bg-ink text-paper mt-4 rounded-[10px] px-4 py-3 text-sm">
                                            <span>
                                                Tercatat dengan nomor nota #{sentNota}.{' '}
                                                {settings.whatsapp ? 'Membuka WhatsApp…' : 'Kami akan menghubungi Anda.'}{' '}
                                                <Link href={route('track', { nota: sentNota })} className="underline">
                                                    Cek status
                                                </Link>
                                            </span>
                                        </p>
                                    )}

                                    {/* Off-screen rather than display:none: bots skip fields that are plainly hidden. */}
                                    <input
                                        name="website"
                                        aria-hidden
                                        tabIndex={-1}
                                        autoComplete="off"
                                        className="absolute left-[-9999px]"
                                        value={data.website}
                                        onChange={(e) => setData('website', e.target.value)}
                                    />

                                    <div className="mt-5 space-y-5">
                                        <label className="block">
                                            <span className={fieldLabel}>Layanan</span>
                                            <select className={field} value={data.service_id} onChange={(e) => setData('service_id', e.target.value)}>
                                                <option value="">Belum tahu / lainnya</option>
                                                {services.map((s) => (
                                                    <option key={s.id} value={s.id}>
                                                        {s.name}
                                                    </option>
                                                ))}
                                            </select>
                                        </label>
                                        <div className="grid gap-5 sm:grid-cols-2">
                                            <label className="block">
                                                <span className={fieldLabel}>Nama</span>
                                                <input
                                                    className={field}
                                                    value={data.name}
                                                    onChange={(e) => setData('name', e.target.value)}
                                                    required
                                                    maxLength={100}
                                                    autoComplete="name"
                                                />
                                                {errors.name && <span className="text-brand mt-1 block text-xs">{errors.name}</span>}
                                            </label>
                                            <label className="block">
                                                <span className={fieldLabel}>No. HP / WhatsApp</span>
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
                                        <label className="block">
                                            <span className={fieldLabel}>Merek / tipe alat</span>
                                            <input
                                                className={field}
                                                value={data.device}
                                                onChange={(e) => setData('device', e.target.value)}
                                                required
                                                maxLength={100}
                                                placeholder="mis. TV Samsung 43 inci"
                                            />
                                            {errors.device && <span className="text-brand mt-1 block text-xs">{errors.device}</span>}
                                        </label>
                                        <label className="block">
                                            <span className={fieldLabel}>Keluhan</span>
                                            {/* Ruled like a paper form: the rules line up with the text. */}
                                            <textarea
                                                className="placeholder:text-ink/35 focus:border-brand border-ink/35 text-ink w-full resize-y rounded-none border-0 border-b bg-[repeating-linear-gradient(transparent,transparent_31px,rgb(14_16_19/0.18)_31px,rgb(14_16_19/0.18)_32px)] text-base leading-8 outline-none sm:text-[15px]"
                                                rows={3}
                                                value={data.complaint}
                                                onChange={(e) => setData('complaint', e.target.value)}
                                                required
                                                maxLength={1000}
                                                placeholder="mis. ada suara, tapi gambarnya hilang"
                                            />
                                            {errors.complaint && <span className="text-brand mt-1 block text-xs">{errors.complaint}</span>}
                                        </label>
                                    </div>

                                    {/* Not tied to one field: the page was open too long, too many tries, or the chosen service was just removed. */}
                                    {(pageErrors.form || errors.service_id || errors.website) && (
                                        <p role="alert" className="text-brand mt-5 text-sm font-medium">
                                            {pageErrors.form || errors.service_id || errors.website}
                                        </p>
                                    )}

                                    <button
                                        disabled={processing}
                                        className={`${wipe} bg-brand before:bg-ink mt-6 flex w-full items-center justify-center gap-2 rounded-full px-5 py-4 font-semibold text-white disabled:opacity-60`}
                                    >
                                        {processing ? 'Mengirim…' : c.order_button}
                                    </button>
                                </form>
                            </div>
                        </div>
                    </div>
                </section>

                {settings.latitude !== null && settings.longitude !== null && (
                    <LocationSection settings={settings} lat={settings.latitude} lng={settings.longitude} />
                )}
            </main>

            <Footer settings={settings} />
        </div>
    );
}
