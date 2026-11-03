import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import { statusColors, statusLabels } from '@/lib/order-status';
import { rupiah } from '@/lib/utils';
import { type BreadcrumbItem, type Order, type OrderStatus, type SharedData } from '@/types';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { MessageCircle, Pencil, Plus, Printer, Search, Trash2 } from 'lucide-react';
import { useEffect, useState, type FormEventHandler } from 'react';

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Pesanan', href: '/admin/orders' }];
const statuses = Object.keys(statusLabels) as OrderStatus[];
const columns = 'lg:grid-cols-[5.5rem_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.6fr)_9.75rem]';
const received = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const textareaClass =
    'border-input focus-visible:ring-ring/50 min-h-20 w-full rounded-md border bg-transparent px-3 py-2 text-base outline-none focus-visible:ring-[3px] md:text-sm';
const selectClass = 'border-input dark:bg-card h-10 w-full border bg-transparent px-3 text-sm';

const blank = {
    service_id: '',
    name: '',
    phone: '',
    device: '',
    complaint: '',
    status: 'baru' as OrderStatus,
    final_cost: '',
    notes: '',
};

type Paginated<T> = { data: T[]; links: { url: string | null; label: string; active: boolean }[] };
type Props = {
    orders: Paginated<Order>;
    status: OrderStatus | null;
    search: string;
    counts: Partial<Record<OrderStatus, number>>;
    services: { id: number; name: string }[];
};

export default function Orders({ orders, status, search, counts, services }: Props) {
    const { settings } = usePage<SharedData>().props;
    const [query, setQuery] = useState(search);
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState<Order | null>(null);
    const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm(blank);
    const total = statuses.reduce((sum, s) => sum + (counts[s] ?? 0), 0);
    const listUrl = (s: OrderStatus | null, q: string) => route('admin.orders.index', { ...(s && { status: s }), ...(q && { q }) });

    useEffect(() => {
        if (query.trim() === search) return;
        const timer = setTimeout(
            () => router.get(listUrl(status, query.trim()), {}, { preserveState: true, preserveScroll: true, replace: true }),
            300,
        );
        return () => clearTimeout(timer);
    }, [query, search, status]);

    const update = (order: Order, status: string) => router.put(route('admin.orders.update', order.id), { status }, { preserveScroll: true });
    const destroy = (order: Order) => {
        if (confirm(`Hapus pesanan #${order.id}?`)) router.delete(route('admin.orders.destroy', order.id), { preserveScroll: true });
    };

    const openForm = (order: Order | null) => {
        clearErrors();
        setEditing(order);
        setData(
            order
                ? {
                      service_id: String(order.service?.id ?? ''),
                      name: order.name,
                      phone: order.phone,
                      device: order.device,
                      complaint: order.complaint,
                      status: order.status,
                      final_cost: order.final_cost === null ? '' : String(order.final_cost),
                      notes: order.notes ?? '',
                  }
                : blank,
        );
        setOpen(true);
    };

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        const options = {
            preserveScroll: true,
            onSuccess: () => {
                setOpen(false);
                reset();
            },
        };
        if (editing) put(route('admin.orders.update', editing.id), options);
        else post(route('admin.orders.store'), options);
    };

    const chatText = (order: Order) =>
        `Halo ${order.name}, ini dari ${settings.site_name}. Nomor nota servis Anda #${order.id}. Statusnya bisa dicek di ${route('track', { nota: order.id })}`;

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Pesanan" />
            <div className="mx-auto w-full max-w-[1400px] p-4 md:p-8">
                <Heading
                    title="Pesanan"
                    description="Dari form Nota Servis di website, atau ditambah sendiri saat pelanggan datang langsung. Tombol hijau membuka chat dengan pelanggan."
                    action={
                        <Button onClick={() => openForm(null)}>
                            <Plus /> Tambah pesanan
                        </Button>
                    }
                />

                <div className="relative mb-5 max-w-md">
                    <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                    <Input
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Cari nama, no. HP, alat, atau nomor nota"
                        aria-label="Cari pesanan"
                        className="pl-9"
                    />
                </div>

                <div className="-mx-4 flex gap-x-6 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:px-0">
                    {[null, ...statuses].map((s) => (
                        <Link
                            key={s ?? 'all'}
                            href={listUrl(s, search)}
                            className={`shrink-0 border-b-2 pb-1.5 font-mono text-[13px] tracking-wider uppercase transition-colors ${s === status ? 'border-signal text-foreground' : 'text-muted-foreground hover:text-foreground border-transparent'}`}
                        >
                            {s ? statusLabels[s] : 'Semua'} <span className="text-muted-foreground">{s ? (counts[s] ?? 0) : total}</span>
                        </Link>
                    ))}
                </div>

                <ul className="mt-4 border-t">
                    <li
                        className={`${columns} text-muted-foreground hidden gap-x-4 border-b py-2 font-mono text-[11px] tracking-[0.12em] uppercase lg:grid`}
                        aria-hidden
                    >
                        <span>No.</span>
                        <span>Pelanggan</span>
                        <span>Layanan / alat</span>
                        <span>Keluhan</span>
                        <span>Status</span>
                    </li>
                    {orders.data.map((o, i) => (
                        <li
                            key={o.id}
                            style={{ animationDelay: `${i * 30}ms` }}
                            className={`${columns} motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 border-b py-4 [animation-fill-mode:backwards] motion-safe:duration-300 lg:items-start`}
                        >
                            <div className="max-lg:order-1 lg:row-span-2">
                                <span className="poster block text-[2rem] leading-none">{o.id}</span>
                                <time className="text-muted-foreground mt-1 block font-mono text-[11px]">
                                    {received.format(new Date(o.created_at))}
                                </time>
                            </div>
                            <div className="min-w-0 [overflow-wrap:anywhere] max-lg:order-3 max-lg:col-span-2 lg:row-span-2">
                                <p className="font-semibold">{o.name}</p>
                                <p className="text-muted-foreground font-mono text-[13px]">{o.phone}</p>
                            </div>
                            <div className="min-w-0 [overflow-wrap:anywhere] max-lg:order-4 max-lg:col-span-2 lg:row-span-2">
                                <p>{o.service?.name ?? 'Lainnya'}</p>
                                <p className="text-muted-foreground text-sm">{o.device}</p>
                            </div>
                            <div className="min-w-0 text-sm leading-snug [overflow-wrap:anywhere] max-lg:order-5 max-lg:col-span-2 lg:row-span-2">
                                <p className="whitespace-pre-line">{o.complaint}</p>
                                {o.notes && (
                                    <p className="text-muted-foreground mt-2 border-l-2 pl-2 whitespace-pre-line">
                                        <span className="block font-mono text-[10px] tracking-[0.12em] uppercase">Catatan bengkel</span>
                                        {o.notes}
                                    </p>
                                )}
                            </div>
                            <div className="max-lg:order-2 max-lg:w-32">
                                <select
                                    value={o.status}
                                    aria-label={`Status pesanan ${o.id}`}
                                    onChange={(e) => update(o, e.target.value)}
                                    className={`${statusColors[o.status]} h-9 w-full cursor-pointer border-0 px-2 font-mono text-xs font-medium tracking-wider uppercase`}
                                >
                                    {statuses.map((s) => (
                                        <option key={s} value={s}>
                                            {statusLabels[s]}
                                        </option>
                                    ))}
                                </select>
                                {o.final_cost !== null && (
                                    <p className="mt-1 text-right font-mono text-xs tabular-nums">{rupiah.format(o.final_cost)}</p>
                                )}
                            </div>
                            <div className="flex justify-end gap-0.5 max-lg:order-6 max-lg:col-span-2">
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    asChild
                                    aria-label="Chat WhatsApp"
                                    className="text-emerald-600 max-lg:w-auto max-lg:px-3"
                                >
                                    <a href={`https://wa.me/${o.wa_number}?text=${encodeURIComponent(chatText(o))}`} target="_blank" rel="noreferrer">
                                        <MessageCircle />
                                        <span className="lg:hidden">Chat WhatsApp</span>
                                    </a>
                                </Button>
                                <Button variant="ghost" size="icon" asChild aria-label={`Cetak nota ${o.id}`}>
                                    <a href={route('admin.orders.nota', o.id)} target="_blank" rel="noreferrer">
                                        <Printer />
                                    </a>
                                </Button>
                                <Button variant="ghost" size="icon" onClick={() => openForm(o)} aria-label={`Edit pesanan ${o.id}`}>
                                    <Pencil />
                                </Button>
                                <Button variant="ghost" size="icon" onClick={() => destroy(o)} aria-label={`Hapus pesanan ${o.id}`}>
                                    <Trash2 className="text-destructive" />
                                </Button>
                            </div>
                        </li>
                    ))}
                    {orders.data.length === 0 && (
                        <li className="text-muted-foreground border-b py-12 text-center">
                            {search ? 'Tidak ada pesanan yang cocok.' : 'Belum ada pesanan di sini.'}
                        </li>
                    )}
                </ul>

                {orders.links.length > 3 && (
                    <div className="mt-6 flex flex-wrap gap-1 font-mono text-sm">
                        {orders.links.map((l, i) =>
                            l.url ? (
                                <Link
                                    key={i}
                                    href={l.url}
                                    preserveScroll
                                    className={`border px-3 py-1.5 transition-colors ${l.active ? 'bg-foreground text-background' : 'hover:bg-accent'}`}
                                    dangerouslySetInnerHTML={{ __html: l.label }}
                                />
                            ) : (
                                <span key={i} className="text-muted-foreground px-3 py-1.5" dangerouslySetInnerHTML={{ __html: l.label }} />
                            ),
                        )}
                    </div>
                )}
            </div>

            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="max-h-[92svh] overflow-y-auto">
                    <form onSubmit={submit} className="space-y-4">
                        <DialogHeader>
                            <DialogTitle className="poster text-[2.5rem]">{editing ? `Pesanan #${editing.id}` : 'Tambah pesanan'}</DialogTitle>
                        </DialogHeader>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="name">Nama</Label>
                                <Input id="name" value={data.name} onChange={(e) => setData('name', e.target.value)} required maxLength={100} />
                                <InputError message={errors.name} />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="phone">No. HP</Label>
                                <Input
                                    id="phone"
                                    type="tel"
                                    value={data.phone}
                                    onChange={(e) => setData('phone', e.target.value)}
                                    required
                                    maxLength={20}
                                />
                                <InputError message={errors.phone} />
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="service_id">Layanan</Label>
                                <select
                                    id="service_id"
                                    className={selectClass}
                                    value={data.service_id}
                                    onChange={(e) => setData('service_id', e.target.value)}
                                >
                                    <option value="">Lainnya</option>
                                    {services.map((s) => (
                                        <option key={s.id} value={s.id}>
                                            {s.name}
                                        </option>
                                    ))}
                                </select>
                                <InputError message={errors.service_id} />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="device">Merek / tipe alat</Label>
                                <Input id="device" value={data.device} onChange={(e) => setData('device', e.target.value)} required maxLength={100} />
                                <InputError message={errors.device} />
                            </div>
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="complaint">Keluhan</Label>
                            <textarea
                                id="complaint"
                                className={textareaClass}
                                value={data.complaint}
                                onChange={(e) => setData('complaint', e.target.value)}
                                required
                                maxLength={1000}
                            />
                            <InputError message={errors.complaint} />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="status">Status</Label>
                                <select
                                    id="status"
                                    className={selectClass}
                                    value={data.status}
                                    onChange={(e) => setData('status', e.target.value as OrderStatus)}
                                >
                                    {statuses.map((s) => (
                                        <option key={s} value={s}>
                                            {statusLabels[s]}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="final_cost">Biaya akhir (Rp)</Label>
                                <Input
                                    id="final_cost"
                                    type="number"
                                    min={0}
                                    value={data.final_cost}
                                    onChange={(e) => setData('final_cost', e.target.value)}
                                />
                                <InputError message={errors.final_cost} />
                            </div>
                        </div>
                        <p className="text-muted-foreground -mt-2 text-xs">
                            Biaya akhir tampil di nota dan cek status, dan dihitung sebagai pendapatan saat pesanan selesai.
                        </p>
                        <div className="grid gap-2">
                            <Label htmlFor="notes">Catatan bengkel</Label>
                            <textarea
                                id="notes"
                                className={textareaClass}
                                value={data.notes}
                                onChange={(e) => setData('notes', e.target.value)}
                                maxLength={2000}
                            />
                            <p className="text-muted-foreground text-xs">Hanya terlihat di panel admin. Tidak tampil ke pelanggan atau di nota.</p>
                            <InputError message={errors.notes} />
                        </div>
                        <DialogFooter className="gap-2">
                            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
                                Batal
                            </Button>
                            <Button disabled={processing}>Simpan</Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
