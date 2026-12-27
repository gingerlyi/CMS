import { BeforeAfter } from '@/components/ui/before-after';
import { Logo, wipe, Wordmark } from '@/components/ui/poster-type';
import { RepairScene } from '@/components/ui/repair-scene';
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
import { Workbench } from '@/components/ui/workbench';
import { rupiah, scrollMotion } from '@/lib/utils';
import { type Service, type SharedData, type Showcase, type SiteSettings, type Testimonial } from '@/types';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
    Fragment,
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
const primaryButton = `${wipe} bg-brand before:bg-white hover:text-ink inline-flex items-center justify-center rounded-full px-6 py-3 text-[15px] font-semibold whitespace-nowrap text-white`;
const outlineButton =
    'inline-flex items-center justify-center rounded-full border border-white/25 px-6 py-3 text-[15px] font-semibold whitespace-nowrap transition-colors duration-300 hover:bg-white hover:text-black';
// The brand red, lifted so it reads on the dark ground.
const accent = 'text-[color-mix(in_srgb,var(--brand)_45%,white)]';
const spec = 'text-[17px] leading-relaxed text-pretty text-white/80';
// Small monospaced labels, like the notes on a technical drawing.
const label = 'font-mono text-[12px] text-white/60';
const ground = '#141414';
// The page's outer columns, so text placed over the full-width opening lines up with the sections below.
const leftEdge = 'left-5 sm:left-8 lg:left-[max(2rem,calc(50vw-620px))]';
const rightEdge = 'right-5 sm:right-8 lg:right-[max(2rem,calc(50vw-620px))]';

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
    const pill = `${wipe} bg-brand before:bg-white hover:text-ink items-center rounded-full font-semibold whitespace-nowrap text-white`;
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
            dark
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

// Readouts over the opening on large screens: the screen size, time on the page,
// and a scale along the bottom whose mark follows the story.
function Hud() {
    const [size, setSize] = useState('');
    const [seconds, setSeconds] = useState(0);
    const mark = useRef<HTMLSpanElement>(null);

    useEffect(() => {
        const onResize = () => setSize(`${window.innerWidth}×${window.innerHeight}`);
        const onScroll = () => {
            const max = (mark.current?.closest('section')?.offsetHeight ?? 0) - window.innerHeight;
            if (mark.current) mark.current.style.left = `${Math.min(1, window.scrollY / Math.max(1, max)) * 100}%`;
        };
        onResize();
        onScroll();
        const timer = window.setInterval(() => setSeconds((s) => s + 1), 1000);
        window.addEventListener('resize', onResize);
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => {
            window.clearInterval(timer);
            window.removeEventListener('resize', onResize);
            window.removeEventListener('scroll', onScroll);
        };
    }, []);
    const time = [seconds / 3600, (seconds % 3600) / 60, seconds % 60].map((n) => String(Math.floor(n)).padStart(2, '0')).join(':');

    return (
        <div aria-hidden className="pointer-events-none absolute inset-5 hidden xl:block">
            <span className={`${label} absolute bottom-3 left-4 tabular-nums`}>{size}</span>
            <span className={`${label} absolute right-4 bottom-3 flex items-center gap-2 tabular-nums`}>
                <span className="bg-brand size-1.5 rounded-full" />
                {time}
            </span>
            <span className="absolute bottom-3 left-1/2 h-3 w-[280px] -translate-x-1/2">
                <span className="absolute inset-x-0 bottom-0 h-2 bg-[repeating-linear-gradient(90deg,rgb(255_255_255/0.3)_0_1px,transparent_1px_7px)]" />
                <span ref={mark} className="bg-brand absolute bottom-0 h-3.5 w-px" />
            </span>
        </div>
    );
}

// Title on the left, a note on the right: every section opens the same way.
function SectionHead({ title, children }: { title: string; children?: ReactNode }) {
    return (
        <div className="grid gap-5 lg:grid-cols-12 lg:items-end lg:gap-8">
            <h2
                className={`display overflow-hidden pb-[0.05em] text-[clamp(min(9vw,2.6rem),7vw,6.5rem)] ${children ? 'lg:col-span-8' : 'lg:col-span-12'}`}
            >
                <span data-reveal className="block">
                    {title}
                </span>
            </h2>
            {children && <p className={`${spec} max-w-[42ch] lg:col-span-4 lg:pb-2`}>{children}</p>}
        </div>
    );
}

// Hidden until the scroll reaches them; the scene's progress fades them in and out.
const later = { opacity: 0, visibility: 'hidden' } as const;

// The opening, one long scroll held on screen: the phone whole, taken apart into its named layers, a close look at the
// board where the fault is, then back together with the screen on. Words come and go beside it as the repair goes on.
function Story({ settings }: { settings: SiteSettings }) {
    const c = settings.content;
    const track = useRef<HTMLElement>(null);
    const stage = useRef<HTMLDivElement>(null);
    const onProgress = useCallback((p: number) => {
        stage.current?.querySelectorAll<HTMLElement>('[data-from]').forEach((el) => {
            const from = Number(el.dataset.from),
                to = Number(el.dataset.to);
            const show = Math.min(1, Math.max(0, Math.min(from <= 0 ? 1 : (p - from) / 0.04, to >= 1 ? 1 : (to - p) / 0.04)));
            el.style.opacity = show.toFixed(3);
            el.style.transform = `translateY(${((1 - show) * 14).toFixed(1)}px)`;
            el.style.visibility = show < 0.01 ? 'hidden' : 'visible';
        });
    }, []);
    // The first sentence opens the page; the rest closes the story.
    const [first, ...rest] = settings.hero_title.match(/[^.?!]+[.?!]*/g)?.map((line) => line.trim()) ?? [settings.hero_title];
    const closing = rest.join(' ') || first;
    // On large screens it is cut at the space nearest its middle, and the phone stands between the halves.
    const [cut = first.length] = [...first.matchAll(/ /g)]
        .map((m) => m.index)
        .sort((a, b) => Math.abs(a - first.length / 2) - Math.abs(b - first.length / 2));
    const words = useRef<HTMLDivElement>(null);
    // A halo in the ground colour keeps the words readable where the drawing's lines pass behind them on large screens.
    // Not text-shadow: each line's shadow would fall on the letters of the line above and dull them.
    const halo = 'lg:[filter:drop-shadow(0_0_6px_#141414)_drop-shadow(0_0_14px_#141414)]';
    const chapter = `absolute bottom-10 max-w-[36ch] short:bottom-5 short:max-w-[46vw] ${halo} ${leftEdge} max-lg:right-5 lg:bottom-16`;

    return (
        <section id="top" ref={track} className="relative h-svh motion-safe:h-[460svh] lg:motion-safe:h-[600svh]">
            <div ref={stage} className="short:min-h-0 sticky top-0 isolate h-svh min-h-[560px] overflow-hidden">
                <RepairScene
                    track={track}
                    words={words}
                    labels
                    ground={ground}
                    logoUrl={settings.logo_url}
                    brand={settings.primary_color}
                    onProgress={onProgress}
                    className="absolute inset-0 -z-10"
                />
                <Hud />
                {/* Keeps the words readable where the parts pass behind them on small screens. Not at either end of the story:
                    the phone is whole there and clear of the words, and this would cut off its lower edge. */}
                <div
                    aria-hidden
                    data-from="0.1"
                    data-to="0.86"
                    style={later}
                    className="short:hidden pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[23rem] bg-gradient-to-t from-[#141414] from-70% to-transparent lg:hidden"
                />

                <h1 className="sr-only">{settings.hero_title}</h1>
                {/* The opening line, risen out of a mask. Never over the phone: beside it here, below it on small screens. */}
                <div
                    aria-hidden
                    data-from="0"
                    data-to="0.1"
                    className="absolute inset-0 hidden items-center px-8 lg:grid lg:grid-cols-[1fr_min(36svh,28vw)_1fr]"
                >
                    {[first.slice(0, cut), first.slice(cut + 1)].map((half, i) => (
                        <div key={i} className={`display overflow-hidden text-[5.4vw] ${i === 0 ? 'text-right' : 'col-start-3'}`}>
                            <span data-hero-line className="inline-block">
                                {half}
                            </span>
                        </div>
                    ))}
                </div>

                <div ref={words} data-from="0" data-to="0.1" className={`${chapter} max-lg:max-w-none`}>
                    <p aria-hidden className="display short:mb-2 short:text-[7.6vw] mb-4 overflow-hidden text-[min(15vw,6rem)] lg:hidden">
                        <span data-hero-line className="block">
                            {first}
                        </span>
                    </p>
                    {settings.hero_subtitle && (
                        <p data-hero-meta className={`${spec} short:text-[15px] short:leading-snug max-w-[36ch]`}>
                            {settings.hero_subtitle}
                        </p>
                    )}
                    <div data-hero-meta className="short:mt-3 mt-6 flex flex-wrap gap-3">
                        <SectionLink to="/pesan" className={primaryButton}>
                            {c.hero_order}
                        </SectionLink>
                        <SectionLink to="/layanan" className={outlineButton}>
                            Lihat harga
                        </SectionLink>
                    </div>
                </div>
                <p data-from="0" data-to="0.08" className={`${label} absolute bottom-16 hidden motion-reduce:hidden lg:block ${rightEdge}`}>
                    Gulir untuk membongkar
                </p>

                <p
                    data-from="0.14"
                    data-to="0.38"
                    style={later}
                    className={`${spec} ${chapter} lg:top-1/2 lg:right-[max(2rem,calc(50vw-620px))] lg:bottom-auto lg:left-auto lg:max-w-[34ch]`}
                >
                    {c.about_text}
                </p>

                <div data-from="0.42" data-to="0.62" style={later} className={chapter}>
                    <h2 className="display text-[clamp(2rem,3.2vw,3rem)]">{c.step2_title}</h2>
                    <p className={`${spec} mt-4`}>{c.step2_text}</p>
                </div>

                <div
                    data-from="0.68"
                    data-to="0.86"
                    style={later}
                    className={`${chapter} lg:top-1/2 lg:right-[max(2rem,calc(50vw-620px))] lg:bottom-auto lg:left-auto lg:max-w-[34ch]`}
                >
                    <h2 className="display text-[clamp(2rem,3.2vw,3rem)]">{c.step3_title}</h2>
                    <p className={`${spec} mt-4`}>{c.step3_text}</p>
                </div>

                <div data-from="0.9" data-to="1" style={later} className={chapter}>
                    <p className="display text-[clamp(min(9vw,2.6rem),6vw,5.5rem)]">{closing}</p>
                    <div className="mt-6 flex flex-wrap gap-3">
                        <SectionLink to="/pesan" className={primaryButton}>
                            {c.hero_order}
                        </SectionLink>
                        <SectionLink to="/layanan" className={outlineButton}>
                            Lihat harga
                        </SectionLink>
                    </div>
                </div>
            </div>
        </section>
    );
}

// The bench where the work happens, with tools the visitor can pick up and move around.
function About({ title, image, brand }: { title: string; image: string; brand: string }) {
    return (
        <section id="tentang" className="scroll-mt-0 overflow-hidden pt-20 pb-16 sm:pb-20 md:pt-32 md:pb-24">
            <h2 className={`${shell} display overflow-hidden px-5 pb-[0.05em] text-[clamp(min(9vw,2.6rem),7vw,6.5rem)] sm:px-8 xl:px-0`}>
                <span data-reveal className="block">
                    {title}
                </span>
            </h2>
            <Workbench brand={brand} photo={image} photoAlt={title} ground={ground} />
        </section>
    );
}

// Jobs that came in broken and went home working: a list beside one large photo, which lights up for the job picked.
// On small screens the photo opens under its own row instead.
function Work({ title, cta, items, onCta }: { title: string; cta: string; items: Showcase[]; onCta: () => void }) {
    const [active, setActive] = useState(0);
    if (items.length === 0) return null;

    return (
        <section id="hasil" className="scroll-mt-0 border-t border-white/10 px-5 py-16 sm:px-8 sm:py-20 md:py-32">
            <div className={shell}>
                <SectionHead title={title} />
                {/* The last row takes the height the photo has over the list, so the rows keep their size. */}
                <div
                    data-stagger
                    className="mt-10 md:mt-14 lg:grid lg:grid-cols-12 lg:gap-x-12"
                    style={{ gridTemplateRows: `repeat(${items.length}, auto) 1fr` }}
                >
                    {items.map((item, i) => {
                        const open = i === active;
                        return (
                            <Fragment key={item.id}>
                                <h3 className="border-t border-white/10 lg:col-span-5 lg:col-start-1" style={{ gridRow: i + 1 }}>
                                    <button
                                        type="button"
                                        aria-expanded={open}
                                        aria-controls={`hasil-${item.id}`}
                                        onMouseEnter={() => window.matchMedia('(min-width: 1024px)').matches && setActive(i)}
                                        onClick={(e) => {
                                            const row = e.currentTarget;
                                            setActive(i);
                                            // The row above closing can pull this one off the screen.
                                            window.setTimeout(() => row.scrollIntoView({ block: 'nearest', behavior: scrollMotion() }), 550);
                                        }}
                                        className={`flex w-full scroll-mt-24 items-center gap-4 py-5 text-left transition-colors duration-300 ${open ? 'text-white' : 'text-white/50 hover:text-white'}`}
                                    >
                                        <span
                                            aria-hidden
                                            className={`size-2 shrink-0 rounded-full transition-all duration-500 ${open ? 'bg-[color-mix(in_srgb,var(--brand)_70%,#ff4050)] shadow-[0_0_14px_3px_var(--brand)]' : 'bg-white/20'}`}
                                        />
                                        <span className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                                            <span className="display text-[clamp(1.5rem,2.3vw,2rem)] leading-tight">{item.title}</span>
                                            {item.subtitle && <span className={`font-mono text-[13px] ${accent}`}>{item.subtitle}</span>}
                                        </span>
                                    </button>
                                </h3>
                                <div
                                    id={`hasil-${item.id}`}
                                    className="lg:sticky lg:top-24 lg:col-span-7 lg:col-start-6 lg:self-start"
                                    style={{ gridRow: `1 / span ${items.length + 1}` }}
                                >
                                    <div
                                        className={`grid transition-[grid-template-rows,opacity,visibility] duration-500 ease-out lg:grid-rows-[1fr] ${open ? 'grid-rows-[1fr]' : 'invisible grid-rows-[0fr] opacity-0'}`}
                                    >
                                        <div className="min-h-0 overflow-hidden">
                                            {item.image_url && (
                                                <img
                                                    src={item.image_url}
                                                    alt={item.title}
                                                    loading="lazy"
                                                    className={`aspect-[16/10] w-full rounded-[6px] object-cover transition-[filter] duration-1000 ease-out ${open ? '' : 'brightness-[0.2] grayscale'}`}
                                                />
                                            )}
                                            {item.description && <p className={`${spec} max-w-[60ch] pt-5 pb-8 lg:pb-0`}>{item.description}</p>}
                                        </div>
                                    </div>
                                </div>
                            </Fragment>
                        );
                    })}
                    <div className="border-t border-white/10 pt-8 lg:col-span-5 lg:col-start-1" style={{ gridRow: items.length + 1 }}>
                        <button type="button" onClick={onCta} className={outlineButton}>
                            {cta}
                        </button>
                    </div>
                </div>
            </div>
        </section>
    );
}

// The services as photos stood side by side like the layers of a film, each named below with where its price starts.
// They start stacked and spread out as the page scrolls. Then the full list, which fills the order form.
// Smaller screens skip the row of photos and show each one in the list instead.
function PriceList({ settings, services, onOrder }: { settings: SiteSettings; services: Service[]; onOrder: (id: number) => void }) {
    const c = settings.content;
    const categories = useMemo(() => ['Semua', ...new Set(services.map((s) => s.category))], [services]);
    const [category, setCategory] = useState('Semua');
    const shown = category === 'Semua' ? services : services.filter((s) => s.category === category);
    const list = useRef<HTMLUListElement>(null);
    const screen = useRef<HTMLDivElement>(null);
    const fan = useRef<HTMLDivElement>(null);
    const layers = services.filter((s) => s.image_url).slice(0, 8);
    const price = (s: Service) => (s.price_from > 0 ? `mulai ${rupiah.format(s.price_from)}` : 'Tanya harga');

    useEffect(() => {
        const mm = gsap.matchMedia();
        mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
            const box = fan.current;
            if (!box || !screen.current) return;
            gsap.timeline({
                scrollTrigger: { trigger: screen.current, start: 'top top', end: '+=120%', scrub: true, pin: true, invalidateOnRefresh: true },
            })
                .fromTo(
                    box.querySelectorAll<HTMLElement>('[data-layer]'),
                    { x: (_i: number, el: HTMLElement) => box.clientWidth / 2 - (el.offsetLeft + el.offsetWidth / 2) },
                    { x: 0, ease: 'none' },
                )
                .fromTo(box.querySelectorAll('[data-layer-name]'), { opacity: 0 }, { opacity: 1, stagger: 0.05, ease: 'none' }, 0.5);
        });
        return () => mm.revert();
    }, [layers.length]);

    const pick = (next: string) => {
        setCategory(next);
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        requestAnimationFrame(() =>
            gsap.fromTo(list.current?.children ?? [], { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.45, stagger: 0.03, ease: 'power2.out' }),
        );
    };

    return (
        <section id="layanan" className="scroll-mt-0 border-t border-white/10 px-5 py-16 sm:px-8 sm:py-20 md:py-32 lg:pt-0">
            {/* Title and photos share one screen, held while the photos spread. */}
            <div ref={screen} className="lg:flex lg:h-svh lg:flex-col lg:justify-center lg:gap-[8svh] lg:pt-16">
                <div className={`${shell} w-full`}>
                    <SectionHead title={c.services_title}>{c.services_text}</SectionHead>
                </div>

                {layers.length > 2 && (
                    <div ref={fan} className="relative hidden justify-center lg:flex">
                        <ul className="flex w-max items-start gap-[2vw]">
                            {layers.map((s) => (
                                <li key={s.id} data-layer className="relative flex w-[9.5vw] max-w-[160px] flex-col items-center text-center">
                                    <button
                                        type="button"
                                        onClick={() => onOrder(s.id)}
                                        aria-label={`Pesan ${s.name}`}
                                        className="group block w-full [transform:perspective(900px)_rotateY(-34deg)_skewY(-6deg)] transition-transform duration-500 hover:[transform:perspective(900px)_rotateY(-12deg)_skewY(-2deg)]"
                                    >
                                        <img
                                            src={s.image_url as string}
                                            alt=""
                                            loading="lazy"
                                            className="aspect-[3/5] w-full object-cover opacity-80 ring-1 ring-white/30 transition-opacity duration-300 group-hover:opacity-100"
                                        />
                                    </button>
                                    <span data-layer-name className="flex flex-col items-center">
                                        <span aria-hidden className="mt-5 h-14 w-px bg-white/25" />
                                        <span className={`mt-2 font-mono text-[12.5px] leading-snug ${accent}`}>{s.name}</span>
                                        <span className={`${label} mt-0.5`}>{price(s)}</span>
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>

            <div className={`${shell} mt-8 lg:mt-12`}>
                <div className="flex gap-2 border-white/10 [scrollbar-width:none] max-lg:-mx-5 max-lg:overflow-x-auto max-lg:px-5 max-lg:pb-4 sm:max-lg:-mx-8 sm:max-lg:px-8 lg:gap-6 lg:border-b lg:pb-3">
                    {categories.map((name) => (
                        <button
                            key={name}
                            type="button"
                            aria-pressed={name === category}
                            onClick={(e) => {
                                pick(name);
                                e.currentTarget.scrollIntoView({ inline: 'center', block: 'nearest', behavior: scrollMotion() });
                            }}
                            className={`shrink-0 whitespace-nowrap transition-colors max-lg:min-h-11 max-lg:rounded-full max-lg:border max-lg:px-4 max-lg:text-[15px] lg:font-mono lg:text-[13px] ${name === category ? 'max-lg:border-white max-lg:bg-white max-lg:text-black lg:text-white' : 'max-lg:border-white/25 max-lg:text-white/85 lg:text-white/55 lg:hover:text-white'}`}
                        >
                            {name}
                        </button>
                    ))}
                </div>

                <ul ref={list} className="divide-y divide-white/10 border-b border-white/10 max-lg:border-t">
                    {shown.map((service) => (
                        <li key={service.id}>
                            <button
                                type="button"
                                onClick={() => onOrder(service.id)}
                                className="group grid w-full grid-cols-[5.25rem_minmax(0,1fr)] gap-x-4 gap-y-1.5 py-4 text-left sm:grid-cols-[5.25rem_minmax(0,1fr)_auto] sm:items-center sm:gap-x-8 lg:grid-cols-[10rem_minmax(0,1fr)_auto] lg:items-baseline lg:py-5"
                            >
                                <span className="row-span-2 aspect-square self-center overflow-hidden rounded-[4px] bg-white/5 sm:row-span-1 lg:hidden">
                                    {service.image_url && <img src={service.image_url} alt="" loading="lazy" className="size-full object-cover" />}
                                </span>
                                <span className={`${label} max-lg:hidden`}>{service.category}</span>
                                <span className="min-w-0 max-sm:self-end">
                                    <span className="block text-lg leading-snug font-semibold decoration-white/40 underline-offset-4 group-hover:underline">
                                        {service.name}
                                    </span>
                                    {service.description && (
                                        <span className="mt-1 line-clamp-2 block text-base leading-snug text-white/70">{service.description}</span>
                                    )}
                                </span>
                                <span className="font-mono text-[13px] whitespace-nowrap tabular-nums sm:text-right">{price(service)}</span>
                            </button>
                        </li>
                    ))}
                    {services.length === 0 && <li className="py-10 text-white/55">Belum ada layanan.</li>}
                </ul>
            </div>
        </section>
    );
}

// Customers' own words. Hidden until the admin has real ones to show.
function Testimonials({ title, items }: { title: string; items: Testimonial[] }) {
    if (items.length === 0) return null;

    return (
        <section id="testimoni" className="scroll-mt-0 border-t border-white/10 px-5 py-16 sm:px-8 sm:py-20 md:py-32">
            <div className={shell}>
                <SectionHead title={title} />
                <ul data-stagger className="mt-10 grid gap-5 md:mt-14 md:grid-cols-2 lg:grid-cols-3">
                    {items.map((t) => (
                        <li key={t.id} className="rounded-[6px] border border-white/10 bg-[#1b1b1b] p-6 sm:p-7">
                            <figure>
                                <blockquote className="text-lg leading-relaxed [overflow-wrap:anywhere]">“{t.quote}”</blockquote>
                                <figcaption className="mt-4 text-[15px] [overflow-wrap:anywhere]">
                                    <span className="font-semibold">{t.name}</span>
                                    {t.device && <span className={`${label} mt-1 block`}>{t.device}</span>}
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
        <section id="lokasi" className="scroll-mt-0 border-t border-white/10 px-5 py-16 sm:px-8 sm:py-20 md:py-32">
            <div className={`${shell} grid gap-10 lg:grid-cols-12 lg:gap-8`}>
                <div className="lg:col-span-4">
                    <h2 className="display overflow-hidden pb-[0.05em] text-[clamp(min(9vw,2.6rem),5vw,4.5rem)]">
                        <span data-reveal className="block">
                            {c.location_title}
                        </span>
                    </h2>
                    <p className={`${spec} mt-5 max-w-[40ch]`}>{c.location_text}</p>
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
                            className={outlineButton}
                        >
                            Buka di Google Maps
                        </a>
                    </div>
                </div>
                <div
                    data-wipe
                    className="relative aspect-[4/3] overflow-hidden rounded-[6px] border border-white/10 bg-[#1b1b1b] sm:aspect-[16/10] lg:col-span-8"
                >
                    {/* Turned dark and grey to sit with the page; the pin and labels stay readable. */}
                    <iframe
                        title={`Lokasi ${settings.site_name}`}
                        src={`https://maps.google.com/maps?q=${lat},${lng}&z=${Number(c.map_zoom) || 16}&output=embed`}
                        className="size-full [filter:grayscale(1)_invert(0.9)_contrast(0.9)]"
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
        <footer className="border-t border-white/10 bg-[#0f0f0f] px-5 pt-14 pb-8 text-white sm:px-8">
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

// text-base or larger on phones: iOS zooms the whole page into any input smaller than 16px.
const input = 'mt-1 w-full border-0 bg-transparent p-0 text-[17px] leading-relaxed text-white outline-none placeholder:text-white/45';

// One box of the order form, which is ruled like the title block in the corner of a technical drawing.
// The whole box is the label, so a click anywhere in it lands in the field.
function Cell({ name, error, className = '', children }: { name: string; error?: string; className?: string; children: ReactNode }) {
    return (
        <label
            className={`block border-t border-white/15 px-5 pt-3.5 pb-3 transition-[background-color,box-shadow] duration-200 focus-within:bg-white/[0.06] focus-within:shadow-[inset_3px_0_0_0_color-mix(in_srgb,var(--brand)_70%,white)] sm:px-6 ${className}`}
        >
            <span className="block text-[14px] text-white/70">{name}</span>
            {children}
            {error && <span className={`mt-1 block text-sm ${accent}`}>{error}</span>}
        </label>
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

            // Below the opening, in the same spirit: titles rise out of a mask, photos open from the bottom like a shutter,
            // lists come in one after another and rules draw across.
            const enter = (trigger: Element) => ({ trigger, start: 'top 85%' });
            gsap.utils
                .toArray<HTMLElement>('main [data-reveal]')
                .forEach((el) => gsap.from(el, { yPercent: 105, duration: 1.1, ease: 'expo.out', scrollTrigger: enter(el.parentElement ?? el) }));
            gsap.utils
                .toArray<HTMLElement>('[data-wipe]')
                .forEach((el) =>
                    gsap.fromTo(
                        el,
                        { clipPath: 'inset(100% 0% 0% 0%)' },
                        { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'expo.inOut', scrollTrigger: enter(el) },
                    ),
                );
            gsap.utils
                .toArray<HTMLElement>('[data-stagger]')
                .forEach((el) =>
                    gsap.from(el.children, { y: 32, opacity: 0, duration: 0.9, stagger: 0.1, ease: 'power3.out', scrollTrigger: enter(el) }),
                );
            gsap.utils
                .toArray<HTMLElement>('[data-rule]')
                .forEach((el) =>
                    gsap.from(el, { scaleX: 0, transformOrigin: 'left center', duration: 1.4, ease: 'expo.inOut', scrollTrigger: enter(el) }),
                );

            // Whatever changes the page's height (fonts, a filtered list, an opened row) moves everything measured above.
            // Left unmeasured, sections further down would never notice they are on screen and stay hidden.
            let timer = 0;
            const observer = new ResizeObserver(() => {
                window.clearTimeout(timer);
                // true: waits for a scroll in progress to finish.
                timer = window.setTimeout(() => ScrollTrigger.refresh(true), 200);
            });
            const main = document.querySelector('main');
            if (main) observer.observe(main);
            return () => {
                window.clearTimeout(timer);
                observer.disconnect();
            };
        });
        return () => mm.revert();
    }, []);

    return (
        <div className="selection:bg-brand min-h-screen overflow-x-clip bg-[#141414] font-sans text-[#ececec] antialiased selection:text-white">
            <Head title={`${c.seo_title} | ${settings.site_name}`} />

            <SiteNav settings={settings} hasWork={showcases.length > 0} />

            <main>
                <Story settings={settings} />
                <About title={c.scroll_title} image={settings.scroll_image_url} brand={settings.primary_color} />
                <Work title={c.showcase_title} cta={c.showcase_cta} items={showcases} onCta={goToForm} />
                <BeforeAfter title={c.compare_title} items={showcases.filter((s) => s.image_url && s.before_image_url)} />
                <PriceList settings={settings} services={services} onOrder={orderService} />
                <Steps id="cara-kerja" title={c.steps_title} steps={steps} />
                <Testimonials title={c.testimonials_title} items={testimonials} />

                <section id="pesan" className="relative scroll-mt-0 border-t border-white/10 px-5 py-16 sm:px-8 sm:py-20 md:py-32">
                    <div className={`${shell} grid gap-8 lg:grid-cols-12`}>
                        <div className="contents lg:sticky lg:top-24 lg:col-span-6 lg:block lg:self-start">
                            <div>
                                <h2 className="display overflow-hidden pb-[0.05em] text-[clamp(min(9vw,2.6rem),6vw,5.5rem)]">
                                    <span data-reveal className="block">
                                        {c.order_title}
                                    </span>
                                </h2>
                                <p className={`${spec} mt-5 max-w-[40ch]`}>{c.order_text}</p>
                            </div>
                            <div className="max-lg:order-1">
                                {/* How else to reach the shop, for anyone who would rather not fill in a form. */}
                                <dl className="grid gap-5 border-white/10 text-[15px] sm:grid-cols-2 lg:mt-8 lg:border-t lg:pt-6">
                                    {settings.whatsapp && (
                                        <div>
                                            <dt className={label}>WhatsApp</dt>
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
                                            <dt className={label}>Alamat</dt>
                                            <dd className="mt-0.5 leading-snug">{settings.address}</dd>
                                        </div>
                                    )}
                                </dl>
                                <Link href={route('track')} className="decoration-brand mt-6 inline-block font-semibold underline underline-offset-4">
                                    {c.order_track}
                                </Link>
                            </div>
                        </div>

                        <form
                            data-wipe
                            onSubmit={submit}
                            className="overflow-hidden rounded-[6px] border border-white/15 bg-[#1b1b1b] [color-scheme:dark] lg:col-span-6"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-5 py-4 sm:px-6">
                                <div className="flex items-center gap-2 sm:gap-3">
                                    <Logo dark settings={settings} className="size-10 shrink-0 sm:size-12" />
                                    <h3 className="display text-[1.4rem] whitespace-nowrap sm:text-[2rem]">{c.order_ticket}</h3>
                                </div>
                                <span className="text-sm whitespace-nowrap text-white/70 tabular-nums sm:text-[15px]">
                                    {new Date().toLocaleDateString('id-ID')}
                                </span>
                            </div>

                            {sentNota && (
                                <p role="status" className="text-ink bg-white px-5 py-4 text-[15px] sm:px-6">
                                    Tercatat dengan nomor nota #{sentNota}. {settings.whatsapp ? 'Membuka WhatsApp…' : 'Kami akan menghubungi Anda.'}{' '}
                                    <Link href={route('track', { nota: sentNota })} className="font-semibold underline underline-offset-4">
                                        Cek status
                                    </Link>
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

                            <Cell name="Layanan" className="relative">
                                <select
                                    className={`${input} cursor-pointer appearance-none pr-8 [&>option]:bg-[#1b1b1b]`}
                                    value={data.service_id}
                                    onChange={(e) => setData('service_id', e.target.value)}
                                >
                                    <option value="">Belum tahu / lainnya</option>
                                    {services.map((s) => (
                                        <option key={s.id} value={s.id}>
                                            {s.name}
                                        </option>
                                    ))}
                                </select>
                                <span
                                    aria-hidden
                                    className="pointer-events-none absolute right-6 bottom-6 size-2.5 rotate-45 border-r-2 border-b-2 border-white/70"
                                />
                            </Cell>
                            <div className="grid sm:grid-cols-2">
                                <Cell name="Nama" error={errors.name}>
                                    <input
                                        className={input}
                                        value={data.name}
                                        onChange={(e) => setData('name', e.target.value)}
                                        required
                                        maxLength={100}
                                        autoComplete="name"
                                    />
                                </Cell>
                                <Cell name="No. HP / WhatsApp" error={errors.phone} className="sm:border-l">
                                    <input
                                        className={input}
                                        type="tel"
                                        value={data.phone}
                                        onChange={(e) => setData('phone', e.target.value)}
                                        required
                                        maxLength={20}
                                        autoComplete="tel"
                                    />
                                </Cell>
                            </div>
                            <Cell name="Merek / tipe alat" error={errors.device}>
                                <input
                                    className={input}
                                    value={data.device}
                                    onChange={(e) => setData('device', e.target.value)}
                                    required
                                    maxLength={100}
                                    placeholder="mis. TV Samsung 43 inci"
                                />
                            </Cell>
                            <Cell name="Keluhan" error={errors.complaint}>
                                <textarea
                                    className={`${input} block resize-y`}
                                    rows={4}
                                    value={data.complaint}
                                    onChange={(e) => setData('complaint', e.target.value)}
                                    required
                                    maxLength={1000}
                                    placeholder="mis. ada suara, tapi gambarnya hilang"
                                />
                            </Cell>

                            {/* Not tied to one field: the page was open too long, too many tries, or the chosen service was just removed. */}
                            {(pageErrors.form || errors.service_id || errors.website) && (
                                <p role="alert" className={`border-t border-white/15 px-5 py-4 text-[15px] font-medium sm:px-6 ${accent}`}>
                                    {pageErrors.form || errors.service_id || errors.website}
                                </p>
                            )}

                            <button
                                disabled={processing}
                                className={`${wipe} bg-brand hover:text-ink focus-visible:text-ink w-full px-5 py-5 text-lg font-semibold text-white before:bg-white focus-visible:outline-none focus-visible:before:scale-y-100 disabled:opacity-60`}
                            >
                                {processing ? 'Mengirim…' : c.order_button}
                            </button>
                        </form>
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
