'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, api, post } from '@/lib/api';
import { ROLE } from '@/lib/status';
import { Me, NotificationItem } from '@/lib/types';

export default function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const qc = useQueryClient();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const me = useQuery({ queryKey: ['me'], queryFn: async () => (await api<{ user: Me }>('/auth/me')).user, staleTime: 5 * 60_000 });
  const notes = useQuery({
    queryKey: ['notifications'],
    queryFn: () => api<{ items: NotificationItem[]; unread: number }>('/notifications'),
    enabled: !!me.data && !me.data.mustChangePassword,
    refetchInterval: 30_000,
  });

  useEffect(() => {
    if (me.error instanceof ApiError && me.error.status === 401) router.replace('/login');
  }, [me.error, router]);

  useEffect(() => {
    if (!me.data) return;
    if (me.data.mustChangePassword && path !== '/change-initial-password') {
      router.replace('/change-initial-password');
      return;
    }
    if (!me.data.mustChangePassword && path === '/change-initial-password') {
      router.replace(me.data.role === 'LEARNER' ? '/training' : me.data.role === 'ADMIN_TECH' ? '/admin' : '/projects');
      return;
    }
    if (me.data.role === 'ADMIN_TECH' && path !== '/admin' && path !== '/notifications') router.replace('/admin');
    if (me.data.role === 'LEARNER' && (path === '/admin' || path.startsWith('/projects'))) {
      router.replace('/training');
    } else if (me.data.role !== 'ADMIN_TECH' && path === '/admin') {
      router.replace('/projects');
    }
  }, [me.data, path, router]);

  if (!me.data) {
    return <div className="grid min-h-screen place-items-center text-sm text-muted">{me.isError ? 'Đang chuyển tới trang đăng nhập…' : 'Đang tải…'}</div>;
  }
  const user = me.data;
  const unread = notes.data?.unread ?? 0;

  async function logout() {
    await post('/auth/logout').catch(() => undefined);
    qc.clear();
    router.replace('/login');
  }

  const canOpenTraining = user.role === 'LEARNER' || user.permissions.some((permission) => permission.startsWith('training.'));
  const canOpenOutreach = user.permissions.some((permission) => ['outreach.directory.manage', 'outreach.demand.submit', 'outreach.program.manage', 'outreach.registration.manage', 'outreach.attendance.manage', 'outreach.evaluation.manage', 'outreach.certificate.issue'].includes(permission));
  const canOpenReports = user.permissions.some((permission) => permission === 'report.view' || permission === 'report.export');
  const canOpenCouncils = user.role !== 'ADMIN_TECH' && user.role !== 'LEARNER';
  const nav: { href: string; label: string; badge?: number; icon: string }[] = user.role === 'ADMIN_TECH'
    ? [{ href: '/admin', label: 'Quản trị hệ thống', icon: 'grid' }, { href: '/notifications', label: 'Thông báo', badge: unread, icon: 'bell' }]
    : [...(user.role === 'LEARNER' ? [] : [{ href: '/projects', label: 'Đề tài', icon: 'folder' }, { href: '/research-plans', label: 'Kế hoạch NCKH', icon: 'folder' }]), ...(canOpenCouncils ? [{ href: '/councils', label: 'Hội đồng', icon: 'grid' }] : []), ...(canOpenTraining ? [{ href: '/training', label: 'Đào tạo', icon: 'grid' }] : []), ...(canOpenOutreach ? [{ href: '/outreach', label: 'Chỉ đạo tuyến', icon: 'grid' }] : []), ...(canOpenReports ? [{ href: '/reports', label: 'Báo cáo', icon: 'grid' }] : []), { href: '/portfolio', label: 'Hồ sơ cá nhân', icon: 'folder' }, { href: '/notifications', label: 'Thông báo', badge: unread, icon: 'bell' }];
  return (
    <div className={`min-h-screen bg-ground md:grid ${sidebarCollapsed ? 'md:grid-cols-[5.25rem_minmax(0,1fr)]' : 'md:grid-cols-[clamp(13.5rem,17vw,16rem)_minmax(0,1fr)]'}`}>
      <aside className="portal-sidebar relative z-10 border-b border-line/80 bg-paper/90 shadow-[8px_0_30px_rgba(29,55,39,.025)] backdrop-blur-xl md:sticky md:top-0 md:h-screen md:border-b-0 md:border-r md:shadow-none">
        <div className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 md:flex-nowrap md:flex-col md:gap-6 md:py-6 ${sidebarCollapsed ? 'md:items-center md:px-2' : 'md:items-stretch md:px-5 md:py-7'}`}>
          <div className={`flex items-center justify-between ${sidebarCollapsed ? 'md:flex-col md:gap-5' : 'md:w-full'}`}>
          <Link href={user.role === 'LEARNER' ? '/training' : user.role === 'ADMIN_TECH' ? '/admin' : '/projects'} className="group flex items-center gap-3">
            <span className="relative grid h-11 w-11 place-items-center overflow-hidden rounded-2xl bg-brand text-sm font-bold text-paper shadow-[0_8px_18px_rgba(35,71,53,.22)] transition duration-300 group-hover:-rotate-3 group-hover:scale-105">
              <span className="absolute -right-2 -top-2 h-7 w-7 rounded-full border border-white/25" /><span className="relative">N</span>
            </span>
            <span className={sidebarCollapsed ? 'md:hidden' : ''}><span className="block font-display text-[1.35rem] font-bold leading-none tracking-tight text-ink">NCKH Portal</span><span className="mt-1.5 block text-xs font-semibold tracking-[.12em] text-ink">SỔ TAY NGHIÊN CỨU</span></span>
          </Link>
          </div>
          <nav className="order-last flex w-full gap-1 overflow-x-auto pb-1 md:order-none md:flex-col md:overflow-visible md:pb-0" aria-label="Điều hướng chính">
            <p className={`hidden px-3 text-[11px] font-medium uppercase leading-none tracking-[.12em] text-muted md:mb-1 md:block ${sidebarCollapsed ? 'md:sr-only' : ''}`}>Điều hướng</p>
            {nav.map((n) => {
              const active = path === n.href || path.startsWith(n.href + '/');
              return (
                <Link key={n.href} href={n.href} aria-current={active ? 'page' : undefined}
                  aria-label={n.label} title={sidebarCollapsed ? n.label : undefined}
                  className={`group relative flex shrink-0 items-center justify-between whitespace-nowrap rounded-xl px-3 py-3.5 text-[15px] font-semibold transition-all duration-200 ${sidebarCollapsed ? 'md:justify-center md:px-2.5' : ''} ${active ? 'bg-brand-soft font-bold text-brand-dark shadow-[inset_0_0_0_1px_rgba(49,95,67,.08)]' : 'text-[#405248] hover:translate-x-0.5 hover:bg-white hover:text-ink'}`}>
                  {active && <span className="absolute bottom-2 left-0 top-2 w-[3px] rounded-full bg-brand" />}
                  <span className="flex items-center gap-3">
                    <NavIcon name={n.icon} active={active} />
                    <span className={sidebarCollapsed ? 'md:hidden' : ''}>{n.label}</span>
                  </span>
                  {!!n.badge && <span className={`num rounded-full bg-brand px-2 py-0.5 text-[11px] font-semibold text-paper shadow-sm ${sidebarCollapsed ? 'md:absolute md:right-1 md:top-1 md:px-1.5 md:text-[9px]' : 'ml-2'}`}>{n.badge}</span>}
                </Link>
              );
            })}
          </nav>
          <div className={`hidden md:absolute md:bottom-0 md:left-0 md:block md:w-full md:border-t md:border-line/80 md:bg-paper/75 ${sidebarCollapsed ? 'md:p-2' : 'md:p-4'}`}>
            <div className={`rounded-2xl border border-line/80 bg-ground/70 p-3 ${sidebarCollapsed ? 'md:border-0 md:bg-transparent md:p-0' : ''}`}>
            <div className={`flex items-center gap-3 ${sidebarCollapsed ? 'md:justify-center' : ''}`}>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-brand/15 bg-paper font-display text-sm font-semibold text-brand shadow-sm">{initials(user.fullName)}</span>
              <div className={`min-w-0 ${sidebarCollapsed ? 'md:hidden' : ''}`}><p className="truncate text-sm font-semibold text-ink">{user.fullName}</p><p className="truncate text-xs text-muted">{ROLE[user.role]}</p></div>
            </div>
            <button onClick={logout} title={sidebarCollapsed ? 'Đăng xuất' : undefined} className={`mt-3 w-full rounded-xl bg-bad px-4 py-3 text-left text-sm font-semibold text-white shadow-sm transition hover:bg-[#91443d] hover:shadow-md ${sidebarCollapsed ? 'md:mt-2 md:px-0 md:text-center' : ''}`}>{sidebarCollapsed ? <span className="md:hidden">Đăng xuất</span> : 'Đăng xuất'}{sidebarCollapsed && <span className="hidden md:inline" aria-hidden>↪</span>}</button>
            </div>
          </div>
          <button onClick={logout} className="rounded-xl bg-bad px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#91443d] hover:shadow-md md:hidden">Đăng xuất</button>
        </div>
        <button type="button" onClick={() => setSidebarCollapsed((value) => !value)} aria-label={sidebarCollapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'} aria-expanded={!sidebarCollapsed} title={sidebarCollapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'} className="absolute right-0 top-1/2 z-20 hidden h-8 w-8 translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-line bg-paper text-muted shadow-md transition hover:scale-105 hover:border-brand/40 hover:text-brand md:grid">
          <svg className={`h-4 w-4 transition-transform duration-200 ${sidebarCollapsed ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><path strokeLinecap="round" strokeLinejoin="round" d="m14 6-6 6 6 6"/></svg>
        </button>
      </aside>
      <main className="relative min-w-0 min-h-screen px-4 py-5 md:px-6 md:py-7">
        <div key={path} className="relative w-full animate-page-in">
          {children}
        </div>
      </main>
    </div>
  );
}

function initials(name: string) { return name.split(/\s+/).filter(Boolean).slice(-2).map((part) => part[0]).join('').toLocaleUpperCase('vi'); }

function NavIcon({ name, active }: { name: string; active: boolean }) {
  const common = `h-[18px] w-[18px] transition-colors ${active ? 'text-brand' : 'text-muted/70 group-hover:text-ink'}`;
  if (name === 'bell') return <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden><path strokeLinecap="round" strokeLinejoin="round" d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></svg>;
  if (name === 'folder') return <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden><path strokeLinecap="round" strokeLinejoin="round" d="M3 7.5A2.5 2.5 0 0 1 5.5 5H10l2 2h6.5A2.5 2.5 0 0 1 21 9.5v8a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z" /></svg>;
  return <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden><rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/></svg>;
}
