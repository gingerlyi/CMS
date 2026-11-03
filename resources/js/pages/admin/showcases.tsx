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
import { type BreadcrumbItem, type Showcase } from '@/types';
import { Head, router, useForm } from '@inertiajs/react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { FormEventHandler, useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Galeri Hasil', href: '/admin/showcases' }];

type ShowcaseForm = {
    tag: string;
    title: string;
    subtitle: string;
    description: string;
    is_active: boolean;
    sort_order: number;
    image: File | null;
    before_image: File | null;
    remove_before_image: boolean;
};

export default function Showcases({ showcases }: { showcases: Showcase[] }) {
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState<Showcase | null>(null);
    const { data, setData, post, processing, errors, reset, clearErrors, transform } = useForm<ShowcaseForm>({
        tag: '',
        title: '',
        subtitle: '',
        description: '',
        is_active: true,
        sort_order: 0,
        image: null,
        before_image: null,
        remove_before_image: false,
    });
    const { shrinking, pick } = useImagePick();

    const openForm = (showcase: Showcase | null) => {
        clearErrors();
        setEditing(showcase);
        setData(
            showcase
                ? {
                      tag: showcase.tag ?? '',
                      title: showcase.title,
                      subtitle: showcase.subtitle ?? '',
                      description: showcase.description ?? '',
                      is_active: showcase.is_active,
                      sort_order: showcase.sort_order,
                      image: null,
                      before_image: null,
                      remove_before_image: false,
                  }
                : {
                      tag: '',
                      title: '',
                      subtitle: '',
                      description: '',
                      is_active: true,
                      sort_order: showcases.length,
                      image: null,
                      before_image: null,
                      remove_before_image: false,
                  },
        );
        setOpen(true);
    };

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        // File uploads must go through POST; Laravel reads _method to route it as PUT.
        transform((d) => (editing ? { ...d, _method: 'put' } : d));
        post(editing ? route('admin.showcases.update', editing.id) : route('admin.showcases.store'), {
            forceFormData: true,
            onSuccess: () => {
                setOpen(false);
                reset();
            },
        });
    };

    const destroy = (showcase: Showcase) => {
        if (confirm(`Hapus "${showcase.title}"?`)) router.delete(route('admin.showcases.destroy', showcase.id), { preserveScroll: true });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Galeri Hasil" />
            <div className="mx-auto w-full max-w-[1400px] p-4 md:p-8">
                <Heading
                    title="Galeri Hasil"
                    description="Foto hasil kerja untuk carousel 3D dan lorong foto di website. Foto tegak paling pas."
                    action={
                        <Button onClick={() => openForm(null)}>
                            <Plus /> Tambah hasil
                        </Button>
                    }
                />

                <div className="bg-border grid grid-cols-2 gap-px border md:grid-cols-3 xl:grid-cols-5">
                    {showcases.map((s, i) => (
                        <article
                            key={s.id}
                            style={{ animationDelay: `${i * 40}ms` }}
                            className="group bg-card motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 relative flex flex-col [animation-fill-mode:backwards] motion-safe:duration-300"
                        >
                            <div className="bg-muted relative aspect-[4/5] overflow-hidden">
                                {s.image_url ? (
                                    <img
                                        src={s.image_url}
                                        alt=""
                                        className={`size-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105 ${s.is_active ? '' : 'grayscale'}`}
                                    />
                                ) : (
                                    <div className="text-muted-foreground grid size-full place-items-center text-sm">Belum ada foto</div>
                                )}
                                {s.tag && (
                                    <span className="bg-ink text-paper absolute top-2 left-2 -rotate-2 px-1.5 py-0.5 font-mono text-[10px] tracking-wider uppercase">
                                        {s.tag}
                                    </span>
                                )}
                                {!s.is_active && (
                                    <Badge variant="secondary" className="absolute top-2 right-2">
                                        Disembunyikan
                                    </Badge>
                                )}
                                {s.before_image_url && (
                                    <span className="bg-paper text-ink absolute bottom-2 left-2 px-1.5 py-0.5 font-mono text-[10px] tracking-wider uppercase">
                                        Ada foto sebelum
                                    </span>
                                )}
                            </div>
                            <div className="flex flex-1 flex-col p-3">
                                <h3 className="poster text-[1.6rem]">{s.title}</h3>
                                <p className="text-signal mt-1 font-mono text-[11px] font-medium tracking-wider uppercase">{s.subtitle}</p>
                                <div className="mt-auto flex justify-end pt-2">
                                    <Button variant="ghost" size="icon" onClick={() => openForm(s)} aria-label={`Edit ${s.title}`}>
                                        <Pencil />
                                    </Button>
                                    <Button variant="ghost" size="icon" onClick={() => destroy(s)} aria-label={`Hapus ${s.title}`}>
                                        <Trash2 className="text-destructive" />
                                    </Button>
                                </div>
                            </div>
                        </article>
                    ))}
                </div>
                {showcases.length === 0 && (
                    <p className="text-muted-foreground border-b py-12 text-center">
                        Belum ada hasil kerja. Carousel di website disembunyikan sampai ada yang aktif.
                    </p>
                )}
            </div>

            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="max-h-[92svh] overflow-y-auto">
                    <form onSubmit={submit} className="space-y-4">
                        <DialogHeader>
                            <DialogTitle className="poster text-[2.5rem]">{editing ? 'Edit hasil kerja' : 'Tambah hasil kerja'}</DialogTitle>
                        </DialogHeader>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="title">Judul</Label>
                                <Input
                                    id="title"
                                    value={data.title}
                                    onChange={(e) => setData('title', e.target.value)}
                                    required
                                    placeholder="TV LED 43 Inci"
                                />
                                <InputError message={errors.title} />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="tag">Label di foto</Label>
                                <Input id="tag" value={data.tag} onChange={(e) => setData('tag', e.target.value)} placeholder="TV" />
                                <InputError message={errors.tag} />
                            </div>
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="subtitle">Keluhan awal</Label>
                            <Input
                                id="subtitle"
                                value={data.subtitle}
                                onChange={(e) => setData('subtitle', e.target.value)}
                                placeholder="Mati total"
                            />
                            <InputError message={errors.subtitle} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="description">Yang dikerjakan</Label>
                            <textarea
                                id="description"
                                className="border-input focus-visible:ring-ring/50 min-h-20 rounded-md border bg-transparent px-3 py-2 text-base outline-none focus-visible:ring-[3px] md:text-sm"
                                value={data.description}
                                onChange={(e) => setData('description', e.target.value)}
                            />
                            <InputError message={errors.description} />
                        </div>
                        <div className="flex items-end gap-4">
                            {editing?.image_url && !data.image && <img src={editing.image_url} alt="" className="size-10 shrink-0 object-cover" />}
                            <div className="grid min-w-0 flex-1 gap-2">
                                <Label htmlFor="image">{editing?.image_url ? 'Ganti foto' : 'Foto'}</Label>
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
                        <div className="grid gap-2">
                            <Label htmlFor="before_image">Foto sebelum diservis (opsional)</Label>
                            <div className="flex items-center gap-4">
                                {editing?.before_image_url && !data.before_image && !data.remove_before_image && (
                                    <img src={editing.before_image_url} alt="" className="size-10 shrink-0 object-cover" />
                                )}
                                <Input
                                    id="before_image"
                                    type="file"
                                    accept="image/*"
                                    className="min-w-0 flex-1"
                                    onChange={pick((before_image) => setData((d) => ({ ...d, before_image })))}
                                />
                            </div>
                            <p className="text-muted-foreground text-xs">
                                Kalau diisi, foto ini dan foto di atas tampil sebagai slider geser di website. Ambil dari sudut yang sama supaya
                                bedanya terlihat.
                            </p>
                            <InputError message={errors.before_image} />
                            {editing?.before_image_url && (
                                <Label className="flex items-center gap-2 font-sans text-sm font-normal tracking-normal normal-case">
                                    <Checkbox
                                        checked={data.remove_before_image}
                                        onCheckedChange={(v) => setData('remove_before_image', v === true)}
                                    />
                                    Hapus foto sebelum
                                </Label>
                            )}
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
