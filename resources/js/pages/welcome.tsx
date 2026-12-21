import { CoverFlowCarousel } from '@/components/ui/3-d-coverflow-carousel';
import { BeforeAfter } from '@/components/ui/before-after';
import { ContainerScroll } from '@/components/ui/container-scroll-animation';
import { DottedGlobe, type GlobeHandle } from '@/components/ui/dotted-globe';
import { PerspectiveTunnel, type TunnelImage } from '@/components/ui/perspective-tunnel-hero';
import { field, fieldLabel, Logo, Tape, tornEdge, wipe, Wordmark, Words } from '@/components/ui/poster-type';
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
import { SignalSteps } from '@/components/ui/signal-steps';
import { CrowdCanvas, type CrowdHandle } from '@/components/ui/skiper39';
import { rupiah, scrollMotion } from '@/lib/utils';
import { type Service, type SharedData, type Showcase, type SiteSettings, type Testimonial } from '@/types';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
    AirVent,
    ArrowDown,
    ArrowRight,
    ArrowUpRight,
    CheckCircle2,
    ClipboardList,
    ExternalLink,
    Laptop,
    LoaderCircle,
    MapPin,
    MessageCircle,
    Minus,
    Navigation,
    Plus,
    Refrigerator,
    Smartphone,
    Tv,
    WashingMachine,
    Wrench,
    X,
    type LucideIcon,
} from 'lucide-react';
import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
    type ComponentProps,
    type CSSProperties,
    type FormEventHandler,
    type MouseEvent,
} from 'react';

gsap.registerPlugin(ScrollTrigger);

const icons: [RegExp, LucideIcon][] = [
    [/kulkas|freezer|lemari es/i, Refrigerator],
    [/\bac\b|pendingin/i, AirVent],
    [/\btv\b|televisi|audio/i, Tv],
    [/mesin cuci/i, WashingMachine],
    [/laptop|komputer|\bpc\b/i, Laptop],
    [/\bhp\b|handphone|smartphone|gadget|tablet/i, Smartphone],
];
const iconFor = (text: string) => icons.find(([re]) => re.test(text))?.[1] ?? Wrench;

// The fast-out ease every hover on this page shares.
const snap = 'ease-[cubic-bezier(0.16,1,0.3,1)]';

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

function SiteNav({ settings }: { settings: SiteSettings }) {
    const { auth } = usePage<SharedData>().props;
    const [active, setActive] = useState('');
    const [menuOpen, setMenuOpen] = useState(false);
    const items = [
        { name: 'Tentang', link: '/tentang' },
        { name: 'Hasil', link: '/hasil' },
        { name: 'Harga', link: '/layanan' },
        { name: 'Cara Kerja', link: '/cara-kerja' },
        ...(settings.latitude !== null ? [{ name: 'Lokasi', link: '/lokasi' }] : []),
        { name: 'Cek Nota', link: '/cek' },
        ...(auth.user ? [{ name: 'Dashboard', link: '/dashboard' }] : []),
    ];
    const pill = `${wipe} bg-brand before:bg-ink items-center gap-2 rounded-full font-semibold whitespace-nowrap text-white`;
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

    // The name makes way once the bar shrinks into a pill; the logo stays. Grid tracks animate from the real width, so it moves in step with the bar.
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
                    <SectionLink to="/" className="min-w-0 rounded-full pr-2">
                        {wordmark}
                    </SectionLink>
                    <NavItems items={items} active={active} onItemClick={follow} />
                    <a href="/pesan" onClick={(e) => follow(e, '/pesan')} className={`${pill} flex shrink-0 px-5 py-2.5 text-sm`}>
                        Pesan <ArrowUpRight className="size-4" />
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
                            className={`${pill} before:bg-paper hover:text-ink flex justify-between px-6 py-4`}
                        >
                            Pesan servis <ArrowRight className="size-5" />
                        </a>
                        {(settings.whatsapp || settings.address) && (
                            <div className="mt-4 space-y-1.5 font-mono text-xs leading-snug text-white/60">
                                {settings.whatsapp && (
                                    <a
                                        href={`https://wa.me/${settings.whatsapp}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="flex items-center gap-2"
                                    >
                                        <MessageCircle className="size-3.5 shrink-0" /> +{settings.whatsapp}
                                    </a>
                                )}
                                {settings.address && (
                                    <p className="flex items-start gap-2">
                                        <MapPin className="mt-px size-3.5 shrink-0" /> {settings.address}
                                    </p>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </MobileNavMenu>
        </>
    );
}

function Hero({ settings, cheapest, slides }: { settings: SiteSettings; cheapest: number | null; slides: { src: string; title: string }[] }) {
    const c = settings.content;
    const [slide, setSlide] = useState(0);

    useEffect(() => {
        if (slides.length < 2) return;
        const timer = window.setInterval(() => setSlide((current) => (current + 1) % slides.length), 5000);
        return () => window.clearInterval(timer);
    }, [slides.length]);
    const crowd = useRef<CrowdHandle>(null);
    // One sentence per line, so the title breaks where a person would break it.
    const lines = settings.hero_title.match(/[^.?!]+[.?!]*/g)?.map((line) => line.trim()) ?? [settings.hero_title];
    const longest = Math.max(...lines.map((line) => line.length));
    const centerOf = (el: HTMLElement) => {
        const r = el.getBoundingClientRect();
        return r.left + r.width / 2;
    };

    // Click (or tap on touch screens, which have no hover): crowd turns to the button and jumps, then we scroll.
    const readMore = (e: MouseEvent<HTMLButtonElement>) => {
        crowd.current?.face(e.clientX || centerOf(e.currentTarget));
        crowd.current?.jump();
        setTimeout(() => goToSection('/tentang'), 700);
        setTimeout(() => crowd.current?.face(null), 2000);
    };

    return (
        // Stays pinned while the next sections slide over it. Skipped on very short screens, where it wouldn't fit.
        <section
            id="top"
            className="bg-brand relative isolate flex h-[100svh] min-h-[560px] flex-col overflow-hidden text-white [@media(min-height:560px)]:sticky [@media(min-height:560px)]:top-0"
        >
            {slides.length > 0 && (
                <div className="pointer-events-none absolute inset-0 z-0">
                    {slides.map((image, i) => (
                        <img
                            key={image.src}
                            src={image.src}
                            alt={image.title}
                            className={`absolute inset-0 size-full object-cover transition-opacity duration-1000 ${i === slide ? 'opacity-45' : 'opacity-0'}`}
                        />
                    ))}
                    <div className="absolute inset-0 bg-black/45" />
                </div>
            )}
            <div data-hero-dim aria-hidden className="bg-ink pointer-events-none absolute inset-0 z-20 opacity-0" />

            <div data-hero className="relative z-10 px-4 pt-20 sm:px-8 sm:pt-24">
                {/* Sized to fit the longest sentence on one line, so a longer title from the admin shrinks instead of pushing the crowd off the screen. */}
                <div className="flex flex-wrap items-end" style={{ fontSize: `min(9.5vw, ${38 / lines.length}svh, max(22px, ${209 / longest}vw))` }}>
                    <h1 className="poster contents">
                        {lines.map((line, i) => (
                            <span
                                key={i}
                                className={`block max-w-full overflow-hidden pt-[0.04em] ${i === lines.length - 1 ? 'pb-[0.2em]' : 'w-full'}`}
                            >
                                <span data-hero-line className="relative inline-block">
                                    {line}
                                    {i === lines.length - 1 && (
                                        // A marker stroke under the last line, drawn by hand like the crowd below it.
                                        <svg
                                            data-scribble
                                            aria-hidden
                                            viewBox="0 0 600 24"
                                            preserveAspectRatio="none"
                                            fill="none"
                                            className="absolute inset-x-0 -bottom-[0.17em] h-[0.16em] w-full"
                                        >
                                            <path
                                                d="M3 15C70 6 128 19 205 11S338 4 412 12 548 20 597 7"
                                                stroke="currentColor"
                                                strokeLinecap="round"
                                                vectorEffect="non-scaling-stroke"
                                                className="[stroke-width:clamp(3px,0.55vw,8px)]"
                                            />
                                        </svg>
                                    )}
                                </span>
                            </span>
                        ))}
                    </h1>
                    {cheapest !== null && (
                        // A price sticker slapped onto the poster, from the cheapest active service: beside the last line, or below it if there's no room.
                        <p data-sticker className="bg-ink mb-[0.05em] ml-auto rotate-3 px-[0.14em] py-[0.08em] text-right">
                            <span className="block font-mono text-[length:max(9px,0.09em)] leading-tight tracking-[0.12em] text-white/70 uppercase">
                                {c.hero_price}
                            </span>
                            <span className="poster block text-[length:max(18px,0.36em)] leading-none">{rupiah.format(cheapest)}</span>
                        </p>
                    )}
                </div>

                <div data-hero-meta className="mt-3 grid gap-4 sm:mt-5 md:grid-cols-12 md:items-end">
                    {settings.hero_subtitle && (
                        <p className="max-w-[48ch] text-[15px] leading-snug sm:text-lg md:col-span-5 xl:col-span-6">{settings.hero_subtitle}</p>
                    )}
                    <div className="flex flex-wrap gap-2 md:col-span-7 md:justify-end xl:col-span-6">
                        <SectionLink
                            to="/pesan"
                            className={`${wipe} text-brand before:bg-ink inline-flex items-center gap-3 bg-white px-4 py-3 text-sm font-semibold whitespace-nowrap hover:text-white sm:px-7 sm:py-4 sm:text-base`}
                        >
                            {c.hero_order} <ArrowRight className="size-4" />
                        </SectionLink>
                        <button
                            type="button"
                            onMouseMove={(e) => crowd.current?.face(e.clientX)}
                            onMouseLeave={() => crowd.current?.face(null)}
                            onFocus={(e) => crowd.current?.face(centerOf(e.currentTarget))}
                            onBlur={() => crowd.current?.face(null)}
                            onClick={readMore}
                            className={`${wipe} hover:text-brand inline-flex items-center gap-3 border border-white px-4 py-3 text-sm font-semibold whitespace-nowrap before:bg-white sm:px-7 sm:py-4 sm:text-base`}
                        >
                            {c.hero_more} <ArrowDown className="size-4" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Crowd sits below the text and is scaled to fit this area, so it never covers the copy. */}
            <div data-crowd className="relative mt-2 min-h-[200px] w-full flex-1">
                <CrowdCanvas ref={crowd} src="/images/peeps.png" className="pointer-events-none absolute inset-0 size-full" />
            </div>
        </section>
    );
}

// The complaints people actually come in with. Runs with the scroll: faster the harder you scroll, backwards on the way up.
function Marquee({ items }: { items: string[] }) {
    return (
        <div data-marquee className="bg-ink text-paper relative overflow-hidden py-2.5 sm:py-4">
            <div data-marquee-track className="poster flex w-max text-[clamp(2.25rem,6vw,5.5rem)] whitespace-nowrap will-change-transform">
                {[0, 1, 2, 3].map((copy) => (
                    <div key={copy} aria-hidden={copy > 0} className="flex">
                        {items.map((item, i) => (
                            <span key={i} className="flex items-center">
                                {item}
                                <span className="mx-[0.35em] text-[color-mix(in_srgb,var(--brand)_65%,white)]">/</span>
                            </span>
                        ))}
                    </div>
                ))}
            </div>
        </div>
    );
}

function Statement({ label, text }: { label: string; text: string }) {
    // The last sentence is the point, so it gets the brand colour.
    const sentences = text.match(/[^.?!]+[.?!]*/g) ?? [text];

    return (
        <section id="tentang" className="bg-paper text-ink relative flex min-h-[85svh] scroll-mt-0 items-center px-4 py-20 sm:px-8 md:py-32">
            <div className="mx-auto grid w-full max-w-[1400px] gap-6 md:grid-cols-12">
                <div className="md:col-span-2 md:pt-3">
                    <Tape>{label}</Tape>
                </div>
                {/* Lights up word by word as it scrolls through the screen. */}
                <p data-lit className="text-[clamp(1.85rem,4.7vw,4.6rem)] leading-[1.07] font-medium tracking-[-0.025em] md:col-span-10">
                    {sentences.map((sentence, s) => (
                        <span key={s} className={s > 0 && s === sentences.length - 1 ? 'text-brand' : ''}>
                            {sentence
                                .trim()
                                .split(' ')
                                .map((word, i) => (
                                    <span key={i} data-lit-word>
                                        {word}{' '}
                                    </span>
                                ))}
                        </span>
                    ))}
                </p>
            </div>
        </section>
    );
}

// The catalog as a printed price list. Rows are the buttons; on desktop a photo of the hovered job follows the cursor.
function PriceList({ settings, services, onOrder }: { settings: SiteSettings; services: Service[]; onOrder: (id: number) => void }) {
    const c = settings.content;
    const categories = useMemo(() => ['Semua', ...new Set(services.map((s) => s.category))], [services]);
    const [category, setCategory] = useState('Semua');
    const shown = category === 'Semua' ? services : services.filter((s) => s.category === category);
    const withPhoto = services.filter((s) => s.image_url);

    const list = useRef<HTMLUListElement>(null);
    const photo = useRef<HTMLDivElement>(null);
    const follow = useRef<{ x: gsap.QuickToFunc; y: gsap.QuickToFunc } | null>(null);
    const [hovered, setHovered] = useState<number | null>(null);
    // Photos only start downloading on the first hover.
    const [armed, setArmed] = useState(false);

    useEffect(() => {
        follow.current = {
            x: gsap.quickTo(photo.current, 'x', { duration: 0.6, ease: 'power3' }),
            y: gsap.quickTo(photo.current, 'y', { duration: 0.6, ease: 'power3' }),
        };
    }, []);

    const pick = (next: string) => {
        setCategory(next);
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        requestAnimationFrame(() =>
            gsap.fromTo(
                list.current?.querySelectorAll('button') ?? [],
                { y: 24, opacity: 0 },
                { y: 0, opacity: 1, duration: 0.5, stagger: 0.04, ease: 'expo.out', overwrite: true },
            ),
        );
    };

    return (
        <section id="layanan" className="bg-brand-2 relative scroll-mt-0 px-4 py-20 text-white sm:px-8 md:py-28">
            <div className="mx-auto max-w-[1400px]">
                <Tape tone="paper">{c.services_label}</Tape>
                <div className="mt-3 grid gap-5 md:grid-cols-12 md:items-end">
                    <h2 data-drift className="poster text-[clamp(3rem,9vw,9.5rem)] md:col-span-9">
                        <Words text={c.services_title} />
                    </h2>
                    <p data-reveal className="max-w-[34ch] text-[15px] leading-snug text-white/75 md:col-span-3 md:pb-2">
                        {c.services_text}
                    </p>
                </div>

                <div data-reveal className="-mx-4 mt-8 flex gap-x-6 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 md:mt-12">
                    {categories.map((name) => (
                        <button
                            key={name}
                            type="button"
                            aria-pressed={name === category}
                            onClick={() => pick(name)}
                            className={`shrink-0 border-b-2 pb-1.5 font-mono text-[13px] tracking-wider uppercase transition-colors ${name === category ? 'border-white text-white' : 'border-transparent text-white/55 hover:text-white'}`}
                        >
                            {name}
                        </button>
                    ))}
                </div>

                <ul
                    ref={list}
                    className="mt-4 border-b border-white/30"
                    onMouseEnter={() => setArmed(true)}
                    onMouseMove={(e) => {
                        follow.current?.x(e.clientX + 28);
                        follow.current?.y(e.clientY - 170);
                    }}
                    onMouseLeave={() => setHovered(null)}
                >
                    {shown.map((service) => (
                        <li key={service.id} className="relative">
                            <span data-rule aria-hidden className="absolute inset-x-0 top-0 h-px origin-left bg-white/30" />
                            <button
                                type="button"
                                data-reveal
                                onMouseEnter={() => setHovered(service.id)}
                                onClick={() => onOrder(service.id)}
                                className="group before:bg-brand relative isolate grid w-full grid-cols-[1fr_auto] items-end gap-x-4 gap-y-1.5 py-5 text-left before:absolute before:-inset-x-4 before:inset-y-0 before:-z-10 before:origin-bottom before:scale-y-0 before:transition-transform before:duration-300 before:ease-[cubic-bezier(0.16,1,0.3,1)] hover:before:scale-y-100 sm:before:-inset-x-8 md:grid-cols-12 md:items-center md:gap-x-6 md:py-6"
                            >
                                <span
                                    className={`poster text-[clamp(2.1rem,5.2vw,4.75rem)] transition-transform duration-500 ${snap} group-hover:translate-x-2 md:col-span-5`}
                                >
                                    {service.name}
                                </span>
                                <span className="text-[14px] leading-snug text-white/70 transition-colors group-hover:text-white max-md:order-3 max-md:col-span-2 md:col-span-4 md:text-[15px]">
                                    {service.description}
                                </span>
                                <span className="text-right font-mono max-md:order-2 md:col-span-2">
                                    {service.price_from > 0 && (
                                        <span className="block text-[10px] tracking-[0.12em] text-white/60 uppercase group-hover:text-white/80">
                                            Mulai
                                        </span>
                                    )}
                                    <span className="block text-sm font-medium whitespace-nowrap sm:text-base">
                                        {service.price_from > 0 ? rupiah.format(service.price_from) : 'Tanya harga'}
                                    </span>
                                </span>
                                <span className="hidden justify-end md:flex">
                                    <ArrowUpRight className={`size-7 transition-transform duration-500 ${snap} group-hover:rotate-45`} />
                                </span>
                            </button>
                        </li>
                    ))}
                    {services.length === 0 && <li className="py-10 text-white/70">Belum ada layanan.</li>}
                </ul>
            </div>

            <div
                ref={photo}
                aria-hidden
                className={`pointer-events-none fixed top-0 left-0 z-30 hidden h-80 w-64 overflow-hidden transition-[clip-path] duration-500 ${snap} [@media(hover:hover)_and_(min-width:1024px)]:block`}
                style={{ clipPath: withPhoto.some((s) => s.id === hovered) ? 'inset(0)' : 'inset(50%)' }}
            >
                {armed &&
                    withPhoto.map((s) => (
                        <img
                            key={s.id}
                            src={s.image_url as string}
                            alt=""
                            className={`absolute inset-0 size-full object-cover transition-opacity duration-300 ${hovered === s.id ? 'opacity-100' : 'opacity-0'}`}
                        />
                    ))}
            </div>
        </section>
    );
}

// Customers' words as slips pinned up in the shop. Hidden until the admin has real ones to show.
function Testimonials({ label, title, items }: { label: string; title: string; items: Testimonial[] }) {
    if (items.length === 0) return null;

    return (
        <section id="testimoni" className="bg-brand-2 relative scroll-mt-0 px-4 py-20 text-white sm:px-8 md:py-28">
            <div className="mx-auto max-w-[1400px]">
                <Tape tone="paper">{label}</Tape>
                <h2 data-drift className="poster mt-3 text-[clamp(3rem,8vw,8.5rem)]">
                    <Words text={title} />
                </h2>
                <ul className="mt-10 columns-1 gap-5 md:mt-14 md:columns-2 xl:columns-3">
                    {items.map((t, i) => (
                        <li key={t.id} data-reveal className="mb-5 break-inside-avoid">
                            <figure
                                className={`bg-paper text-ink px-5 pt-6 pb-10 sm:px-7 ${i % 2 ? 'rotate-[0.6deg]' : '-rotate-[0.6deg]'}`}
                                style={tornEdge}
                            >
                                <blockquote className="text-lg leading-snug font-medium [overflow-wrap:anywhere] sm:text-xl">{t.quote}</blockquote>
                                <figcaption className="border-ink/40 mt-5 border-t border-dashed pt-3 [overflow-wrap:anywhere]">
                                    <span className="poster block text-[1.6rem]">{t.name}</span>
                                    {t.device && (
                                        <span className="text-ink/60 mt-1 block font-mono text-xs tracking-wider uppercase">{t.device}</span>
                                    )}
                                </figcaption>
                            </figure>
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}

// Dotted globe with the shop marker; clicking it flies in and opens the detailed map.
function LocationSection({ settings, lat, lng }: { settings: SiteSettings; lat: number; lng: number }) {
    const c = settings.content;
    const globe = useRef<GlobeHandle>(null);
    const mapRef = useRef<HTMLDivElement>(null);
    const [focused, setFocused] = useState(false);
    const [showMap, setShowMap] = useState(false);
    const directions = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
    const openInMaps = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;

    useEffect(() => {
        if (showMap)
            gsap.fromTo(
                mapRef.current,
                { clipPath: 'circle(0% at 50% 50%)' },
                { clipPath: 'circle(75% at 50% 50%)', duration: 0.9, ease: 'power3.out' },
            );
    }, [showMap]);

    // Shrink the map back into the marker, then let the globe zoom out.
    const close = () =>
        gsap.to(mapRef.current, {
            clipPath: 'circle(0% at 50% 50%)',
            duration: 0.6,
            ease: 'power3.in',
            onComplete: () => {
                setShowMap(false);
                setFocused(false);
            },
        });

    useEffect(() => {
        if (!showMap) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') close();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [showMap]);

    return (
        <section
            id="lokasi"
            className="relative flex min-h-[100svh] scroll-mt-0 items-center overflow-hidden bg-black px-4 py-20 text-white sm:px-8 md:py-28"
        >
            <div className="relative mx-auto grid w-full max-w-[1400px] items-center gap-10 lg:grid-cols-[1fr_1.1fr]">
                <div>
                    <Tape tone="brand">{c.location_label}</Tape>
                    <h2 data-drift className="poster mt-3 text-[clamp(3.25rem,9vw,9.5rem)]">
                        <Words text={c.location_title} />
                    </h2>
                    <div data-reveal>
                        <p className="mt-5 max-w-[42ch] text-base leading-snug text-white/75 sm:text-lg">{c.location_text}</p>
                        {settings.address && (
                            <p className="mt-6 flex items-start gap-3 border-t border-white/25 pt-4 font-mono text-sm">
                                <MapPin className="mt-0.5 size-4 shrink-0" /> {settings.address}
                            </p>
                        )}
                        <div className="mt-6 flex flex-wrap gap-2">
                            <button
                                type="button"
                                onClick={() => (showMap ? close() : setFocused(true))}
                                disabled={focused && !showMap}
                                className={`${wipe} before:bg-brand inline-flex items-center gap-2 bg-white px-4 py-3 text-sm font-semibold text-black hover:text-white disabled:opacity-60 sm:px-6 sm:text-base`}
                            >
                                <MapPin className="size-4" /> {showMap ? 'Kembali ke globe' : 'Lihat lokasi'}
                            </button>
                            <a
                                href={directions}
                                target="_blank"
                                rel="noreferrer"
                                className={`${wipe} inline-flex items-center gap-2 border border-white/60 px-4 py-3 text-sm font-semibold before:bg-white hover:text-black sm:px-6 sm:text-base`}
                            >
                                <Navigation className="size-4" /> Petunjuk arah
                            </a>
                        </div>
                    </div>
                </div>

                <div data-reveal="zoom" className="relative mx-auto aspect-square w-full max-w-[600px]">
                    <DottedGlobe
                        ref={globe}
                        lat={lat}
                        lng={lng}
                        label={settings.site_name}
                        focused={focused}
                        onMarkerClick={() => setFocused(true)}
                        onFocusComplete={() => setShowMap(true)}
                        className="absolute inset-0 size-full"
                    />

                    {!focused && (
                        <div className="absolute right-0 bottom-0 flex flex-col border border-white/30 bg-black">
                            <button
                                type="button"
                                aria-label="Perbesar"
                                onClick={() => globe.current?.zoomBy(1.5)}
                                className="grid size-10 place-items-center transition-colors hover:bg-white hover:text-black"
                            >
                                <Plus className="size-4" />
                            </button>
                            <button
                                type="button"
                                aria-label="Perkecil"
                                onClick={() => globe.current?.zoomBy(1 / 1.5)}
                                className="grid size-10 place-items-center border-t border-white/30 transition-colors hover:bg-white hover:text-black"
                            >
                                <Minus className="size-4" />
                            </button>
                        </div>
                    )}

                    {showMap && (
                        <div
                            ref={mapRef}
                            className="absolute inset-0 overflow-hidden border border-white/30 bg-neutral-900"
                            style={{ clipPath: 'circle(0% at 50% 50%)' }}
                        >
                            <iframe
                                title={`Lokasi ${settings.site_name}`}
                                src={`https://maps.google.com/maps?q=${lat},${lng}&z=${Number(c.map_zoom) || 16}&output=embed`}
                                className="size-full"
                                loading="lazy"
                                referrerPolicy="no-referrer-when-downgrade"
                            />
                            <div className="absolute inset-x-2 top-2 flex items-center justify-between gap-2">
                                <button
                                    type="button"
                                    onClick={close}
                                    className="inline-flex items-center gap-1.5 bg-black px-3 py-2 text-xs font-semibold transition-colors hover:bg-white hover:text-black"
                                >
                                    <X className="size-3.5" /> Tutup peta
                                </button>
                                <a
                                    href={openInMaps}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="bg-brand inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold transition-colors hover:bg-black"
                                >
                                    Buka di Google Maps <ExternalLink className="size-3.5" />
                                </a>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}

const revealFrom: Record<string, gsap.TweenVars> = {
    up: { y: 40 },
    zoom: { scale: 0.88, y: 30 },
};

export default function Welcome({ services, showcases, testimonials }: { services: Service[]; showcases: Showcase[]; testimonials: Testimonial[] }) {
    const { settings, errors: pageErrors } = usePage<SharedData>().props;
    const c = settings.content;
    const steps = [1, 2, 3].map((n) => ({ title: c[`step${n}_title`], text: c[`step${n}_text`], status: c[`step${n}_status`] }));
    const [sentNota, setSentNota] = useState<number | null>(null);
    // Price 0 means "ask us", which is no price to advertise.
    const prices = services.map((s) => s.price_from).filter((price) => price > 0);
    const cheapest = prices.length ? Math.min(...prices) : null;
    const complaints = useMemo(
        () =>
            c.marquee
                .split(',')
                .map((t) => t.trim())
                .filter(Boolean),
        [c.marquee],
    );
    const tunnelImages = useMemo(() => {
        const all = [
            ...showcases.map((s) => ({ src: s.image_url, title: s.title })),
            { src: settings.scroll_image_url, title: c.scroll_label },
            ...services.map((s) => ({ src: s.image_url, title: s.name })),
        ].filter((img): img is TunnelImage => !!img.src);
        return all.filter((img, i) => all.findIndex((other) => other.src === img.src) === i);
    }, [showcases, services, settings.scroll_image_url, c.scroll_label]);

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
            // Opening sequence, like switching on an old TV: the picture collapses into a bright line, the line opens up
            // into the page with a flicker, then the poster builds itself up.
            gsap.timeline({ defaults: { ease: 'expo.out' } })
                .from('[data-intro-name]', { y: 12, opacity: 0, duration: 0.4 })
                .to('[data-intro-bar]', { scaleX: 1, duration: 0.6, ease: 'power2.inOut' }, 0)
                .to('[data-intro-card]', { scaleY: 0.012, scaleX: 1.5, opacity: 0, duration: 0.24, ease: 'power3.in' })
                .fromTo('[data-intro-line]', { scaleX: 0 }, { scaleX: 1, duration: 0.3 }, '-=0.06')
                .addLabel('open')
                .to('[data-intro-top]', { yPercent: -100, duration: 0.75, ease: 'expo.inOut' }, 'open')
                .to('[data-intro-bottom]', { yPercent: 100, duration: 0.75, ease: 'expo.inOut' }, 'open')
                .to('[data-intro-line]', { opacity: 0, scaleY: 12, duration: 0.3, ease: 'power2.out' }, 'open+=0.12')
                .fromTo(
                    '[data-intro-flash]',
                    { opacity: 0.85 },
                    { keyframes: { opacity: [0.85, 0.2, 0.55, 0] }, duration: 0.55, ease: 'none' },
                    'open+=0.12',
                )
                .addLabel('build', 'open+=0.3')
                .from('[data-hero-line]', { yPercent: 115, skewY: 5, duration: 1, stagger: 0.09 }, 'build')
                .fromTo(
                    '[data-scribble]',
                    { clipPath: 'inset(-50% 100% -50% 0)' },
                    { clipPath: 'inset(-50% 0% -50% 0)', duration: 0.7, ease: 'power2.inOut' },
                    'build+=0.55',
                )
                .from('[data-sticker]', { scale: 2.2, rotation: 16, opacity: 0, duration: 0.42, ease: 'back.out(2.4)' }, 'build+=0.8')
                .from('[data-hero-meta] > *', { y: 24, opacity: 0, duration: 0.7, stagger: 0.08 }, 'build+=0.35')
                .from('[data-crowd]', { yPercent: 45, duration: 1.3 }, 'build+=0.1')
                .from('[data-nav]', { yPercent: -160, duration: 0.8 }, 'build+=0.3')
                .set('[data-intro]', { display: 'none' }, 'open+=0.8');

            // Reading progress along the top edge.
            gsap.to('[data-progress]', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } });

            // While the next section slides over the pinned hero: the text lifts, the crowd sinks, the red dims.
            gsap.timeline({ scrollTrigger: { start: 0, end: () => window.innerHeight, scrub: true }, defaults: { ease: 'none' } })
                .to('[data-hero]', { y: () => -window.innerHeight * 0.14 }, 0)
                .to('[data-crowd]', { y: () => window.innerHeight * 0.12 }, 0)
                .to('[data-hero-dim]', { opacity: 0.6 }, 0);

            // Complaint ribbon: always drifting, sped up by scrolling, reversed when scrolling back up, leaning with the speed.
            const setRibbonX = gsap.quickSetter('[data-marquee-track]', 'xPercent');
            const lean = gsap.quickTo('[data-marquee-track]', 'skewX', { duration: 0.5, ease: 'power3.out' });
            let ribbonX = 0;
            let direction = -1;
            let boost = 0;
            let settle = 0;
            const ribbon = ScrollTrigger.create({
                trigger: '[data-marquee]',
                start: 'top bottom',
                end: 'bottom top',
                onUpdate: (self) => {
                    const velocity = self.getVelocity();
                    direction = self.direction === 1 ? -1 : 1;
                    boost = Math.min(Math.abs(velocity) / 500, 8);
                    lean(gsap.utils.clamp(-9, 9, velocity / -220));
                    clearTimeout(settle);
                    settle = window.setTimeout(() => lean(0), 120);
                },
            });
            const driftRibbon = (_time: number, delta: number) => {
                if (ribbon.progress === 1) return;
                boost *= 0.94;
                // Four identical copies in the track, so wrapping at a quarter of its width is seamless.
                ribbonX = gsap.utils.wrap(-25, 0, ribbonX + direction * (0.012 + boost * 0.012) * (delta / 16));
                setRibbonX(ribbonX);
            };
            gsap.ticker.add(driftRibbon);

            // The statement lights up word by word.
            gsap.fromTo(
                '[data-lit-word]',
                { opacity: 0.13 },
                { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: '[data-lit]', start: 'top 80%', end: 'bottom 62%', scrub: 0.4 } },
            );

            // Label tape gets slapped on.
            gsap.utils.toArray<HTMLElement>('[data-tape]').forEach((el) =>
                gsap.from(el, {
                    scale: 1.9,
                    rotation: '+=7',
                    opacity: 0,
                    duration: 0.45,
                    ease: 'back.out(2.2)',
                    scrollTrigger: { trigger: el, start: 'top 90%', toggleActions: 'play none none reverse' },
                }),
            );

            // Headings: words rise out of their boxes.
            gsap.utils.toArray<HTMLElement>('h2:has([data-word])').forEach((h) =>
                gsap.from(h.querySelectorAll('[data-word]'), {
                    yPercent: 118,
                    duration: 0.95,
                    stagger: 0.05,
                    ease: 'expo.out',
                    scrollTrigger: { trigger: h, start: 'top 90%', toggleActions: 'play none none reverse' },
                }),
            );

            // ...while the biggest ones also slide in from the side, tied to the scroll position.
            gsap.utils
                .toArray<HTMLElement>('[data-drift]')
                .forEach((el) =>
                    gsap.fromTo(
                        el,
                        { x: () => window.innerWidth * 0.07 },
                        { x: 0, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 40%', scrub: 0.5 } },
                    ),
                );

            // Price list rules are drawn across before their row appears.
            gsap.utils.toArray<HTMLElement>('[data-rule]').forEach((el) =>
                gsap.from(el, {
                    scaleX: 0,
                    duration: 1.2,
                    ease: 'expo.out',
                    scrollTrigger: { trigger: el, start: 'top 94%', toggleActions: 'play none none reverse' },
                }),
            );

            // The service slip feeds out of the slot in small steps, the way a receipt printer does.
            gsap.from('[data-ticket]', {
                yPercent: -100,
                duration: 1.5,
                ease: 'steps(30)',
                scrollTrigger: { trigger: '[data-printer]', start: 'top 72%', toggleActions: 'play none none reverse' },
            });

            // data-reveal="up|zoom": plays again in reverse when scrolling back up past it, so the page moves both ways.
            const hidden = (el: Element) => ({ opacity: 0, ...(revealFrom[(el as HTMLElement).dataset.reveal ?? ''] ?? revealFrom.up) });
            gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((el) => gsap.set(el, hidden(el)));
            ScrollTrigger.batch('[data-reveal]', {
                start: 'top 90%',
                onEnter: (els) => gsap.to(els, { y: 0, scale: 1, opacity: 1, duration: 0.9, stagger: 0.07, ease: 'expo.out', overwrite: true }),
                onLeaveBack: (els) => els.forEach((el) => gsap.to(el, { ...hidden(el), duration: 0.4, ease: 'power2.in', overwrite: true })),
            });

            // Web fonts change how headings wrap, which moves everything measured above.
            document.fonts?.ready.then(() => ScrollTrigger.refresh());

            return () => {
                gsap.ticker.remove(driftRibbon);
                clearTimeout(settle);
            };
        });
        return () => mm.revert();
    }, []);

    return (
        <div
            className="bg-paper text-ink selection:bg-brand min-h-screen overflow-x-clip font-sans antialiased selection:text-white"
            style={{ '--brand': settings.primary_color, '--brand-2': settings.secondary_color } as CSSProperties}
        >
            <Head title={`${c.seo_title} | ${settings.site_name}`} />

            <div data-progress aria-hidden className="bg-brand fixed inset-x-0 top-0 z-[60] h-[3px] origin-left scale-x-0 shadow-[0_1px_0_white]" />

            {/* Opening screen, played by the intro timeline; never shown with reduced motion. */}
            <div data-intro aria-hidden className="pointer-events-none fixed inset-0 z-[100] motion-reduce:hidden">
                <div data-intro-flash className="absolute inset-0 bg-white opacity-0" />
                <div data-intro-top className="bg-ink absolute inset-x-0 top-0 h-1/2" />
                <div data-intro-bottom className="bg-ink absolute inset-x-0 bottom-0 h-1/2" />
                {/* Same size and spot as the first paint in app.blade.php, so the hand-over doesn't jump. */}
                <div data-intro-card className="absolute inset-0 grid place-items-center">
                    <div className="relative">
                        <div className="grid size-28 place-items-center bg-white">
                            <Logo settings={settings} className="size-20" />
                        </div>
                        <div className="absolute top-full left-1/2 mt-5 flex w-[90vw] -translate-x-1/2 flex-col items-center gap-3">
                            <p data-intro-name className="poster text-paper text-center text-2xl leading-none">
                                {settings.site_name}
                            </p>
                            <span className="block h-px w-40 bg-white/20">
                                <span data-intro-bar className="block h-full origin-left scale-x-0 bg-white" />
                            </span>
                        </div>
                    </div>
                </div>
                <span
                    data-intro-line
                    className="absolute inset-x-0 top-1/2 block h-[2px] -translate-y-1/2 scale-x-0 bg-white shadow-[0_0_24px_4px_rgb(255_255_255/0.7)]"
                />
            </div>

            <SiteNav settings={settings} />

            {/* The hero stays pinned only for as long as these two sections take to cover it. */}
            <div className="relative">
                <Hero settings={settings} cheapest={cheapest} slides={tunnelImages} />
                <div className="relative z-10">
                    <Marquee items={complaints} />
                    <Statement label={c.scroll_label} text={c.about_text} />
                </div>
            </div>

            <>
                <ContainerScroll
                    titleComponent={
                        <h2 className="poster text-[clamp(2.75rem,7.5vw,8rem)]">
                            <Words text={c.scroll_title} />
                        </h2>
                    }
                >
                    <img
                        src={settings.scroll_image_url}
                        alt={c.scroll_title}
                        loading="lazy"
                        className="h-full w-full object-cover"
                        draggable={false}
                    />
                </ContainerScroll>

                {tunnelImages.length > 0 && (
                    <PerspectiveTunnel images={tunnelImages} label={c.tunnel_label} title={c.tunnel_title} text={c.tunnel_text} />
                )}

                <CoverFlowCarousel
                    id="hasil"
                    className="scroll-mt-0"
                    sectionLabel={c.showcase_label}
                    title={c.showcase_title}
                    items={showcases.map((s) => {
                        const Icon = iconFor(`${s.title} ${s.tag ?? ''}`);
                        return {
                            tag: s.tag,
                            titleLine1: s.title,
                            titleLine2: s.subtitle,
                            desc: s.description,
                            img: s.image_url,
                            icon: <Icon />,
                            ctaText: c.showcase_cta,
                            ctaUrl: '/pesan',
                        };
                    })}
                    onCtaClick={goToForm}
                />

                <BeforeAfter label={c.compare_label} title={c.compare_title} items={showcases.filter((s) => s.image_url && s.before_image_url)} />

                <PriceList settings={settings} services={services} onOrder={orderService} />

                <SignalSteps id="cara-kerja" label={c.steps_label} title={c.steps_title} steps={steps} />

                <Testimonials label={c.testimonials_label} title={c.testimonials_title} items={testimonials} />

                <section id="pesan" className="bg-brand relative scroll-mt-0 px-4 py-20 text-white sm:px-8 md:py-28">
                    <div className="mx-auto grid max-w-[1400px] gap-10 lg:grid-cols-12 lg:gap-8">
                        <div className="lg:sticky lg:top-24 lg:col-span-6 lg:self-start">
                            <Tape>{c.order_label}</Tape>
                            <h2 data-drift className="poster mt-3 text-[clamp(3.25rem,9vw,9.5rem)]">
                                <Words text={c.order_title} />
                            </h2>
                            <div data-reveal>
                                <p className="mt-5 max-w-[40ch] text-base leading-snug sm:text-lg">{c.order_text}</p>
                                <div className="mt-6 space-y-2 border-t border-white/40 pt-4 font-mono text-sm">
                                    {settings.whatsapp && (
                                        <a
                                            href={`https://wa.me/${settings.whatsapp}`}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="flex items-center gap-3 hover:underline"
                                        >
                                            <MessageCircle className="size-4 shrink-0" /> +{settings.whatsapp}
                                        </a>
                                    )}
                                    {settings.address && (
                                        <p className="flex items-start gap-3">
                                            <MapPin className="mt-0.5 size-4 shrink-0" /> {settings.address}
                                        </p>
                                    )}
                                    <Link href={route('track')} className="flex items-center gap-3 hover:underline">
                                        <ClipboardList className="size-4 shrink-0" /> {c.order_track}
                                    </Link>
                                </div>
                            </div>
                        </div>

                        <div data-printer className="lg:col-span-6 xl:col-span-5 xl:col-start-8">
                            <div aria-hidden className="bg-ink relative z-10 h-3 shadow-[0_6px_10px_rgb(0_0_0/0.35)]" />
                            <div className="-mt-1.5 overflow-hidden px-2 sm:px-3">
                                <form data-ticket onSubmit={submit} className="bg-paper text-ink px-5 pt-7 pb-10 sm:px-7" style={tornEdge}>
                                    <div className="border-ink/40 flex items-center justify-between gap-3 border-b border-dashed pb-4">
                                        <div className="flex items-center gap-3">
                                            <Logo settings={settings} className="size-10 shrink-0" />
                                            <span className="poster text-[2rem] leading-none">{c.order_ticket}</span>
                                        </div>
                                        <span className="text-ink/60 font-mono text-xs whitespace-nowrap">
                                            {new Date().toLocaleDateString('id-ID')}
                                        </span>
                                    </div>

                                    {sentNota && (
                                        <p className="bg-ink text-paper mt-4 flex items-start gap-2 px-3 py-2.5 text-sm">
                                            <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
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
                                        className={`${wipe} bg-ink before:bg-brand mt-6 flex w-full items-center justify-between gap-2 px-5 py-4 font-semibold text-white disabled:opacity-60`}
                                    >
                                        {c.order_button}
                                        {processing ? <LoaderCircle className="size-5 animate-spin" /> : <ArrowRight className="size-5" />}
                                    </button>
                                </form>
                            </div>
                        </div>
                    </div>
                </section>

                {settings.latitude !== null && settings.longitude !== null && (
                    <LocationSection settings={settings} lat={settings.latitude} lng={settings.longitude} />
                )}
            </>
        </div>
    );
}
