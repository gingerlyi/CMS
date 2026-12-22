import { CoverFlowCarousel } from '@/components/ui/3-d-coverflow-carousel';
import { BeforeAfter } from '@/components/ui/before-after';
import { DottedGlobe, type GlobeHandle } from '@/components/ui/dotted-globe';
import { field, fieldLabel, Logo, tornEdge, wipe, Wordmark } from '@/components/ui/poster-type';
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
    AirVent,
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
    const pill = `${wipe} bg-brand before:bg-ink items-center rounded-sm font-semibold whitespace-nowrap text-white`;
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
                    <SectionLink to="/" className="min-w-0 rounded-sm pr-2">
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

function Hero({ settings, slides }: { settings: SiteSettings; slides: { src: string; title: string }[] }) {
    const c = settings.content;
    const [slide, setSlide] = useState(0);

    useEffect(() => {
        if (slides.length < 2) return;
        const timer = window.setInterval(() => setSlide((current) => (current + 1) % slides.length), 6000);
        return () => window.clearInterval(timer);
    }, [slides.length]);
    // One sentence per line, so the title breaks where a person would break it.
    const lines = settings.hero_title.match(/[^.?!]+[.?!]*/g)?.map((line) => line.trim()) ?? [settings.hero_title];

    return (
        // Stays pinned while the next sections slide over it. Skipped on very short screens, where it wouldn't fit.
        <section
            id="top"
            className="bg-brand-2 relative isolate flex h-[100svh] min-h-[560px] flex-col overflow-hidden text-white [@media(min-height:560px)]:sticky [@media(min-height:560px)]:top-0"
        >
            {slides.length > 0 && (
                <div data-hero-photo className="pointer-events-none absolute inset-0 -z-10">
                    {slides.map((image, i) => (
                        <img
                            key={image.src}
                            src={image.src}
                            alt=""
                            className={`absolute inset-0 size-full object-cover transition-opacity duration-[1500ms] ${i === slide ? 'opacity-100' : 'opacity-0'}`}
                        />
                    ))}
                    {/* Darkest behind the centred text so it reads on any photo; the edges let the work show through. */}
                    <div className="bg-brand-2/75 absolute inset-0" />
                    <div className="absolute inset-0 bg-[radial-gradient(60%_55%_at_50%_50%,var(--brand-2),transparent)] opacity-80" />
                    <div className="from-brand-2 absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t to-transparent" />
                </div>
            )}
            <div data-hero-dim aria-hidden className="bg-brand-2 pointer-events-none absolute inset-0 z-20 opacity-0" />

            <div
                data-hero
                className="relative z-10 mx-auto flex w-full max-w-[1400px] flex-1 flex-col items-center justify-center px-5 pt-24 pb-14 text-center sm:px-8 lg:px-12"
            >
                <div className="flex max-w-5xl flex-col items-center">
                    <h1 className="poster text-[clamp(2.6rem,6.4vw,6rem)] leading-[0.92]">
                        {lines.map((line, i) => (
                            <span key={i} className="block overflow-hidden pt-[0.04em]">
                                <span data-hero-line className="inline-block">
                                    {line}
                                </span>
                            </span>
                        ))}
                    </h1>

                    {settings.hero_subtitle && (
                        <p data-hero-meta-item className="mt-6 max-w-[54ch] text-base leading-relaxed text-white/70 sm:text-lg">
                            {settings.hero_subtitle}
                        </p>
                    )}

                    <div data-hero-meta-item className="mt-9 flex flex-wrap justify-center gap-3">
                        <SectionLink
                            to="/pesan"
                            className={`${wipe} bg-brand hover:text-ink inline-flex items-center rounded-sm px-7 py-3.5 text-[15px] font-semibold whitespace-nowrap text-white before:bg-white`}
                        >
                            {c.hero_order}
                        </SectionLink>
                        <SectionLink
                            to="/tentang"
                            className="inline-flex items-center rounded-sm border border-white/30 px-7 py-3.5 text-[15px] font-semibold whitespace-nowrap transition-colors duration-300 hover:border-white hover:bg-white/10"
                        >
                            {c.hero_more}
                        </SectionLink>
                    </div>
                </div>
            </div>

            {slides.length > 1 && (
                // What the photo behind shows, and where the slideshow is.
                <div data-hero-meta-item className="relative z-10 flex flex-col items-center gap-2.5 px-5 pb-7">
                    <div className="flex gap-1.5" aria-hidden>
                        {slides.map((image, i) => (
                            <span
                                key={image.src}
                                className={`h-0.5 rounded-full transition-all duration-500 ${i === slide ? 'w-8 bg-white' : 'w-3 bg-white/30'}`}
                            />
                        ))}
                    </div>
                    <p className="truncate text-xs text-white/55">{slides[slide].title}</p>
                </div>
            )}
        </section>
    );
}

// What the shop is about, then the bench itself.
function About({ text, title, image }: { text: string; title: string; image: string }) {
    return (
        <section id="tentang" className="bg-paper text-ink relative scroll-mt-0 px-4 py-20 sm:px-8 md:py-32">
            <div className="mx-auto max-w-[1400px]">
                <p className="max-w-[32ch] text-[clamp(1.75rem,3.6vw,3.25rem)] leading-[1.12] font-medium tracking-[-0.02em] text-balance">{text}</p>
                {image && (
                    <figure className="mt-12 md:mt-20">
                        <img src={image} alt={title} loading="lazy" className="aspect-[4/3] w-full object-cover sm:aspect-[21/9]" />
                        <figcaption className="poster mt-4 text-[clamp(1.5rem,2.6vw,2.25rem)]">{title}</figcaption>
                    </figure>
                )}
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
                <div className="grid gap-5 md:grid-cols-12 md:items-end">
                    <h2 className="poster text-[clamp(2.5rem,5.5vw,5rem)] md:col-span-8">{c.services_title}</h2>
                    <p className="max-w-[40ch] text-[15px] leading-snug text-white/75 md:col-span-4 md:pb-2">{c.services_text}</p>
                </div>

                <div className="-mx-4 mt-8 flex gap-x-6 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 md:mt-12">
                    {categories.map((name) => (
                        <button
                            key={name}
                            type="button"
                            aria-pressed={name === category}
                            onClick={() => pick(name)}
                            className={`shrink-0 border-b-2 pb-1.5 text-[15px] font-medium transition-colors ${name === category ? 'border-white text-white' : 'border-transparent text-white/55 hover:text-white'}`}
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
                            <span aria-hidden className="absolute inset-x-0 top-0 h-px bg-white/30" />
                            <button
                                type="button"
                                onMouseEnter={() => setHovered(service.id)}
                                onClick={() => onOrder(service.id)}
                                className="group before:bg-brand relative isolate grid w-full grid-cols-[1fr_auto] items-end gap-x-4 gap-y-1.5 py-5 text-left before:absolute before:-inset-x-4 before:inset-y-0 before:-z-10 before:origin-bottom before:scale-y-0 before:transition-transform before:duration-300 before:ease-[cubic-bezier(0.16,1,0.3,1)] hover:before:scale-y-100 sm:before:-inset-x-8 md:grid-cols-12 md:items-center md:gap-x-6 md:py-6"
                            >
                                <span className="text-[clamp(1.3rem,2.2vw,1.75rem)] leading-tight font-semibold md:col-span-4">{service.name}</span>
                                <span className="text-[14px] leading-snug text-white/70 transition-colors group-hover:text-white max-md:order-3 max-md:col-span-2 md:col-span-5 md:text-[15px]">
                                    {service.description}
                                </span>
                                <span className="text-right tabular-nums max-md:order-2 md:col-span-2">
                                    {service.price_from > 0 && <span className="block text-xs text-white/60 group-hover:text-white/80">Mulai</span>}
                                    <span className="block text-base font-semibold whitespace-nowrap sm:text-lg">
                                        {service.price_from > 0 ? rupiah.format(service.price_from) : 'Tanya harga'}
                                    </span>
                                </span>
                                <span className="hidden justify-end text-sm font-semibold opacity-0 transition-opacity group-hover:opacity-100 md:flex">
                                    Pesan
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
function Testimonials({ title, items }: { title: string; items: Testimonial[] }) {
    if (items.length === 0) return null;

    return (
        <section id="testimoni" className="bg-brand-2 relative scroll-mt-0 px-4 py-20 text-white sm:px-8 md:py-28">
            <div className="mx-auto max-w-[1400px]">
                <h2 className="poster text-[clamp(2.5rem,5.5vw,5rem)]">{title}</h2>
                <ul className="mt-10 columns-1 gap-5 md:mt-14 md:columns-2 xl:columns-3">
                    {items.map((t, i) => (
                        <li key={t.id} className="mb-5 break-inside-avoid">
                            <figure
                                className={`bg-paper text-ink px-5 pt-6 pb-10 sm:px-7 ${i % 2 ? 'rotate-[0.6deg]' : '-rotate-[0.6deg]'}`}
                                style={tornEdge}
                            >
                                <blockquote className="text-lg leading-snug font-medium [overflow-wrap:anywhere] sm:text-xl">{t.quote}</blockquote>
                                <figcaption className="border-ink/40 mt-5 border-t border-dashed pt-3 [overflow-wrap:anywhere]">
                                    <span className="poster block text-[1.6rem]">{t.name}</span>
                                    {t.device && <span className="text-ink/60 mt-1 block text-sm">{t.device}</span>}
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
        <section id="lokasi" className="bg-brand-2 relative scroll-mt-0 overflow-hidden px-4 py-20 text-white sm:px-8 md:py-28">
            <div className="relative mx-auto grid w-full max-w-[1400px] items-center gap-10 lg:grid-cols-[1fr_1.1fr]">
                <div>
                    <h2 className="poster text-[clamp(2.5rem,5.5vw,5rem)]">{c.location_title}</h2>
                    <div>
                        <p className="mt-5 max-w-[42ch] text-base leading-snug text-white/75 sm:text-lg">{c.location_text}</p>
                        {settings.address && (
                            <p className="mt-6 flex items-start gap-3 border-t border-white/25 pt-4 text-[15px]">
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

                <div className="relative mx-auto aspect-square w-full max-w-[600px]">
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
                        <div className="bg-brand-2 absolute right-0 bottom-0 flex flex-col border border-white/30">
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

export default function Welcome({ services, showcases, testimonials }: { services: Service[]; showcases: Showcase[]; testimonials: Testimonial[] }) {
    const { settings, errors: pageErrors } = usePage<SharedData>().props;
    const c = settings.content;
    const steps = [1, 2, 3].map((n) => ({ title: c[`step${n}_title`], text: c[`step${n}_text`] }));
    const [sentNota, setSentNota] = useState<number | null>(null);
    // Every photo of the work there is, for the hero slideshow.
    const slides = useMemo(() => {
        const all = [
            ...showcases.map((s) => ({ src: s.image_url, title: s.title })),
            { src: settings.scroll_image_url, title: c.scroll_title },
            ...services.map((s) => ({ src: s.image_url, title: s.name })),
        ].filter((img): img is { src: string; title: string } => !!img.src);
        return all.filter((img, i) => all.findIndex((other) => other.src === img.src) === i);
    }, [showcases, services, settings.scroll_image_url, c.scroll_title]);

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
            // The hero builds itself up as the page opens: photo fades in, lines rise, then the rest and the bar.
            gsap.timeline({ defaults: { ease: 'expo.out' } })
                .from('[data-hero-photo]', { scale: 1.08, opacity: 0, duration: 1.6, ease: 'power2.out' }, 0)
                .from('[data-hero-line]', { yPercent: 110, duration: 1, stagger: 0.1 }, 0.1)
                .from('[data-hero-meta-item]', { y: 18, opacity: 0, duration: 0.8, stagger: 0.08 }, 0.4)
                .from('[data-nav]', { yPercent: -160, duration: 0.8 }, 0.4);

            // While the next section slides over the pinned hero: the text lifts and the picture dims.
            gsap.timeline({ scrollTrigger: { start: 0, end: () => window.innerHeight, scrub: true }, defaults: { ease: 'none' } })
                .to('[data-hero]', { y: () => -window.innerHeight * 0.14 }, 0)
                .to('[data-hero-dim]', { opacity: 0.6 }, 0);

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
        <div
            className="bg-paper text-ink selection:bg-brand min-h-screen overflow-x-clip font-sans antialiased selection:text-white"
            style={{ '--brand': settings.primary_color, '--brand-2': settings.secondary_color } as CSSProperties}
        >
            <Head title={`${c.seo_title} | ${settings.site_name}`} />

            <SiteNav settings={settings} />

            {/* The hero stays pinned only for as long as the next section takes to cover it. */}
            <div className="relative">
                <Hero settings={settings} slides={slides} />
                <div className="relative z-10">
                    <About text={c.about_text} title={c.scroll_title} image={settings.scroll_image_url} />
                </div>
            </div>

            <>
                <CoverFlowCarousel
                    id="hasil"
                    className="scroll-mt-0"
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

                <BeforeAfter title={c.compare_title} items={showcases.filter((s) => s.image_url && s.before_image_url)} />

                <PriceList settings={settings} services={services} onOrder={orderService} />

                <Steps id="cara-kerja" title={c.steps_title} steps={steps} />

                <Testimonials title={c.testimonials_title} items={testimonials} />

                <section id="pesan" className="text-ink relative scroll-mt-0 bg-white px-4 py-20 sm:px-8 md:py-28">
                    <div className="mx-auto grid max-w-[1400px] gap-10 lg:grid-cols-12 lg:gap-8">
                        <div className="lg:sticky lg:top-24 lg:col-span-6 lg:self-start">
                            <h2 className="poster text-[clamp(2.5rem,5.5vw,5rem)]">{c.order_title}</h2>
                            <div>
                                <p className="text-ink/75 mt-5 max-w-[40ch] text-base leading-snug sm:text-lg">{c.order_text}</p>
                                <div className="border-ink/15 mt-6 space-y-2.5 border-t pt-4 text-[15px]">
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
                                        className={`${wipe} bg-brand before:bg-ink mt-6 flex w-full items-center justify-center gap-2 rounded-sm px-5 py-4 font-semibold text-white disabled:opacity-60`}
                                    >
                                        {processing && <LoaderCircle className="size-5 animate-spin" />}
                                        {c.order_button}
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
