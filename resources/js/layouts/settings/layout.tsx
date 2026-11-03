import Heading from '@/components/heading';
import { type NavItem } from '@/types';
import { Link } from '@inertiajs/react';

const sidebarNavItems: NavItem[] = [
    {
        title: 'Profil',
        url: '/settings/profile',
        icon: null,
    },
    {
        title: 'Kata Sandi',
        url: '/settings/password',
        icon: null,
    },
    {
        title: 'Mode Tampilan',
        url: '/settings/appearance',
        icon: null,
    },
];

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
    const currentPath = window.location.pathname;

    return (
        <div className="mx-auto w-full max-w-[1400px] p-4 md:p-8">
            <Heading title="Pengaturan Akun" description="Kelola profil dan keamanan akun admin." />

            <div className="flex flex-col gap-8 lg:flex-row lg:gap-12">
                <nav className="flex shrink-0 gap-x-6 overflow-x-auto [scrollbar-width:none] lg:w-48 lg:flex-col lg:gap-0 lg:border-t">
                    {sidebarNavItems.map((item) => (
                        <Link
                            key={item.url}
                            href={item.url}
                            className={`shrink-0 py-2.5 text-sm transition-colors max-lg:border-b-2 lg:border-b lg:px-2 ${currentPath === item.url ? 'text-foreground max-lg:border-signal lg:bg-accent font-semibold' : 'text-muted-foreground hover:text-foreground max-lg:border-transparent'}`}
                        >
                            {item.title}
                        </Link>
                    ))}
                </nav>

                <section className="bg-card w-full max-w-2xl space-y-12 border p-5 md:p-7">{children}</section>
            </div>
        </div>
    );
}
