import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type Testimonial } from '@/types';
import { Head, router, useForm } from '@inertiajs/react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { FormEventHandler, useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Testimoni', href: '/admin/testimonials' }];

export default function Testimonials({ testimonials }: { testimonials: Testimonial[] }) {
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState<Testimonial | null>(null);
    const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm({
        name: '',
        device: '',
        quote: '',
        is_active: true as boolean,
        sort_order: 0,
    });

    const openForm = (testimonial: Testimonial | null) => {
        clearErrors();
        setEditing(testimonial);
        setData(
            testimonial
                ? {
                      name: testimonial.name,
                      device: testimonial.device ?? '',
                      quote: testimonial.quote,
                      is_active: testimonial.is_active,
                      sort_order: testimonial.sort_order,
                  }
                : { name: '', device: '', quote: '', is_active: true, sort_order: testimonials.length },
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
        if (editing) put(route('admin.testimonials.update', editing.id), options);
        else post(route('admin.testimonials.store'), options);
    };

    const destroy = (testimonial: Testimonial) => {
        if (confirm(`Hapus testimoni dari ${testimonial.name}?`)) {
            router.delete(route('admin.testimonials.destroy', testimonial.id), { preserveScroll: true });
        }
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Testimoni" />
            <div className="mx-auto w-full max-w-[1400px] p-4 md:p-8">
                <Heading
                    title="Testimoni"
                    description="Tampil di website sebelum form pesan. Bagian ini tersembunyi sampai ada isinya. Tulis hanya yang benar-benar dikatakan pelanggan."
                    action={
                        <Button onClick={() => openForm(null)}>
                            <Plus /> Tambah testimoni
                        </Button>
                    }
                />

                <ul className="border-t">
                    {testimonials.map((t, i) => (
                        <li
                            key={t.id}
                            style={{ animationDelay: `${i * 30}ms` }}
                            className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 border-b py-4 [animation-fill-mode:backwards] motion-safe:duration-300"
                        >
                            <div className={`min-w-0 ${t.is_active ? '' : 'opacity-55'}`}>
                                <p className="max-w-[70ch] leading-snug [overflow-wrap:anywhere]">{t.quote}</p>
                                <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                                    <span className="poster text-[1.4rem]">{t.name}</span>
                                    {t.device && <span className="text-muted-foreground text-xs font-medium">{t.device}</span>}
                                    {!t.is_active && <Badge variant="secondary">Disembunyikan</Badge>}
                                </p>
                            </div>
                            <div className="flex">
                                <Button variant="ghost" size="icon" onClick={() => openForm(t)} aria-label={`Edit testimoni ${t.name}`}>
                                    <Pencil />
                                </Button>
                                <Button variant="ghost" size="icon" onClick={() => destroy(t)} aria-label={`Hapus testimoni ${t.name}`}>
                                    <Trash2 className="text-destructive" />
                                </Button>
                            </div>
                        </li>
                    ))}
                    {testimonials.length === 0 && <li className="text-muted-foreground border-b py-12 text-center">Belum ada testimoni.</li>}
                </ul>
            </div>

            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="max-h-[92svh] overflow-y-auto">
                    <form onSubmit={submit} className="space-y-4">
                        <DialogHeader>
                            <DialogTitle className="poster text-[2.5rem]">{editing ? 'Edit testimoni' : 'Tambah testimoni'}</DialogTitle>
                        </DialogHeader>
                        <div className="grid gap-2">
                            <Label htmlFor="quote">Isi testimoni</Label>
                            <textarea
                                id="quote"
                                required
                                maxLength={500}
                                className="border-input focus-visible:ring-ring/50 min-h-24 rounded-md border bg-transparent px-3 py-2 text-base outline-none focus-visible:ring-[3px] md:text-sm"
                                value={data.quote}
                                onChange={(e) => setData('quote', e.target.value)}
                            />
                            <InputError message={errors.quote} />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="name">Nama pelanggan</Label>
                                <Input id="name" value={data.name} onChange={(e) => setData('name', e.target.value)} required maxLength={100} />
                                <InputError message={errors.name} />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="device">Alat (opsional)</Label>
                                <Input id="device" value={data.device} onChange={(e) => setData('device', e.target.value)} maxLength={100} />
                                <InputError message={errors.device} />
                            </div>
                        </div>
                        <div className="flex items-end justify-between gap-4">
                            <Label className="flex items-center gap-2 pb-2.5 font-sans text-sm font-normal tracking-normal normal-case">
                                <Checkbox checked={data.is_active} onCheckedChange={(v) => setData('is_active', v === true)} />
                                Tampilkan di website
                            </Label>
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
                        <InputError message={errors.sort_order} />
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
