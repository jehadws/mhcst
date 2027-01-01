import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useSite } from '@/context/site-context';
import type { SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import axios from 'axios';
import { Bell, CheckCheck } from 'lucide-react';
import { useState } from 'react';

interface NotificationItem {
  id: number;
  type: string;
  title: string;
  body?: string | null;
  url?: string | null;
  read_at?: string | null;
  created_at: string;
}

export function NotificationBell() {
  const { locale } = useSite();
  const ar = locale === 'ar';
  const { props } = usePage<SharedData>();
  const initialUnread = Number(props.unreadNotificationsCount ?? 0);

  const [open, setOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(initialUnread);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const { data } = await axios.get('/dashboard/notifications', {
        headers: { Accept: 'application/json' },
      });
      setItems(data.notifications ?? []);
      setUnreadCount(Number(data.unread_count ?? 0));
    } catch {
      // Leave current state unchanged if request fails
    } finally {
      setLoading(false);
    }
  };

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (nextOpen) {
      loadNotifications();
    }
  };

  const markRead = async (item: NotificationItem) => {
    if (!item.read_at) {
      try {
        const { data } = await axios.post(`/dashboard/notifications/${item.id}/read`);
        setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, read_at: new Date().toISOString() } : n)));
        setUnreadCount(Number(data.unread_count ?? 0));
      } catch {
        // ignore
      }
    }
    setOpen(false);
  };

  const markAllRead = async () => {
    try {
      await axios.post('/dashboard/notifications/read-all');
      const now = new Date().toISOString();
      setItems((prev) => prev.map((n) => ({ ...n, read_at: n.read_at ?? now })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button type="button" variant="ghost" size="icon" className="relative h-9 w-9 rounded-md" aria-label={ar ? 'الإشعارات' : 'Notifications'}>
          <Bell className="size-4" />
          {unreadCount > 0 && (
            <span className="bg-destructive text-destructive-foreground absolute -end-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold tabular-nums">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <p className="text-sm font-semibold">{ar ? 'الإشعارات' : 'Notifications'}</p>
          {unreadCount > 0 && (
            <Button type="button" variant="ghost" size="sm" onClick={markAllRead} className="h-7 gap-1 px-2 text-xs">
              <CheckCheck className="size-3.5" />
              {ar ? 'تحديد الكل كمقروء' : 'Mark all read'}
            </Button>
          )}
        </div>

        <div className="max-h-80 overflow-y-auto">
          {loading ? (
            <p className="text-muted-foreground py-8 text-center text-xs">{ar ? 'جارٍ التحميل...' : 'Loading...'}</p>
          ) : items.length === 0 ? (
            <p className="text-muted-foreground py-8 text-center text-xs">{ar ? 'لا توجد إشعارات حالياً.' : 'No notifications yet.'}</p>
          ) : (
            <ul className="divide-y">
              {items.map((item) => {
                const content = (
                  <div className="space-y-0.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className={`text-xs ${item.read_at ? 'font-medium' : 'font-bold'}`}>{item.title}</p>
                      {!item.read_at && <span className="bg-primary mt-1 size-2 shrink-0 rounded-full" aria-hidden="true" />}
                    </div>
                    {item.body && <p className="text-muted-foreground line-clamp-2 text-[11px]">{item.body}</p>}
                    <p className="text-muted-foreground/75 text-[10px]" dir="ltr">
                      {item.created_at.slice(0, 10)}
                    </p>
                  </div>
                );

                return (
                  <li key={item.id} className={item.read_at ? '' : 'bg-primary/5'}>
                    {item.url ? (
                      <Link href={item.url} onClick={() => markRead(item)} className="hover:bg-muted/60 block px-4 py-3 transition-colors">
                        {content}
                      </Link>
                    ) : (
                      <button type="button" onClick={() => markRead(item)} className="hover:bg-muted/60 block w-full px-4 py-3 text-start transition-colors">
                        {content}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
