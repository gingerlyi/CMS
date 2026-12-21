import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import { useImagePick } from '@/lib/shrink-image';
import { scrollMotion } from '@/lib/utils';
import { type BreadcrumbItem, type SharedData } from '@/types';
import { Transition } from '@headlessui/react';
import { Head, useForm, usePage } from '@inertiajs/react';
import { ArrowUpRight, Wrench } from 'lucide-react';
import { FormEventHandler, useMemo, type ReactNode } from 'react';

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Tampilan Situs', href: '/admin/settings' }];

const textareaClass =
    'border-input focus-visible:ring-ring/50 min-h-20 w-full rounded-md border bg-transparent px-3 py-2 text-base outline-none focus-visible:ring-[3px] md:text-sm';

// In the order they appear on the landing page; the numbers on the form and the jump list come from this.
const sections = [
    ['identitas', 'Identitas & kontak'],
    ['hero', 'Hero'],
    ['pita', 'Pita keluhan'],
    ['kenali', 'Kenali kami'],
    ['lorong', 'Lorong foto 3D'],
    ['hasil', 'Hasil kerja'],
    ['sebelum-sesudah', 'Sebelum dan sesudah'],
    ['harga', 'Daftar harga'],
    ['cara-kerja', 'Cara kerja'],
    ['testimoni', 'Testimoni'],
    ['pesan', 'Form pesan'],
    ['lokasi', 'Lokasi'],
    ['cek-nota', 'Halaman cek nota'],
    ['google', 'Google dan link dibagikan'],
] as const;
type SectionId = (typeof sections)[number][0];

// Sections that are only texts. [key, label, multiline]
const textSections: Partial<Record<SectionId, { description?: string; fields: [string, string, boolean?][] }>> = {
    pita: {
        description: 'Keluhan yang sering masuk, berjalan di bawah hero mengikuti scroll. Pisahkan dengan koma.',
        fields: [['marquee', 'Isi pita', true]],
    },
    lorong: {
        description: 'Foto diambil otomatis dari Galeri Hasil, gambar "Kenali kami", dan foto layanan.',
        fields: [
            ['tunnel_label', 'Label kecil'],
            ['tunnel_title', 'Judul'],
            ['tunnel_text', 'Keterangan', true],
        ],
    },
    hasil: {
        description: 'Isi kartunya diatur di menu Galeri Hasil.',
        fields: [
            ['showcase_label', 'Label kecil'],
            ['showcase_title', 'Judul'],
            ['showcase_cta', 'Tulisan tombol di kartu'],
        ],
    },
    'sebelum-sesudah': {
        description: 'Muncul kalau ada hasil kerja di Galeri Hasil yang punya foto sebelum diservis.',
        fields: [
            ['compare_label', 'Label kecil'],
            ['compare_title', 'Judul'],
        ],
    },
    harga: {
        description: 'Baris harganya diatur di menu Layanan.',
        fields: [
            ['services_label', 'Label kecil'],
            ['services_title', 'Judul'],
            ['services_text', 'Catatan di samping judul', true],
        ],
    },
    'cara-kerja': {
        description: 'Status adalah tulisan kecil di pojok kanan atas yang berganti mengikuti garis sinyal.',
        fields: [
            ['steps_label', 'Label kecil'],
            ['steps_title', 'Judul'],
            ['step1_title', 'Langkah 1: judul'],
            ['step1_text', 'Langkah 1: keterangan', true],
            ['step1_status', 'Langkah 1: status'],
            ['step2_title', 'Langkah 2: judul'],
            ['step2_text', 'Langkah 2: keterangan', true],
            ['step2_status', 'Langkah 2: status'],
            ['step3_title', 'Langkah 3: judul'],
            ['step3_text', 'Langkah 3: keterangan', true],
            ['step3_status', 'Langkah 3: status'],
        ],
    },
    testimoni: {
        description: 'Isinya diatur di menu Testimoni. Bagian ini tersembunyi sampai ada isinya.',
        fields: [
            ['testimonials_label', 'Label kecil'],
            ['testimonials_title', 'Judul'],
        ],
    },
    'cek-nota': {
        description: 'Halaman tempat pelanggan melihat status servisnya, di alamat /cek.',
        fields: [
            ['track_label', 'Label kecil'],
            ['track_title', 'Judul'],
            ['track_text', 'Keterangan', true],
            ['track_baru', 'Pesan saat status Baru', true],
            ['track_diproses', 'Pesan saat status Diproses', true],
            ['track_selesai', 'Pesan saat status Selesai', true],
            ['track_batal', 'Pesan saat status Batal', true],
        ],
    },
    google: {
        description:
            'Tidak terlihat di halaman, tapi tampil di hasil pencarian Google dan saat link dibagikan di WhatsApp. Sebutkan nama kota agar lebih mudah ditemukan.',
        fields: [
            ['seo_title', 'Judul (nama usaha ditambahkan otomatis di belakangnya)'],
            ['seo_text', 'Keterangan', true],
        ],
    },
    pesan: {
        fields: [
            ['order_label', 'Label kecil'],
            ['order_title', 'Judul'],
            ['order_text', 'Keterangan', true],
            ['order_ticket', 'Judul nota'],
            ['order_button', 'Tulisan tombol kirim'],
            ['order_track', 'Tulisan link cek status'],
        ],
    },
};

// Pulls "lat, lng" out of a pasted Google Maps URL; plain coordinates pass through unchanged.
// The place pin (!3d…!4d…) wins over the viewport centre (@lat,lng).
function coordsFromText(text: string) {
    const m =
        text.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) ??
        text.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) ??
        text.match(/[?&](?:q|query|ll|destination)=(-?\d+\.\d+)(?:,|%2C)\s*(-?\d+\.\d+)/);
    return m ? `${m[1]}, ${m[2]}` : text;
}

function Group({ id, description, children }: { id: SectionId; description?: string; children: ReactNode }) {
    const index = sections.findIndex(([key]) => key === id);

    return (
        <section id={id} className="bg-card scroll-mt-16 border">
            <header className="flex items-baseline gap-3 border-b px-4 py-3 md:px-5">
                <span className="text-muted-foreground font-mono text-xs tabular-nums">{String(index + 1).padStart(2, '0')}</span>
                <div className="min-w-0">
                    <h2 className="poster text-[1.75rem]">{sections[index][1]}</h2>
                    {description && <p className="text-muted-foreground mt-1 text-sm leading-snug">{description}</p>}
                </div>
            </header>
            <div className="space-y-4 p-4 md:p-5">{children}</div>
        </section>
    );
}

export default function SiteSettings() {
    const { settings } = usePage<SharedData>().props;
    const { data, setData, post, transform, processing, errors, recentlySuccessful } = useForm({
        site_name: settings.site_name,
        whatsapp: settings.whatsapp ?? '',
        address: settings.address ?? '',
        hero_title: settings.hero_title,
        hero_subtitle: settings.hero_subtitle ?? '',
        primary_color: settings.primary_color,
        secondary_color: settings.secondary_color,
        content: settings.content,
        // "lat, lng" as copied from Google Maps; split into latitude/longitude on submit.
        coords: settings.latitude !== null ? `${settings.latitude}, ${settings.longitude}` : '',
        logo: null as File | null,
        scroll_image: null as File | null,
    });
    const { shrinking, pick } = useImagePick();
    const fieldErrors = errors as Record<string, string>;
    const [lat, lng] = data.coords.split(',').map((v) => v.trim());
    const validCoords =
        Math.abs(Number(lat)) <= 90 &&
        Math.abs(Number(lng)) <= 180 &&
        lat !== '' &&
        lng !== undefined &&
        lng !== '' &&
        !isNaN(Number(lat)) &&
        !isNaN(Number(lng));

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        transform(({ coords, ...d }) => ({ ...d, latitude: coords.trim() ? lat : null, longitude: coords.trim() ? (lng ?? '') : null }));
        post(route('admin.settings.update'), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => setData((d) => ({ ...d, logo: null, scroll_image: null })),
        });
    };

    const setContent = (key: string, value: string) => setData('content', { ...data.content, [key]: value });
    const logoPreview = useMemo(() => (data.logo ? URL.createObjectURL(data.logo) : settings.logo_url), [data.logo, settings.logo_url]);
    const scrollPreview = useMemo(
        () => (data.scroll_image ? URL.createObjectURL(data.scroll_image) : settings.scroll_image_url),
        [data.scroll_image, settings.scroll_image_url],
    );

    const text = (key: 'site_name' | 'whatsapp' | 'address' | 'hero_title', label: string, hint?: string) => (
        <div className="grid gap-2">
            <Label htmlFor={key}>{label}</Label>
            <Input id={key} value={data[key]} onChange={(e) => setData(key, e.target.value)} />
            {hint && <p className="text-muted-foreground text-xs">{hint}</p>}
            <InputError message={errors[key]} />
        </div>
    );

    const contentField = (key: string, label: string, multiline?: boolean) => (
        <div key={key} className="grid gap-2">
            <Label htmlFor={key}>{label}</Label>
            {multiline ? (
                <textarea id={key} className={textareaClass} value={data.content[key] ?? ''} onChange={(e) => setContent(key, e.target.value)} />
            ) : (
                <Input id={key} value={data.content[key] ?? ''} onChange={(e) => setContent(key, e.target.value)} />
            )}
            <InputError message={fieldErrors[`content.${key}`]} />
        </div>
    );

    const textSection = (id: SectionId) => (
        <Group key={id} id={id} description={textSections[id]?.description}>
            {textSections[id]?.fields.map(([key, label, multiline]) => contentField(key, label, multiline))}
        </Group>
    );

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Tampilan Situs" />
            <form onSubmit={submit} className="mx-auto w-full max-w-[1400px] p-4 pb-24 md:p-8 lg:pb-8">
                <Heading
                    title="Tampilan Situs"
                    description="Semua teks, gambar, dan warna di website. Kosongkan kolom teks untuk kembali ke teks bawaan."
                />

                <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
                    <div className="max-w-3xl space-y-4">
                        <Group id="identitas">
                            <div className="grid gap-2">
                                <Label htmlFor="logo">Logo</Label>
                                {/* The logo never shows above 96px, so 256 is plenty even on sharp screens. */}
                                <Input id="logo" type="file" accept="image/*" onChange={pick((logo) => setData((d) => ({ ...d, logo })), 256)} />
                                <InputError message={errors.logo} />
                            </div>
                            {text('site_name', 'Nama usaha')}
                            <div className="grid grid-cols-2 gap-4">
                                {(['primary_color', 'secondary_color'] as const).map((key) => (
                                    <div key={key} className="grid gap-2">
                                        <Label htmlFor={key}>{key === 'primary_color' ? 'Warna utama' : 'Warna kedua'}</Label>
                                        <div className="flex items-center gap-2">
                                            <input
                                                id={key}
                                                type="color"
                                                value={data[key]}
                                                onChange={(e) => setData(key, e.target.value)}
                                                className="border-input h-10 w-12 shrink-0 cursor-pointer border bg-transparent"
                                            />
                                            <Input
                                                value={data[key]}
                                                onChange={(e) => setData(key, e.target.value)}
                                                className="font-mono"
                                                aria-label={key === 'primary_color' ? 'Kode warna utama' : 'Kode warna kedua'}
                                            />
                                        </div>
                                        <InputError message={errors[key]} />
                                    </div>
                                ))}
                            </div>
                            {text('whatsapp', 'Nomor WhatsApp', 'Pesanan pelanggan dikirim ke nomor ini. Boleh ditulis 0812… atau 62812…')}
                            {text('address', 'Alamat')}
                        </Group>

                        <Group id="hero" description="Bagian paling atas, dengan kerumunan orang.">
                            {text('hero_title', 'Judul', 'Tiap kalimat tampil di barisnya sendiri. Paling pas dua kalimat pendek.')}
                            <div className="grid gap-2">
                                <Label htmlFor="hero_subtitle">Subjudul</Label>
                                <textarea
                                    id="hero_subtitle"
                                    className={textareaClass}
                                    value={data.hero_subtitle}
                                    onChange={(e) => setData('hero_subtitle', e.target.value)}
                                />
                                <InputError message={errors.hero_subtitle} />
                            </div>
                            <div className="grid gap-4 sm:grid-cols-2">
                                {contentField('hero_order', 'Tombol pesan')}
                                {contentField('hero_more', 'Tombol yang membuat kerumunan menoleh')}
                            </div>
                            {contentField('hero_price', 'Tulisan stiker harga (angkanya otomatis)')}
                        </Group>

                        {textSection('pita')}

                        <Group
                            id="kenali"
                            description="Kalimat yang menyala per kata saat digulir, lalu gambar yang berdiri dan berubah berwarna. Gambar lebar paling pas."
                        >
                            {contentField('scroll_label', 'Label kecil')}
                            {contentField('about_text', 'Kalimat besar', true)}
                            {contentField('scroll_title', 'Judul di atas gambar')}
                            <div className="grid gap-2">
                                <Label htmlFor="scroll_image">Gambar</Label>
                                <img src={scrollPreview} alt="" className="aspect-video w-full border object-cover" />
                                <Input
                                    id="scroll_image"
                                    type="file"
                                    accept="image/*"
                                    onChange={pick((scroll_image) => setData((d) => ({ ...d, scroll_image })))}
                                />
                                <InputError message={errors.scroll_image} />
                            </div>
                        </Group>

                        {textSection('lorong')}
                        {textSection('hasil')}
                        {textSection('sebelum-sesudah')}
                        {textSection('harga')}
                        {textSection('cara-kerja')}
                        {textSection('testimoni')}
                        {textSection('pesan')}

                        <Group
                            id="lokasi"
                            description="Titik merah di globe dan peta detailnya. Kosongkan koordinat untuk menyembunyikan bagian ini."
                        >
                            <div className="grid gap-2">
                                <Label htmlFor="coords">Koordinat atau link Google Maps</Label>
                                <Input
                                    id="coords"
                                    value={data.coords}
                                    onChange={(e) => setData('coords', coordsFromText(e.target.value))}
                                    placeholder="-6.1753924, 106.8271528"
                                    className="font-mono"
                                />
                                <p className="text-muted-foreground text-xs leading-snug">
                                    Cara 1: di Google Maps klik kanan titik bengkel, klik angka koordinat paling atas, lalu tempel di sini. Cara 2:
                                    buka tempatnya di Google Maps, salin link dari address bar browser dan tempel; koordinatnya diambil otomatis.
                                    (Link pendek maps.app.goo.gl dari tombol Bagikan belum bisa dibaca.)
                                </p>
                                <InputError message={fieldErrors.latitude ?? fieldErrors.longitude} />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="map_zoom">Zoom peta detail</Label>
                                <select
                                    id="map_zoom"
                                    value={data.content.map_zoom}
                                    onChange={(e) => setContent('map_zoom', e.target.value)}
                                    className="border-input dark:bg-card h-10 border bg-transparent px-3 text-sm"
                                >
                                    {[
                                        [12, 'Kota'],
                                        [14, 'Kecamatan'],
                                        [16, 'Jalan (disarankan)'],
                                        [17, 'Gang'],
                                        [18, 'Bangunan'],
                                        [19, 'Sangat dekat'],
                                    ].map(([z, name]) => (
                                        <option key={z} value={z}>
                                            {z}: {name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            {validCoords ? (
                                <div className="grid gap-2">
                                    <span className="text-muted-foreground font-mono text-[11px] tracking-[0.1em] uppercase">Pratinjau peta</span>
                                    <iframe
                                        title="Pratinjau lokasi"
                                        src={`https://maps.google.com/maps?q=${lat},${lng}&z=${data.content.map_zoom}&output=embed`}
                                        className="aspect-video w-full border"
                                        loading="lazy"
                                    />
                                </div>
                            ) : (
                                data.coords.trim() && <p className="text-destructive text-xs">Format belum benar. Contoh: -6.1753924, 106.8271528</p>
                            )}
                            {contentField('location_label', 'Label kecil')}
                            {contentField('location_title', 'Judul')}
                            {contentField('location_text', 'Keterangan', true)}
                        </Group>

                        {textSection('cek-nota')}
                        {textSection('google')}
                    </div>

                    <aside className="space-y-4 lg:sticky lg:top-16">
                        {/* Always in reach: a bar along the bottom on phones, the top of this column on desktop. */}
                        <div className="bg-card z-30 flex items-center gap-3 border p-3 max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:border-x-0 max-lg:border-b-0">
                            <Button disabled={processing || shrinking} className="flex-1">
                                Simpan semua
                            </Button>
                            <Transition
                                show={recentlySuccessful}
                                enter="transition ease-in-out"
                                enterFrom="opacity-0"
                                leave="transition ease-in-out"
                                leaveTo="opacity-0"
                            >
                                <p className="font-mono text-xs">Tersimpan</p>
                            </Transition>
                            {Object.keys(errors).length > 0 && <p className="text-destructive text-xs leading-tight">Ada isian yang belum benar.</p>}
                        </div>

                        <nav aria-label="Bagian formulir" className="bg-card hidden divide-y border lg:block">
                            {sections.map(([id, title], i) => (
                                <a
                                    key={id}
                                    href={`#${id}`}
                                    onClick={(e) => {
                                        e.preventDefault();
                                        document.getElementById(id)?.scrollIntoView({ behavior: scrollMotion() });
                                    }}
                                    className="hover:bg-accent flex items-baseline gap-2.5 px-3 py-1.5 text-[13px] transition-colors"
                                >
                                    <span className="text-muted-foreground font-mono text-[11px] tabular-nums">{String(i + 1).padStart(2, '0')}</span>
                                    {title}
                                </a>
                            ))}
                        </nav>

                        {/* Stays true to the real hero as the fields change. */}
                        <div className="hidden lg:block">
                            <span className="text-muted-foreground font-mono text-[11px] tracking-[0.1em] uppercase">Pratinjau hero</span>
                            <div className="mt-2 overflow-hidden border text-white" style={{ background: data.primary_color }}>
                                <div className="bg-paper border-ink flex items-center gap-2 border-b px-2.5 py-1.5">
                                    <span className="size-7 shrink-0">
                                        {logoPreview ? (
                                            <img src={logoPreview} alt="" className="size-full object-contain" />
                                        ) : (
                                            <span className="grid size-full place-items-center text-white" style={{ background: data.primary_color }}>
                                                <Wrench className="size-4" />
                                            </span>
                                        )}
                                    </span>
                                    <span className="poster truncate text-lg leading-none" style={{ color: data.secondary_color }}>
                                        {data.site_name}
                                    </span>
                                </div>
                                <div className="p-3">
                                    <p className="poster text-[2rem]">{data.hero_title}</p>
                                    <p className="mt-2 text-[13px] leading-snug">{data.hero_subtitle}</p>
                                    <span
                                        className="mt-3 inline-block bg-white px-3 py-1.5 text-[13px] font-semibold"
                                        style={{ color: data.primary_color }}
                                    >
                                        {data.content.hero_order}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <a
                            href="/"
                            target="_blank"
                            rel="noreferrer"
                            className="text-muted-foreground hover:text-foreground hidden items-center gap-1.5 text-sm transition-colors lg:flex"
                        >
                            Lihat hasilnya di website <ArrowUpRight className="size-4" />
                        </a>
                    </aside>
                </div>
            </form>
        </AppLayout>
    );
}
