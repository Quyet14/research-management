'use client';
import { OutreachRoster } from './outreach-roster';

import { FormEvent, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, post, postForm } from '@/lib/api';
import { Me } from '@/lib/types';

type Region = { id: string; code: string; name: string; organizations: { id: string; code: string; name: string }[] };
type Demand = { id: string; year: number; topic: string; objectives: string; expectedCount: number; durationHours: number; organization: { name: string } };
const fields = 'input mt-1';

export default function OutreachPage() {
  const cache = useQueryClient();
  const me = useQuery({ queryKey: ['me'], queryFn: async () => (await api<{ user: Me }>('/auth/me')).user });
  const directory = useQuery({ queryKey: ['outreach-directory'], queryFn: () => api<Region[]>('/outreach/directory'), retry: false });
  const demands = useQuery({ queryKey: ['outreach-demands'], queryFn: () => api<ReviewedDemand[]>('/outreach/demands'), retry: false });
  const save = useMutation({
    mutationFn: ({ path, body }: { path: string; body: Record<string, unknown> }) => post(`/outreach/${path}`, body),
    onSuccess: async () => {
      await Promise.all([cache.invalidateQueries({ queryKey: ['outreach-directory'] }), cache.invalidateQueries({ queryKey: ['outreach-demands'] })]);
    },
  });
  function submit(event: FormEvent<HTMLFormElement>, path: string) {
    event.preventDefault();
    const form = event.currentTarget;
    const body: Record<string, unknown> = Object.fromEntries(new FormData(form));
    if (path === 'demands') {
      for (const key of ['year', 'expectedCount', 'durationHours']) body[key] = Number(body[key]);
      if (!body.budget) delete body.budget;
    }
    save.mutate({ path, body }, { onSuccess: () => form.reset() });
  }
  const canManage = me.data?.permissions.includes('outreach.directory.manage');
  const canSubmit = me.data?.permissions.includes('outreach.demand.submit');
  return <main className="space-y-5">
    <header data-screen="outreach" className="atlas-header app-page-header">
      <div className="relative z-10 max-w-3xl">
        <p className="eyebrow">LIÊN ĐỐI TƯỢNG · TẬP HUẤN NGOẠI VIỆN</p>
        <h1 className="mt-2 font-display text-4xl font-bold text-white sm:text-5xl">Chỉ đạo tuyến</h1>
        <p className="mt-3 max-w-2xl text-base font-medium text-white/90">Quản lý địa bàn, nhu cầu, chương trình, người tham dự và kinh phí theo một luồng rõ ràng.</p>
      </div>
    </header>
    {(save.error || directory.error || demands.error) && <p role="alert" className="text-sm text-bad">{(save.error ?? directory.error ?? demands.error)?.message}</p>}
    {canManage && <div className="grid gap-4 md:grid-cols-2">
      <form className="surface-raised space-y-3 p-5" onSubmit={(e) => submit(e, 'provinces')}>
        <h2 className="font-display text-xl">Thêm địa phương</h2>
        <label className="block">Mã địa bàn<input className={fields} name="code" required pattern="[A-Za-z0-9-]{1,40}" /></label>
        <label className="block">Tên địa phương<input className={fields} name="name" required maxLength={200} /></label>
        <button className="btn-primary" disabled={save.isPending}>Lưu địa phương</button>
      </form>
      <form className="surface-raised space-y-3 p-5" onSubmit={(e) => submit(e, 'organizations')}>
        <h2 className="font-display text-xl">Thêm đơn vị</h2>
        <label className="block">Địa phương<select className={fields} name="provinceId" required><option value="">Chọn địa phương</option>{directory.data?.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</select></label>
        <label className="block">Mã đơn vị<input className={fields} name="code" required pattern="[A-Za-z0-9-]{1,40}" /></label>
        <label className="block">Tên đơn vị<input className={fields} name="name" required maxLength={250} /></label>
        <label className="block">Đầu mối liên hệ<input className={fields} name="contact" maxLength={250} /></label>
        <button className="btn-primary" disabled={save.isPending}>Lưu đơn vị</button>
      </form>
    </div>}
    {canSubmit && <form className="surface-raised grid gap-3 p-5 sm:grid-cols-2" onSubmit={(e) => submit(e, 'demands')}>
      <h2 className="font-display text-xl sm:col-span-2">Đăng ký nhu cầu</h2>
      <label>Đơn vị<select className={fields} name="organizationId" required><option value="">Chọn đơn vị</option>{directory.data?.map((region) => <optgroup label={region.name} key={region.id}>{region.organizations.map((org) => <option key={org.id} value={org.id}>{org.name}</option>)}</optgroup>)}</select></label>
      <label>Năm<input className={fields} name="year" type="number" required min={2000} max={9999} defaultValue={new Date().getFullYear()} /></label>
      <label>Chuyên đề<input className={fields} name="topic" required minLength={3} maxLength={250} /></label>
      <label>Số người dự kiến<input className={fields} name="expectedCount" type="number" min={1} max={1000000} required /></label>
      <label>Thời lượng (giờ)<input className={fields} name="durationHours" type="number" min={1} max={10000} required /></label>
      <label>Dự toán (₫, không bắt buộc)<input className={fields} name="budget" inputMode="decimal" pattern="[0-9]{1,16}([.][0-9]{1,2})?" /></label>
      <label className="sm:col-span-2">Mục tiêu<textarea className={fields} name="objectives" required minLength={3} maxLength={10000} /></label>
      <div><button className="btn-primary" disabled={save.isPending}>Gửi nhu cầu</button></div>
    </form>}
    <section className="surface-raised space-y-3 p-5">
      <h2 className="font-display text-xl">Nhu cầu đã đăng ký</h2>
      {demands.isLoading && <p role="status">Đang tải…</p>}
      {demands.data?.length === 0 && <p className="text-muted">Chưa có nhu cầu trong phạm vi được cấp.</p>}
      {demands.data?.map((row) => <article key={row.id} className="border-t border-line pt-3">
        <h3 className="font-medium">{row.topic}</h3>
        <p className="text-sm text-muted">{row.organization.name} · {row.year} · {row.expectedCount} người · {row.durationHours} giờ</p>
        <p className="mt-1 whitespace-pre-wrap break-words text-sm">{row.objectives}</p>
        <p className="mt-2 text-sm">{demandStatus[row.status]}</p>
        {row.reviewNote && <p className="text-sm text-muted">{row.reviewNote}</p>}
        {me.data?.permissions.includes('outreach.program.manage') && row.status === 'SUBMITTED' &&
          <DemandReview id={row.id} />}
      </article>)}
    </section>
    <OutreachPrograms demands={demands.data ?? []} permissions={me.data?.permissions ?? []} />
  </main>;
}

const demandStatus = { SUBMITTED: 'Chờ duyệt', APPROVED: 'Đã duyệt', REJECTED: 'Từ chối' };
type ReviewedDemand = Demand & { status: keyof typeof demandStatus; reviewNote: string | null };
type Speaker = { id: string; fullName: string; jobTitle: string | null; organization: string | null; email: string | null };
type Material = { id: string; title: string; description: string | null; url: string | null; sessionId: string | null; protectedFile: boolean };
type OutreachSession = { id: string; title: string; topic: string; startsAt: string; endsAt: string; venue: string | null; speakers: { speaker: Speaker }[]; materials: Material[] };
type BudgetLine = { id: string; category: string; description: string; plannedAmount: string; actualAmount: string | null; referenceNo: string | null; reconciledById: string | null; reconciledAt: string | null };
type Program = {
  id: string; title: string; venue: string; startsAt: string; endsAt: string; capacity: number; publishedAt: string | null;
  budgetTotal: number | null; canManageBudget: boolean; canReconcileBudget: boolean;
  speakers: Speaker[]; sessions: OutreachSession[]; materials: Material[]; budgetLines: BudgetLine[];
};

function DemandReview({ id }: { id: string }) {
  const client = useQueryClient();
  const review = useMutation({
    mutationFn: (data: { status: string; note: FormDataEntryValue | null }) => post(`/outreach/demands/${id}/review`, data),
    onSettled: () => client.invalidateQueries({ queryKey: ['outreach-demands'] }),
  });
  return <form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={(event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    review.mutate({ status: String(data.get('status')), note: data.get('note') });
  }}>
    <label className="text-sm">Kết quả<select name="status" className={fields}><option value="APPROVED">Duyệt</option><option value="REJECTED">Từ chối</option></select></label>
    <label className="text-sm">Ghi chú<input className={fields} name="note" minLength={3} maxLength={2000} required /></label>
    <button className="btn-quiet" disabled={review.isPending}>Lưu kết quả</button>
    {review.error && <p role="alert" className="text-sm text-bad">{review.error.message}</p>}
  </form>;
}

function OutreachPrograms({ demands, permissions }: { demands: ReviewedDemand[]; permissions: string[] }) {
  const manage = permissions.includes('outreach.program.manage');
  const client = useQueryClient();
  const programs = useQuery({ queryKey: ['outreach-programs'], queryFn: () => api<Program[]>('/outreach/programs'), retry: false });
  const refresh = () => client.invalidateQueries({ queryKey: ['outreach-programs'] });
  const create = useMutation({ mutationFn: (data: Record<string, unknown>) => post('/outreach/programs', data), onSuccess: refresh });
  const publish = useMutation({ mutationFn: (id: string) => post(`/outreach/programs/${id}/publish`), onSettled: refresh });
  return <section className="surface-raised space-y-4 p-5">
    <h2 className="font-display text-xl">Chương trình tập huấn</h2>
    {manage && <form className="grid gap-3 sm:grid-cols-2" onSubmit={(event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const data = new FormData(form);
      create.mutate({
        demandId: data.get('demandId'), title: data.get('title'), venue: data.get('venue'), capacity: Number(data.get('capacity')),
        startsAt: new Date(String(data.get('startsAt'))).toISOString(), endsAt: new Date(String(data.get('endsAt'))).toISOString(),
      }, { onSuccess: () => form.reset() });
    }}>
      <label>Nhu cầu đã duyệt<select className={fields} name="demandId" required><option value="">Chọn nhu cầu</option>{demands.filter((row) => row.status === 'APPROVED').map((row) => <option key={row.id} value={row.id}>{row.organization.name} · {row.topic}</option>)}</select></label>
      <label>Tên chương trình<input className={fields} name="title" minLength={3} maxLength={250} required /></label>
      <label>Địa điểm<input className={fields} name="venue" minLength={2} maxLength={250} required /></label>
      <label>Số chỗ<input className={fields} type="number" name="capacity" min={1} max={1000000} required /></label>
      <label>Bắt đầu<input className={fields} type="datetime-local" name="startsAt" required /></label>
      <label>Kết thúc<input className={fields} type="datetime-local" name="endsAt" required /></label>
      <div><button className="btn-primary" disabled={create.isPending}>Lưu nháp chương trình</button></div>
    </form>}
    {(create.error || publish.error || programs.error) && <p role="alert" className="text-sm text-bad">{(create.error ?? publish.error ?? programs.error)?.message}</p>}
    {programs.isLoading && <p role="status">Đang tải chương trình…</p>}
    {programs.data?.length === 0 && <p className="text-sm text-muted">Chưa có chương trình trong phạm vi được cấp.</p>}
    {programs.data?.map((row) => <article key={row.id} className="space-y-3 border-t border-line pt-3">
      <div className="flex flex-wrap justify-between gap-3">
        <div><h3 className="font-medium">{row.title}</h3><p className="text-sm text-muted">{row.venue} · {new Date(row.startsAt).toLocaleString('vi-VN')} – {new Date(row.endsAt).toLocaleString('vi-VN')} · {row.capacity} chỗ</p><p className="text-sm">{row.publishedAt ? 'Đã công bố' : 'Nháp'}</p></div>
        <div className="flex flex-wrap gap-2">
          {manage && !row.publishedAt && <button className="btn-quiet" disabled={publish.isPending} onClick={() => publish.mutate(row.id)}>Công bố</button>}
          {row.publishedAt && <OutreachRoster program={row} permissions={permissions} />}
        </div>
      </div>
      <OutreachProgramDetails program={row} canManage={manage} />
    </article>)}
  </section>;
}

function OutreachProgramDetails({ program, canManage }: { program: Program; canManage: boolean }) {
  const cache = useQueryClient();
  const [speaker, setSpeaker] = useState({ fullName: '', jobTitle: '', organization: '', email: '' });
  const [session, setSession] = useState({ title: '', topic: '', startsAt: '', endsAt: '', venue: '' });
  const [speakerIds, setSpeakerIds] = useState<string[]>([]);
  const [materialSessionId, setMaterialSessionId] = useState('');
  const [materialFileError, setMaterialFileError] = useState('');
  const [budgetLine, setBudgetLine] = useState({ category: '', description: '', plannedAmount: '' });
  const [reconciliation, setReconciliation] = useState<Record<string, { actualAmount: string; referenceNo: string }>>({});
  const [error, setError] = useState('');
  const save = useMutation({
    mutationFn: ({ kind, body }: { kind: string; body: Record<string, unknown> }) => post(`/outreach/programs/${program.id}/${kind}`, body),
    onSuccess: async () => { setError(''); await cache.invalidateQueries({ queryKey: ['outreach-programs'] }); },
    onError: (e) => setError(e instanceof Error ? e.message : 'Không lưu được thông tin chương trình.'),
  });
  const uploadMaterial = useMutation({
    mutationFn: (form: FormData) => postForm(`/outreach/programs/${program.id}/material-files`, form),
    onSuccess: async () => { setMaterialFileError(''); await cache.invalidateQueries({ queryKey: ['outreach-programs'] }); },
    onError: (e) => setMaterialFileError(e instanceof Error ? e.message : 'Không tải được tệp học liệu.'),
  });
  const date = (value: string) => new Date(value).toISOString();
  return <details className="rounded-xl border border-line bg-ground/40 p-4">
    <summary className="font-semibold text-brand-dark">Báo cáo viên, lịch buổi, học liệu và kinh phí</summary>
    <div className="mt-4 grid gap-4 lg:grid-cols-2">
      <section className="space-y-3">
        <h4 className="font-semibold">Báo cáo viên ({program.speakers.length})</h4>
        <ul className="space-y-2 text-sm">{program.speakers.map((row) => <li key={row.id} className="rounded-lg bg-paper p-3">
          <strong>{row.fullName}</strong><span className="text-muted"> · {[row.jobTitle, row.organization, row.email].filter(Boolean).join(' · ')}</span>
        </li>)}</ul>
        {canManage && <form className="grid gap-2 sm:grid-cols-2" onSubmit={(event) => {
          event.preventDefault();
          save.mutate({ kind: 'speakers', body: speaker }, { onSuccess: () => setSpeaker({ fullName: '', jobTitle: '', organization: '', email: '' }) });
        }}>
          <input className="input" required minLength={2} placeholder="Họ tên báo cáo viên" value={speaker.fullName} onChange={(e) => setSpeaker({ ...speaker, fullName: e.target.value })} />
          <input className="input" placeholder="Chức danh" value={speaker.jobTitle} onChange={(e) => setSpeaker({ ...speaker, jobTitle: e.target.value })} />
          <input className="input" placeholder="Đơn vị công tác" value={speaker.organization} onChange={(e) => setSpeaker({ ...speaker, organization: e.target.value })} />
          <input className="input" type="email" placeholder="Email" value={speaker.email} onChange={(e) => setSpeaker({ ...speaker, email: e.target.value })} />
          <button className="btn-quiet sm:col-span-2" disabled={save.isPending}>Thêm báo cáo viên</button>
        </form>}
      </section>
      <section className="space-y-3">
        <h4 className="font-semibold">Lịch từng buổi ({program.sessions.length})</h4>
        <ul className="space-y-2 text-sm">{program.sessions.map((row) => <li key={row.id} className="rounded-lg bg-paper p-3">
          <strong>{row.title}</strong><p>{row.topic}</p><p className="text-xs text-muted">{new Date(row.startsAt).toLocaleString('vi-VN')} – {new Date(row.endsAt).toLocaleTimeString('vi-VN')} · {row.venue ?? program.venue}</p>
          <p className="text-xs text-brand-dark">{row.speakers.map((link) => link.speaker.fullName).join(', ') || 'Chưa gán báo cáo viên'}</p>
          {row.materials.map((item) => <p key={item.id}><MaterialLink item={item} /></p>)}
        </li>)}</ul>
        {canManage && <form className="grid gap-2" onSubmit={(event) => {
          event.preventDefault();
          save.mutate({ kind: 'sessions', body: { ...session, startsAt: date(session.startsAt), endsAt: date(session.endsAt), speakerIds } }, {
            onSuccess: () => { setSession({ title: '', topic: '', startsAt: '', endsAt: '', venue: '' }); setSpeakerIds([]); },
          });
        }}>
          <input className="input" required minLength={3} placeholder="Tên buổi" value={session.title} onChange={(e) => setSession({ ...session, title: e.target.value })} />
          <textarea className="input min-h-16" required minLength={3} placeholder="Chủ đề / nội dung" value={session.topic} onChange={(e) => setSession({ ...session, topic: e.target.value })} />
          <div className="grid gap-2 sm:grid-cols-2"><input className="input" type="datetime-local" required value={session.startsAt} onChange={(e) => setSession({ ...session, startsAt: e.target.value })} /><input className="input" type="datetime-local" required value={session.endsAt} onChange={(e) => setSession({ ...session, endsAt: e.target.value })} /></div>
          <input className="input" placeholder="Địa điểm (nếu khác)" value={session.venue} onChange={(e) => setSession({ ...session, venue: e.target.value })} />
          {program.speakers.length > 0 && <fieldset className="flex flex-wrap gap-3 text-sm"><legend className="text-muted">Báo cáo viên</legend>{program.speakers.map((row) => <label key={row.id} className="inline-flex items-center gap-1"><input type="checkbox" checked={speakerIds.includes(row.id)} onChange={(e) => setSpeakerIds(e.target.checked ? [...speakerIds, row.id] : speakerIds.filter((id) => id !== row.id))} />{row.fullName}</label>)}</fieldset>}
          <button className="btn-quiet" disabled={save.isPending}>Thêm buổi học</button>
        </form>}
      </section>
      <section className="space-y-3">
        <h4 className="font-semibold">Học liệu</h4>
        <ul className="space-y-2 text-sm">{program.materials.map((row) => <li key={row.id} className="rounded-lg bg-paper p-3">
          <MaterialLink item={row} />{row.description && <p className="text-muted">{row.description}</p>}
        </li>)}</ul>
        {canManage && <form className="grid gap-2 rounded-lg border border-line bg-paper p-3" onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const data = new FormData(form);
          if (materialSessionId) data.set('sessionId', materialSessionId);
          else data.delete('sessionId');
          uploadMaterial.mutate(data, { onSuccess: () => form.reset() });
        }}>
          <p className="text-sm font-semibold text-ink">Tải PDF vào kho riêng có kiểm soát quyền</p>
          <select className="input" value={materialSessionId} onChange={(e) => setMaterialSessionId(e.target.value)}><option value="">Học liệu chung chương trình</option>{program.sessions.map((row) => <option key={row.id} value={row.id}>{row.title}</option>)}</select>
          <input className="input" name="title" required minLength={2} maxLength={250} placeholder="Tên học liệu" />
          <input className="input" name="description" maxLength={5000} placeholder="Mô tả (không bắt buộc)" />
          <input className="input" name="file" type="file" accept="application/pdf,.pdf" required />
          <button className="btn-quiet" disabled={uploadMaterial.isPending}>Tải PDF học liệu</button>
          {materialFileError && <p role="alert" className="text-sm text-bad">{materialFileError}</p>}
        </form>}
      </section>
      <section className="space-y-3">
        <h4 className="font-semibold">{program.canManageBudget || program.canReconcileBudget
          ? `Kinh phí — tổng ghi nhận ${(program.budgetTotal ?? 0).toLocaleString('vi-VN')} ₫`
          : 'Kinh phí'}</h4>
        {!program.canManageBudget && !program.canReconcileBudget && <p className="text-sm text-muted">Thông tin kinh phí chỉ hiển thị với tài khoản được cấp quyền tài chính.</p>}
        <ul className="space-y-2 text-sm">{program.budgetLines.map((row) => <li key={row.id} className="rounded-lg bg-paper p-3">
          <strong>{row.category}</strong><p>{row.description}</p><p className="num text-muted">Dự kiến {Number(row.plannedAmount).toLocaleString('vi-VN')} ₫{row.actualAmount ? ` · Thực chi ${Number(row.actualAmount).toLocaleString('vi-VN')} ₫` : ''}{row.referenceNo ? ` · Chứng từ ${row.referenceNo}` : ''}{row.reconciledAt ? ` · Đối soát ${new Date(row.reconciledAt).toLocaleString('vi-VN')}` : ''}</p>
          {program.canReconcileBudget && <form className="mt-2 grid gap-2 sm:grid-cols-3" onSubmit={(event) => {
            event.preventDefault();
            save.mutate({ kind: `budget-lines/${row.id}/reconcile`, body: reconciliation[row.id] }, {
              onSuccess: () => setReconciliation((current) => ({ ...current, [row.id]: { actualAmount: '', referenceNo: '' } })),
            });
          }}>
            <input className="input" type="number" min="0" step="0.01" required placeholder="Thực chi (₫)" value={reconciliation[row.id]?.actualAmount ?? ''} onChange={(e) => setReconciliation({ ...reconciliation, [row.id]: { ...reconciliation[row.id], actualAmount: e.target.value } })} />
            <input className="input" required maxLength={100} placeholder="Số chứng từ kế toán" value={reconciliation[row.id]?.referenceNo ?? ''} onChange={(e) => setReconciliation({ ...reconciliation, [row.id]: { ...reconciliation[row.id], referenceNo: e.target.value } })} />
            <button className="btn-quiet" disabled={save.isPending}>Ghi nhận đối soát</button>
          </form>}
        </li>)}</ul>
        {program.canManageBudget && <form className="grid gap-2 sm:grid-cols-2" onSubmit={(event) => {
          event.preventDefault();
          save.mutate({ kind: 'budget-lines', body: budgetLine }, {
            onSuccess: () => setBudgetLine({ category: '', description: '', plannedAmount: '' }),
          });
        }}>
          <input className="input" required placeholder="Khoản mục" value={budgetLine.category} onChange={(e) => setBudgetLine({ ...budgetLine, category: e.target.value })} />
          <input className="input" required placeholder="Nội dung chi" value={budgetLine.description} onChange={(e) => setBudgetLine({ ...budgetLine, description: e.target.value })} />
          <input className="input" type="number" min="0" step="0.01" required placeholder="Dự toán (₫)" value={budgetLine.plannedAmount} onChange={(e) => setBudgetLine({ ...budgetLine, plannedAmount: e.target.value })} />
          <button className="btn-quiet sm:col-span-2" disabled={save.isPending}>Ghi khoản kinh phí</button>
        </form>}
      </section>
    </div>
    {error && <p role="alert" className="mt-3 rounded-lg bg-bad-soft p-3 text-sm text-bad">{error}</p>}
  </details>;
}

function MaterialLink({ item }: { item: Material }) {
  if (item.protectedFile) return <a className="font-semibold text-brand underline" href={`/api/v1/outreach/materials/${item.id}/file`}>{item.title} · Tải bản PDF có kiểm soát</a>;
  if (item.url) return <a className="font-semibold text-brand underline" href={item.url} target="_blank" rel="noreferrer">{item.title} · Liên kết ngoài, quyền do kho đích kiểm soát</a>;
  return <span className="font-semibold text-ink">{item.title} · Tệp chưa khả dụng</span>;
}
