import { type OrderStatus } from '@/types';

export const statusLabels: Record<OrderStatus, string> = { baru: 'Baru', diproses: 'Diproses', selesai: 'Selesai', batal: 'Batal' };
export const statusColors: Record<OrderStatus, string> = {
    baru: 'bg-brand text-white',
    diproses: 'bg-amber-400 text-ink',
    selesai: 'bg-emerald-600 text-white',
    batal: 'bg-muted text-muted-foreground',
};
