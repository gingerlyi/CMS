import { type SharedData } from '@/types';
import { usePage } from '@inertiajs/react';
import { Wrench } from 'lucide-react';

export default function AppLogo() {
    const { settings } = usePage<SharedData>().props;

    return (
        <>
            {/* White tile: the logo's navy band would disappear on the dark sidebar. */}
            <span className="grid size-8 shrink-0 place-items-center bg-white p-0.5">
                {settings.logo_url ? (
                    <img src={settings.logo_url} alt="" className="size-full object-contain" />
                ) : (
                    <Wrench className="text-brand size-4" />
                )}
            </span>
            <div className="ml-1 grid flex-1 text-left leading-tight">
                <span className="poster truncate text-[0.95rem] leading-none [text-wrap:nowrap] text-white">{settings.site_name}</span>
                <span className="mt-0.5 truncate font-mono text-[10px] tracking-[0.12em] text-white/55 uppercase">Panel Admin</span>
            </div>
        </>
    );
}
