'use client';

import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { api, apiBlob } from '@/lib/api';
import { RATING } from '@/lib/status';
import { Me, Rating } from '@/lib/types';

const modules = { research: 'Nghiên cứu khoa học', inbound: 'Đào tạo nội viện', outbound: 'Cử cán bộ đi học', outreach: 'Chỉ đạo tuyến — nhu cầu', 'outreach-results': 'Chỉ đạo tuyến — tập huấn' };
const basis = { research: 'Đề tài đã công nhận, nhóm theo năm ban hành quyết định', inbound: 'Lượt đăng ký, nhóm theo năm tạo hồ sơ', outbound: 'Kế hoạch, nhóm theo năm bắt đầu', outreach: 'Nhu cầu theo năm khai báo', 'outreach-results': 'Lượt ghi danh theo năm bắt đầu chương trình' };
const statusLabels: Record<string, string> = { DEMAND: 'Nhu cầu', PASSED: 'Đạt', FAILED: 'Chưa đạt', ABSENT: 'Vắng', EXCUSED: 'Vắng có phép', PENDING_EVALUATION: 'Chờ đánh giá', PENDING_ATTENDANCE: 'Chờ điểm danh' };
type Summary = { total: number; rows: { status: string; count: number }[]; metrics: Record<string, number> };
type ProgramRow = { id: string; title: string; organization: string; startsAt: string; registered: number; uniquePeople: number; unidentifiedPeople: number; present: number; passed: number; certified: number };
type DetailRows = { hasNext: boolean; rows: { id: string; code: string | null; title: string; status: string; date: string; rating?: Rating | null; count: number | null }[] };
const format = new Intl.NumberFormat('vi-VN');
const metricLabels: Record<string, string> = {
  records: 'Số lượt / hồ sơ',
  people: 'Số người không trùng',
  unidentified: 'Lượt thiếu mã định danh',
  plans: 'Số kế hoạch',
  uniqueProjects: 'Đề tài không trùng',
  demands: 'Số nhu cầu',
  provinces: 'Số địa phương không trùng',
};

export default function ReportsPage() {
  const [module, setModule] = useState<keyof typeof modules>('research');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [page, setPage] = useState(1);
  const viewer = useQuery({ queryKey: ['me'], queryFn: async () => (await api<{ user: Me }>('/auth/me')).user });
  const view = viewer.data?.permissions.includes('report.view');
  const canExport = viewer.data?.permissions.includes('report.export');
  const validYear = /^\d{4}$/.test(year) && Number(year) >= 2000 && Number(year) <= 9998;
  const params = new URLSearchParams({ module, year });
  const isOutreachDetail = module === 'outreach-results';
  const showDetails = validYear && !!view && ['research', 'inbound', 'outbound'].includes(module);
  const details = useQuery({
    queryKey: ['report-details', module, year, page],
    queryFn: () => api<DetailRows>(`/reports/details?${params}&page=${page}`),
    enabled: showDetails, retry: false,
  });
  const summary = useQuery({ queryKey: ['report-summary', module, year], queryFn: () => api<Summary>(`/reports/summary?${params}`), enabled: !!view && validYear, retry: false });
  const programs = useQuery({
    queryKey: ['report-outreach-programs', year],
    queryFn: () => api<ProgramRow[]>(`/reports/outreach-programs?year=${year}`),
    enabled: !!view && validYear && isOutreachDetail, retry: false,
  });
  const download = useMutation({
    mutationFn: async (kind: 'summary' | 'programs' | 'details') => {
      const paths = { summary: `/reports/summary.csv?${params}`, programs: `/reports/outreach-programs.csv?year=${year}`, details: `/reports/details.csv?${params}&page=${page}` };
      const names = { summary: `bao-cao-${module}-${year}`, programs: `tap-huan-${year}`, details: `chi-tiet-${module}-${year}-trang-${page}` };
      const { blob, filename } = await apiBlob(paths[kind]);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename === 'download' ? `${names[kind]}.csv` : filename;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
  });
  return <div className="space-y-5">
    <header data-screen="reports" className="atlas-header app-page-header">
      <div className="relative z-10 max-w-3xl">
        <p className="eyebrow">TỔNG HỢP · CHỈ TIÊU</p>
        <h1 className="mt-2 font-display text-4xl font-bold text-white sm:text-5xl">Báo cáo tổng hợp</h1>
        <p className="mt-3 max-w-2xl text-base font-medium text-white/90">So sánh theo năm, phân hệ và phạm vi quyền để xem nhanh số lượng, trạng thái và kết quả.</p>
      </div>
    </header>
    {viewer.data && !view && !canExport && <p role="alert">Bạn chưa được cấp quyền báo cáo.</p>}
    {(view || canExport) && <section className="surface-raised space-y-4 p-5 sm:p-7">
      <div className="flex flex-wrap items-end gap-4">
        <label className="block text-sm">Phân hệ<select className="input mt-1" value={module} onChange={(event) => { setModule(event.target.value as keyof typeof modules); setPage(1); download.reset(); }}>
          {Object.entries(modules).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select></label>
        <label className="block text-sm">Năm<input className="input mt-1 w-28" type="number" min={2000} max={9998} value={year} onChange={(event) => { setYear(event.target.value); setPage(1); download.reset(); }} /></label>
        {canExport && <button className="btn-primary" disabled={!validYear || download.isPending} onClick={() => download.mutate('summary')}>Xuất CSV tổng hợp</button>}
        {canExport && isOutreachDetail && <button className="btn-quiet" disabled={!validYear || download.isPending} onClick={() => download.mutate('programs')}>Xuất theo chương trình</button>}
        {canExport && ['research', 'inbound', 'outbound'].includes(module) && <button className="btn-quiet" disabled={!validYear || download.isPending} onClick={() => download.mutate('details')}>Xuất chi tiết — trang {page}</button>}
        {canExport && !view && ['research', 'inbound', 'outbound'].includes(module) && <label className="block text-sm">Trang chi tiết
          <input className="input mt-1 w-28" type="number" min={1} max={10000} value={page}
            onChange={(event) => { setPage(Math.max(1, Math.min(10000, Math.trunc(Number(event.target.value)) || 1))); download.reset(); }} />
        </label>}
      </div>
      <p className="text-sm text-muted">{basis[module]}. Kết quả chỉ gồm dữ liệu trong phạm vi được cấp.</p>
      {summary.isLoading && <p role="status">Đang tổng hợp…</p>}
      {summary.error && <p role="alert" className="text-bad">{summary.error.message}</p>}
      {download.error && <p role="alert" className="text-bad">{download.error.message}</p>}
      {summary.data && <table className="w-full text-sm">
        <thead><tr className="border-b border-line text-left"><th className="py-2">Trạng thái</th><th className="text-right">Số lượng</th></tr></thead>
        <tbody>{summary.data.rows.map((row) => <tr key={row.status} className="border-b border-line"><td className="py-2">{statusLabels[row.status] ?? row.status}</td><td className="text-right tabular-nums">{format.format(row.count)}</td></tr>)}</tbody>
        <tfoot><tr><th className="py-2 text-left">Tổng</th><td className="text-right font-semibold">{format.format(summary.data.total)}</td></tr></tfoot>
      </table>}
      {summary.data?.metrics && <dl className="grid gap-3 border-t border-line pt-4 grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))]">
        {Object.entries(summary.data.metrics).map(([key, value]) => (
          <div key={key} className="rounded-xl border border-line bg-ground/60 px-4 py-3">
            <dt className="text-xs font-medium text-muted">{metricLabels[key] ?? key}</dt>
            <dd className="num mt-1 text-2xl font-bold text-sky-800">{format.format(value)}</dd>
          </div>
        ))}
      </dl>}
      {showDetails && <section className="space-y-3 border-t border-line pt-4">
        <h2 className="font-display text-xl">{module === 'research' ? 'Danh sách đề tài' : module === 'inbound' ? 'Danh sách lượt đăng ký' : 'Danh sách kế hoạch cử đi học'}</h2>
        {details.isLoading && <p role="status">Đang tải chi tiết…</p>}
        {details.error && <p role="alert" className="text-bad">{details.error.message}</p>}
        {details.data?.rows.length === 0 && <p className="text-sm text-muted">Không có hồ sơ để hiển thị.</p>}
        {!!details.data?.rows.length && <div className="overflow-x-auto"><table className="w-full text-sm">
          <thead><tr className="border-b border-line text-left"><th className="p-2">Mã và tên</th><th className="p-2">Ngày</th><th className="p-2">Trạng thái</th>{module === 'research' && <th className="p-2">Xếp loại nghiệm thu</th>}{module === 'outbound' && <th className="p-2">Đề cử</th>}</tr></thead>
          <tbody>{details.data.rows.map((row) => <tr key={row.id} className="border-b border-line">
            <td className="p-2">{row.code && `${row.code} · `}{row.title}</td>
            <td className="p-2">{new Date(row.date).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</td>
            <td className="p-2">{statusLabels[row.status] ?? row.status}</td>
            {module === 'research' && <td className="p-2">{row.rating ? RATING[row.rating] : '—'}</td>}
            {module === 'outbound' && <td className="p-2">{row.count}</td>}
          </tr>)}</tbody>
        </table></div>}
        <div className="flex items-center gap-3 text-sm">
          <button className="btn-quiet" disabled={page <= 1 || details.isFetching} onClick={() => setPage(page - 1)}>Trang trước</button>
          <span>Trang {page}</span>
          <button className="btn-quiet" disabled={page >= 10000 || !details.data?.hasNext || details.isFetching} onClick={() => setPage(page + 1)}>Trang sau</button>
        </div>
      </section>}
      {isOutreachDetail && view && <section className="space-y-2 border-t border-line pt-4">
        <h2 className="font-display text-xl">Kết quả theo chương trình</h2>
        {programs.isLoading && <p role="status">Đang tải chương trình…</p>}
        {programs.error && <p role="alert" className="text-bad">{programs.error.message}</p>}
        {programs.data?.length === 0 && <p className="text-sm text-muted">Không có chương trình đã công bố trong phạm vi của bạn.</p>}
        {!!programs.data?.length && <div className="overflow-x-auto"><table className="w-full text-sm">
          <thead><tr className="border-b border-line text-left">{['Chương trình', 'Đơn vị', 'Ngày bắt đầu', 'Lượt ghi danh', 'Người không trùng', 'Thiếu mã định danh', 'Có mặt', 'Đạt', 'Đã cấp'].map((label) => <th key={label} className="p-2">{label}</th>)}</tr></thead>
          <tbody>{programs.data.map((row) => <tr key={row.id} className="border-b border-line">
            <td className="p-2">{row.title}</td><td className="p-2">{row.organization}</td><td className="p-2">{new Date(row.startsAt).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</td>
            {[row.registered, row.uniquePeople, row.unidentifiedPeople, row.present, row.passed, row.certified].map((value, index) => <td key={index} className="p-2 tabular-nums">{format.format(value)}</td>)}
          </tr>)}</tbody>
        </table></div>}
      </section>}
    </section>}
  </div>;
}
