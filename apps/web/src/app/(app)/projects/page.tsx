'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { STATUS, fmtDay } from '@/lib/status';
import { Me, Paged, ProjectRow, Status } from '@/lib/types';
import StatusPill from '@/components/StatusPill';

export default function ProjectsPage() {
  const [q, setQ] = useState('');
  const [debounced, setDebounced] = useState('');
  const [status, setStatus] = useState<Status | ''>('');
  const [year, setYear] = useState('');
  const [field, setField] = useState('');
  const [pi, setPi] = useState('');
  const [rating, setRating] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 20;

  useEffect(() => { const t = setTimeout(() => { setDebounced(q); setPage(1); }, 300); return () => clearTimeout(t); }, [q]);

  const me = useQuery<Me>({ queryKey: ['me'], queryFn: async () => (await api<{ user: Me }>('/auth/me')).user });
  const list = useQuery({
    queryKey: ['projects', { debounced, status, year, field, pi, rating, page }],
    queryFn: () => {
      const p = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
      if (debounced) p.set('q', debounced);
      if (status) p.set('status', status);
      if (year) p.set('year', year);
      if (field.trim()) p.set('field', field.trim());
      if (pi.trim()) p.set('pi', pi.trim());
      if (rating) p.set('rating', rating);
      return api<Paged<ProjectRow>>(`/projects?${p}`);
    },
    placeholderData: keepPreviousData,
  });

  const total = list.data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-7">
      <header data-screen="projects" className="atlas-header app-page-header">
        <div className="relative z-10 flex h-full items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="eyebrow">QUẢN LÝ NGHIÊN CỨU</p>
            <h1 className="mt-2 text-4xl font-bold tracking-tight sm:text-5xl">Đề tài nghiên cứu</h1>
            <p className="mt-3 max-w-xl text-base font-medium leading-7 text-white/90">Theo dõi hồ sơ, tiến độ, thành viên và kết quả nghiệm thu trong một không gian thống nhất.</p>
          </div>
          {me.data?.canCreateProject && <Link href="/projects/new" className="btn shrink-0 border border-white/30 bg-white px-5 text-brand-dark shadow-lg hover:bg-brand-soft"><span aria-hidden className="mr-2 text-xl leading-none">+</span>Đăng ký đề tài</Link>}
        </div>
      </header>

      <div className="kpi-grid xl:grid-cols-4">
        <div className="kpi-card"><span>Tổng hồ sơ</span><strong className="num">{total}</strong></div>
        <div className="kpi-card"><span>Đang thực hiện</span><strong className="num">{list.data?.items.filter((item) => item.status === 'IN_PROGRESS').length ?? 0}</strong></div>
        <div className="kpi-card"><span>Chờ xử lý</span><strong className="num">{list.data?.items.filter((item) => ['SUBMITTED','ACCEPTANCE_PENDING','ACCEPTANCE_REVIEW'].includes(item.status)).length ?? 0}</strong></div>
        <div className="kpi-card"><span>Đã công nhận</span><strong className="num">{list.data?.items.filter((item) => ['ACCEPTED','RECOGNIZED','ARCHIVED'].includes(item.status)).length ?? 0}</strong></div>
      </div>

      <div className="surface-raised overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 pt-5">
          <h2 className="flex items-center gap-2 font-semibold text-ink">Danh sách hồ sơ
            {list.data && <span className="num rounded-full bg-brand-soft px-2.5 py-1 text-xs text-brand-dark">{total}</span>}
          </h2>
        </div>
        <div className="grid gap-3 border-b border-line px-5 py-4 sm:grid-cols-2 xl:grid-cols-6">
          <label className="relative block min-w-0 w-full sm:max-w-md sm:flex-1"><span className="sr-only">Tìm đề tài</span><svg className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><circle cx="10.8" cy="10.8" r="6.8"/><path strokeLinecap="round" d="m16 16 4.5 4.5"/></svg><input aria-label="Tìm theo tên hoặc mã" placeholder="Tìm tên hoặc mã đề tài" className="input !border-transparent !bg-ground !pl-10 focus:!border-brand focus:!bg-white" value={q} onChange={(e) => setQ(e.target.value)} /></label>
          <input aria-label="Lọc theo năm đăng ký" className="input !bg-ground" type="number" min="2000" max="9998" placeholder="Năm" value={year} onChange={(e) => { setYear(e.target.value); setPage(1); }} />
          <input aria-label="Lọc theo chuyên ngành" className="input !bg-ground" placeholder="Chuyên ngành" value={field} onChange={(e) => { setField(e.target.value); setPage(1); }} />
          <input aria-label="Lọc theo chủ nhiệm" className="input !bg-ground" placeholder="Chủ nhiệm" value={pi} onChange={(e) => { setPi(e.target.value); setPage(1); }} />
          <select aria-label="Lọc theo xếp loại" className="input !bg-ground" value={rating} onChange={(e) => { setRating(e.target.value); setPage(1); }}>
            <option value="">Mọi xếp loại</option>
            <option value="AVERAGE">Trung bình</option><option value="GOOD">Khá</option><option value="VERY_GOOD">Tốt</option><option value="EXCELLENT">Xuất sắc</option>
          </select>
          <select aria-label="Lọc theo trạng thái" className="input !bg-ground" value={status} onChange={(e) => { setStatus(e.target.value as Status | ''); setPage(1); }}>
            <option value="">Mọi trạng thái</option>
            {(Object.keys(STATUS) as Status[]).map((s) => <option key={s} value={s}>{STATUS[s].label}</option>)}
          </select>
        </div>
        <div className="overflow-x-auto">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <thead className="border-b border-line bg-ground/70 text-sm font-bold uppercase tracking-[.12em] text-ink">
            <tr>
              <th className="px-4 py-2.5 font-medium">Mã</th>
              <th className="px-4 py-2.5 font-medium">Tên đề tài</th>
              <th className="px-4 py-2.5 font-medium">Chủ nhiệm</th>
              <th className="px-4 py-2.5 font-medium">Trạng thái</th>
              <th className="px-4 py-2.5 font-medium">Cập nhật</th>
            </tr>
          </thead>
          <tbody className={list.isPlaceholderData ? 'opacity-60' : ''}>
            {list.data?.items.map((p) => (
              <tr key={p.id} className="group relative cursor-pointer border-b border-line last:border-0 transition-colors hover:bg-brand-soft/40">
                <td className="num whitespace-nowrap px-4 py-4 font-semibold text-ink">{p.code}</td>
                <td className="px-4 py-3">
                  <Link href={`/projects/${p.id}`} className="font-semibold leading-snug text-ink transition-colors after:absolute after:inset-0 after:z-10 group-hover:text-brand focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-brand">{p.title}</Link>
                  <p className="mt-1 text-sm font-medium text-muted">{p.orgUnit.name}</p>
                </td>
                <td className="px-4 py-4 text-ink">{p.pi ?? '—'}</td>
                <td className="px-4 py-4"><StatusPill status={p.status} /></td>
                <td className="num whitespace-nowrap px-4 py-4 font-medium text-ink">{fmtDay(p.updatedAt)}</td>
              </tr>
            ))}
            {list.data?.items.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-16 text-center"><span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-soft text-brand"><svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden><path strokeLinecap="round" strokeLinejoin="round" d="M7 3h7l5 5v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zm7 0v5h5M8 13h8M8 17h5"/></svg></span><p className="mt-4 font-semibold text-ink">Chưa có hồ sơ phù hợp</p><p className="mt-1 text-sm text-muted">Thử điều chỉnh bộ lọc hoặc đăng ký đề tài mới.</p></td></tr>
            )}
            {list.isLoading && <tr><td colSpan={5} className="px-4 py-10 text-center text-muted">Đang tải danh sách…</td></tr>}
            {list.isError && <tr><td colSpan={5} className="px-4 py-10 text-center text-rose-700">Không tải được danh sách. Thử tải lại trang.</td></tr>}
          </tbody>
        </table>
        </div>
      </div>

      {pages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <button className="btn-quiet" disabled={page <= 1} onClick={() => setPage(page - 1)}>Trang trước</button>
          <span className="num text-muted">Trang {page} / {pages}</span>
          <button className="btn-quiet" disabled={page >= pages} onClick={() => setPage(page + 1)}>Trang sau</button>
        </div>
      )}
    </div>
  );
}
