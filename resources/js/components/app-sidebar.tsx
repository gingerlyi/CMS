import { NavFooter } from '@/components/nav-footer';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { type NavItem } from '@/types';
import { Link } from '@inertiajs/react';
import { ClipboardList, ExternalLink, Images, LayoutGrid, Palette, Quote, Wrench } from 'lucide-react';
import AppLogo from './app-logo';

const mainNavItems: NavItem[] = [
    {
        title: 'Dashboard',
        url: '/dashboard',
        icon: LayoutGrid,
    },
    {
        title: 'Pesanan',
        url: '/admin/orders',
        icon: ClipboardList,
    },
    {
        title: 'Layanan',
        url: '/admin/services',
        icon: Wrench,
    },
    {
        title: 'Galeri Hasil',
        url: '/admin/showcases',
        icon: Images,
    },
    {
        title: 'Testimoni',
        url: '/admin/testimonials',
        icon: Quote,
    },
    {
        title: 'Tampilan Situs',
        url: '/admin/settings',
        icon: Palette,
    },
];

const footerNavItems: NavItem[] = [
    {
        title: 'Lihat Website',
        url: '/',
        icon: ExternalLink,
    },
];

export function AppSidebar() {
    return (
        <Sidebar collapsible="icon" variant="sidebar">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href="/dashboard">
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={mainNavItems} />
            </SidebarContent>

            <SidebarFooter>
                <NavFooter items={footerNavItems} className="mt-auto" />
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
