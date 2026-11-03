import { SidebarGroup, SidebarGroupLabel, SidebarMenu, SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { type NavItem, type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';

export function NavMain({ items = [] }: { items: NavItem[] }) {
    const page = usePage<SharedData>();
    return (
        <SidebarGroup className="px-2 py-0">
            <SidebarGroupLabel className="font-mono text-[10px] tracking-[0.14em] uppercase">Menu</SidebarGroupLabel>
            <SidebarMenu>
                {items.map((item) => (
                    <SidebarMenuItem key={item.title}>
                        <SidebarMenuButton
                            asChild
                            isActive={item.url === page.url.split('?')[0]}
                            tooltip={item.title}
                            className="data-[active=true]:bg-brand h-10 transition-colors data-[active=true]:font-semibold data-[active=true]:text-white"
                        >
                            <Link href={item.url}>
                                {item.icon && <item.icon />}
                                <span>{item.title}</span>
                            </Link>
                        </SidebarMenuButton>
                        {/* Orders still waiting, so they can be seen from any page. */}
                        {item.url === '/admin/orders' && page.props.newOrderCount > 0 && (
                            <SidebarMenuBadge className="text-ink peer-hover/menu-button:text-ink peer-data-[active=true]/menu-button:text-ink rounded-none bg-white font-mono peer-data-[size=default]/menu-button:top-2.5">
                                {page.props.newOrderCount}
                            </SidebarMenuBadge>
                        )}
                    </SidebarMenuItem>
                ))}
            </SidebarMenu>
        </SidebarGroup>
    );
}
