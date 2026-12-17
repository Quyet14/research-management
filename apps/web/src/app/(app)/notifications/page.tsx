'use client';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, post } from '@/lib/api';
import { fmtDate } from '@/lib/status';
import { NotificationItem } from '@/lib/types';

export default function NotificationsPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['notifications'], queryFn: () => api<{ items: NotificationItem[]; unread: number }>('/notifications') });
  const refresh = () => qc.invalidateQueries({ queryKey: ['notifications'] });
  const readAll = useMutation({ mutationFn: () => post('/notifications/read-all'), onSuccess: refresh });
  const readOne = useMutation({ mutationFn: (id: string) => post(`/notifications/${id}/read`), onSuccess: refresh });

  const open = (n: NotificationItem) => { if (!n.readAt) readOne.mutate(n.id); if (n.link) router.push(n.link); };

  return (
    <div className="space-y-6">
      <header data-screen="notifications" className="atlas-header app-page-header">
        <div className="relative z-10 flex h-full items-end justify-between gap-5">
          <div><p className="eyebrow">HỘP THƯ · CẬP NHẬT</p><h1 className="mt-2 font-display text-4xl font-bold text-white sm:text-5xl">Thông báo</h1><p className="mt-3 max-w-xl text-base font-medium text-white/90">Những thay đổi mới nhất liên quan đến hồ sơ nghiên cứu của bạn.</p></div>
          {!!q.data?.unread && <button className="btn border border-white/30 bg-white px-5 text-brand-dark" onClick={() => readAll.mutate()}>Đánh dấu đã đọc hết</button>}
        </div>
      </header>
      <ul className="surface-raised divide-y divide-line overflow-hidden">
        {q.data?.items.map((n) => (
          <li key={n.id}>
            <button onClick={() => open(n)} className={`flex w-full items-start gap-4 px-5 py-4 text-left transition-colors hover:bg-ground/70 sm:px-7 ${n.readAt ? '' : 'bg-brand-soft/30'}`}>
              <span aria-hidden className={`mt-2 h-2.5 w-2.5 shrink-0 rounded-full ring-4 ring-paper ${n.readAt ? 'bg-line' : 'bg-brand'}`} />
              <span className="min-w-0">
                <span className={`block text-sm ${n.readAt ? 'font-medium text-ink' : 'font-semibold text-ink'}`}>{n.title}</span>
                <span className="mt-1 block text-sm leading-6 text-muted">{n.body}</span>
                <span className="num block text-xs text-muted">{fmtDate(n.createdAt)}</span>
              </span>
            </button>
          </li>
        ))}
        {q.data?.items.length === 0 && <li className="px-4 py-10 text-center text-sm text-muted">Chưa có thông báo.</li>}
        {q.isLoading && <li className="px-4 py-10 text-center text-sm text-muted">Đang tải…</li>}
      </ul>
    </div>
  );
}
