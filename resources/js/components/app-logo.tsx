import { type SharedData } from '@/types';
import { usePage } from '@inertiajs/react';
import { Wrench } from 'lucide-react';

export default function AppLogo() {
    const { settings } = usePage<SharedData>().props;
    const [first, ...rest] = settings.site_name.split(' ');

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
            {/* Stacked like the website's navbar, so the whole name fits. */}
            <div className="logotype ml-1 grid min-w-0 flex-1 gap-0.5 text-left text-[0.8rem] whitespace-nowrap text-white">
                <span className="truncate">{first}</span>
                <span className="truncate">{rest.join(' ')}</span>
            </div>
        </>
    );
}
