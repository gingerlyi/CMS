import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import { useImagePick } from '@/lib/shrink-image';
import { rupiah } from '@/lib/utils';
import { type BreadcrumbItem, type Service } from '@/types';
import { Head, router, useForm } from '@inertiajs/react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { FormEventHandler, useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Layanan', href: '/admin/services' }];
const price = (amount: number) => (amount > 0 ? rupiah.format(amount) : 'Tanya harga');
const columns = 'md:grid-cols-[3.5rem_minmax(0,1.5fr)_minmax(0,1fr)_8rem_7.5rem_5.5rem]';

type ServiceForm = {
    name: string;
    category: string;
    description: string;
    price_from: number;
    is_active: boolean;
    sort_order: number;
    image: File | null;
};

export default function Services({ services }: { services: Service[] }) {
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState<Service | null>(null);
    const { data, setData, post, processing, errors, reset, clearErrors, transform } = useForm<ServiceForm>({
        name: '',
        category: '',
        description: '',
        price_from: 0,
        is_active: true,
        sort_order: 0,
        image: null,
    });
    const { shrinking, pick } = useImagePick();

    const openForm = (service: Service | null) => {
        clearErrors();
        setEditing(service);
        setData(
            service
                ? { ...service, description: service.description ?? '', image: null }
                : { name: '', category: '', description: '', price_from: 0, is_active: true, sort_order: services.length, image: null },
        );
        setOpen(true);
    };

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        // File uploads must go through POST; Laravel reads _method to route it as PUT.
        transform((d) => (editing ? { ...d, _method: 'put' } : d));
        post(editing ? route('admin.services.update', editing.id) : route('admin.services.store'), {
            forceFormData: true,
            onSuccess: () => {
                setOpen(false);
                reset();
            },
        });
    };

    const destroy = (service: Service) => {
        if (confirm(`Hapus layanan "${service.name}"?`)) router.delete(route('admin.services.destroy', service.id), { preserveScroll: true });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Layanan" />
            <div className="mx-auto w-full max-w-[1400px] p-4 md:p-8">
                <Heading
                    title="Layanan"
                    description="Isi daftar harga di website. Harga termurah otomatis tampil di stiker hero, foto muncul mengikuti kursor pengunjung."
                    action={
                        <Button onClick={() => openForm(null)}>
                            <Plus /> Tambah layanan
                        </Button>
                    }
                />

                <ul>
                    <li
                        className={`${columns} text-muted-foreground hidden gap-x-4 border-b py-2 font-mono text-[11px] tracking-[0.12em] uppercase md:grid`}
                        aria-hidden
                    >
                        <span />
                        <span>Layanan</span>
                        <span>Kategori</span>
                        <span>Mulai dari</span>
                        <span>Status</span>
                    </li>
                    {services.map((s, i) => (
                        <li
                            key={s.id}
                            style={{ animationDelay: `${i * 30}ms` }}
                            className={`${columns} motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-x-4 border-b py-3 [animation-fill-mode:backwards] motion-safe:duration-300`}
                        >
                            {s.image_url ? (
                                <img src={s.image_url} alt="" className={`size-14 object-cover ${s.is_active ? '' : 'grayscale'}`} />
                            ) : (
                                <div className="bg-muted size-14" />
                            )}
                            <div className={`min-w-0 ${s.is_active ? '' : 'opacity-55'}`}>
                                <p className="poster text-[1.9rem]">{s.name}</p>
                                {s.description && <p className="text-muted-foreground mt-1 hidden truncate text-[13px] md:block">{s.description}</p>}
                                {/* Phones have no room for the columns below. */}
                                <p className="text-muted-foreground mt-1 font-mono text-xs md:hidden">
                                    {price(s.price_from)}
                                    {s.is_active ? '' : ' · disembunyikan'}
                                </p>
                            </div>
                            <span className="hidden text-sm md:block">{s.category}</span>
                            <span className="hidden font-mono text-sm md:block">{price(s.price_from)}</span>
                            <span className="hidden md:block">
                                <Badge variant={s.is_active ? 'default' : 'secondary'}>{s.is_active ? 'Tampil' : 'Disembunyikan'}</Badge>
                            </span>
                            <div className="flex justify-end">
                                <Button variant="ghost" size="icon" onClick={() => openForm(s)} aria-label={`Edit ${s.name}`}>
                                    <Pencil />
                                </Button>
                                <Button variant="ghost" size="icon" onClick={() => destroy(s)} aria-label={`Hapus ${s.name}`}>
                                    <Trash2 className="text-destructive" />
                                </Button>
                            </div>
                        </li>
                    ))}
                    {services.length === 0 && <li className="text-muted-foreground border-b py-12 text-center">Belum ada layanan.</li>}
                </ul>
            </div>

            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="max-h-[92svh] overflow-y-auto">
                    <form onSubmit={submit} className="space-y-4">
                        <DialogHeader>
                            <DialogTitle className="poster text-[2.5rem]">{editing ? 'Edit layanan' : 'Tambah layanan'}</DialogTitle>
                        </DialogHeader>
                        <div className="grid gap-2">
                            <Label htmlFor="name">Nama</Label>
                            <Input id="name" value={data.name} onChange={(e) => setData('name', e.target.value)} required />
                            <InputError message={errors.name} />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="category">Kategori</Label>
                                <Input
                                    id="category"
                                    list="categories"
                                    value={data.category}
                                    onChange={(e) => setData('category', e.target.value)}
                                    required
                                />
                                <datalist id="categories">
                                    {[...new Set(services.map((s) => s.category))].map((c) => (
                                        <option key={c} value={c} />
                                    ))}
                                </datalist>
                                <InputError message={errors.category} />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="price_from">Harga mulai (Rp)</Label>
                                <Input
                                    id="price_from"
                                    type="number"
                                    min={0}
                                    value={data.price_from}
                                    onChange={(e) => setData('price_from', Number(e.target.value))}
                                    required
                                />
                                <p className="text-muted-foreground text-xs">Isi 0 untuk menampilkan "Tanya harga".</p>
                                <InputError message={errors.price_from} />
                            </div>
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="description">Deskripsi</Label>
                            <textarea
                                id="description"
                                className="border-input focus-visible:ring-ring/50 min-h-24 rounded-md border bg-transparent px-3 py-2 text-base outline-none focus-visible:ring-[3px] md:text-sm"
                                value={data.description}
                                onChange={(e) => setData('description', e.target.value)}
                            />
                            <InputError message={errors.description} />
                        </div>
                        <div className="flex items-end gap-4">
                            {editing?.image_url && !data.image && <img src={editing.image_url} alt="" className="size-10 shrink-0 object-cover" />}
                            <div className="grid min-w-0 flex-1 gap-2">
                                <Label htmlFor="image">{editing?.image_url ? 'Ganti gambar' : 'Gambar (opsional)'}</Label>
                                <Input id="image" type="file" accept="image/*" onChange={pick((image) => setData((d) => ({ ...d, image })))} />
                                <InputError message={errors.image} />
                            </div>
                            <div className="grid w-20 shrink-0 gap-2">
                                <Label htmlFor="sort_order">Urutan</Label>
                                <Input
                                    id="sort_order"
                                    type="number"
                                    min={0}
                                    value={data.sort_order}
                                    onChange={(e) => setData('sort_order', Number(e.target.value))}
                                />
                            </div>
                        </div>
                        <Label className="flex items-center gap-2 font-sans text-sm font-normal tracking-normal normal-case">
                            <Checkbox checked={data.is_active} onCheckedChange={(v) => setData('is_active', v === true)} />
                            Tampilkan di website
                        </Label>
                        <DialogFooter className="gap-2">
                            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
                                Batal
                            </Button>
                            <Button disabled={processing || shrinking}>Simpan</Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
