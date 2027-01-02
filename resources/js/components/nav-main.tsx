import { SidebarGroup, SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { type NavItem } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { ChevronDown } from 'lucide-react';
import { useState } from 'react';

export function NavMain({
  items = [],
  label,
  collapsible = false,
  defaultOpen = true,
}: {
  items: NavItem[];
  label?: string;
  collapsible?: boolean;
  defaultOpen?: boolean;
}) {
  const page = usePage();
  const currentPath = page.url.split('?')[0];

  const isItemActive = (url: string) => {
    if (url === '/dashboard') {
      return currentPath === '/dashboard';
    }
    return currentPath === url || currentPath.startsWith(`${url}/`);
  };

  const hasActiveChild = items.some((item) => isItemActive(item.url));
  const [open, setOpen] = useState(defaultOpen || hasActiveChild);

  return (
    <SidebarGroup className="px-2 py-0">
      {label &&
        (collapsible ? (
          <SidebarGroupLabel asChild>
            <button
              type="button"
              onClick={() => setOpen((prev) => !prev)}
              className="hover:text-foreground flex w-full items-center justify-between transition-colors"
            >
              <span>{label}</span>
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? '' : '-rotate-90 rtl:rotate-90'}`} />
            </button>
          </SidebarGroupLabel>
        ) : (
          <SidebarGroupLabel>{label}</SidebarGroupLabel>
        ))}
      {(!collapsible || open) && (
        <SidebarMenu>
          {items.map((item) => (
            <SidebarMenuItem key={item.title}>
              <SidebarMenuButton asChild isActive={isItemActive(item.url)}>
                <Link href={item.url} prefetch>
                  {item.icon && <item.icon />}
                  <span>{item.title}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      )}
    </SidebarGroup>
  );
}
