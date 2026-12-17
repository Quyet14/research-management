'use client';

import { FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, post } from '@/lib/api';
import { Me } from '@/lib/types';

const labels = { DRAFT: 'Bản nháp', SUBMITTED: 'Chờ lãnh đạo duyệt', APPROVED: 'Đã duyệt', PUBLISHED: 'Đang công bố', SUPERSEDED: 'Đã được thay thế' };
const stateStyles = {
  DRAFT: 'border-line bg-ground text-muted',
  SUBMITTED: 'border-amber-200 bg-amber-50 text-amber-800',
  APPROVED: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  PUBLISHED: 'border-brand/20 bg-brand-soft text-brand-dark',
  SUPERSEDED: 'border-stone-200 bg-stone-100 text-stone-600',
};
type Plan = {
  id: string; year: number; revision: number; version: number; direction: string;
  opensAt: string; closesAt: string; targetCount: number; budget: string; state: keyof typeof labels;
};
const actions = { DRAFT: ['submit', 'Trình duyệt'], SUBMITTED: ['approve', 'Phê duyệt'], APPROVED: ['publish', 'Công bố nội bộ'] } as const;
const key = ['research-plans'];

export default function ResearchPlansPage() {
  const client = useQueryClient();
  const user = useQuery({ queryKey: ['me'], queryFn: async () => (await api<{ user: Me }>('/auth/me')).user });
  const plans = useQuery({ queryKey: key, queryFn: () => api<Plan[]>('/research/plans'), enabled: !!user.data && user.data.role !== 'LEARNER' });
  const canManage = user.data?.permissions.includes('research.plan.manage');
  const canApprove = user.data?.permissions.includes('research.plan.approve');
  const canSeeAnyPlan = canManage || canApprove;
  const create = useMutation({
    mutationFn: (input: Record<string, unknown>) => post('/research/plans', input),
    onSuccess: () => client.invalidateQueries({ queryKey: key }),
  });
  const transition = useMutation({
    mutationFn: ({ plan, action }: { plan: Plan; action: string }) => post(`/research/plans/${plan.id}/actions`, { action, expectedVersion: plan.version }),
    onSettled: () => client.invalidateQueries({ queryKey: key }),
  });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    create.mutate({
      year: Number(values.get('year')), direction: values.get('direction'),
      opensAt: new Date(String(values.get('opensAt'))).toISOString(),
      closesAt: new Date(String(values.get('closesAt'))).toISOString(),
      targetCount: Number(values.get('targetCount')), budget: values.get('budget'),
    }, { onSuccess: () => form.reset() });
  }
  return <main className="space-y-7">
    <header data-screen="research-plans" className="atlas-header app-page-header">
      <div className="relative z-10 max-w-3xl">
        <p className="eyebrow">Chu kỳ nghiên cứu · Điều phối hằng năm</p>
        <h1 className="mt-2 font-display text-4xl font-bold leading-tight tracking-tight text-white sm:text-5xl">Kế hoạch NCKH</h1>
        <p className="mt-3 max-w-2xl text-base font-medium leading-7 text-white/90">
          Định hướng ưu tiên, chỉ tiêu và thời gian tiếp nhận đề tài của bệnh viện — thống nhất trước khi mở đăng ký.
        </p>
        <div className="mt-6 flex flex-wrap gap-2 text-xs font-medium">
          <span className="rounded-full border border-white/20 bg-white/[.08] px-3 py-1.5">01 · Lập kế hoạch</span>
          <span className="rounded-full border border-white/20 bg-white/[.08] px-3 py-1.5">02 · Lãnh đạo phê duyệt</span>
          <span className="rounded-full border border-white/20 bg-white/[.08] px-3 py-1.5">03 · Công bố đăng ký</span>
        </div>
      </div>
      <div className="pointer-events-none absolute -bottom-16 right-10 hidden h-48 w-48 rounded-full border border-white/10 sm:block" />
      <div className="pointer-events-none absolute -bottom-10 right-20 hidden h-36 w-36 rounded-full border border-white/10 sm:block" />
    </header>

    {user.data?.role === 'LEARNER' && <div role="alert" className="surface-raised border-l-4 border-l-warn p-4 text-sm text-muted">Danh mục kế hoạch NCKH dành cho cán bộ nội viện.</div>}

    {canManage && <section className="surface-raised overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line/70 px-5 py-5 sm:px-7">
        <div>
          <p className="eyebrow">BƯỚC 1 · KHỞI TẠO</p>
          <h2 className="mt-1 font-display text-2xl text-ink">Lập kế hoạch mới</h2>
          <p className="mt-1 max-w-2xl text-sm text-muted">Thông tin này sẽ làm căn cứ để cán bộ đăng ký đề tài trong thời gian được công bố.</p>
        </div>
        <span className="rounded-full border border-brand/15 bg-brand-soft px-3 py-1.5 text-xs font-semibold text-brand-dark">Người lập: Phòng NCKH</span>
      </div>
      <form onSubmit={submit} className="grid gap-x-5 gap-y-4 p-5 sm:grid-cols-2 sm:p-7">
        <label className="label">Năm kế hoạch<input className="input mt-1" type="number" name="year" min="2000" max="9999" defaultValue={new Date().getFullYear()} required /></label>
        <label className="label">Chỉ tiêu đề tài<input className="input mt-1" type="number" name="targetCount" min="1" max="1000000" placeholder="Ví dụ: 20" required /><span className="mt-1 block text-xs font-normal text-muted">Số lượng đề tài dự kiến tiếp nhận.</span></label>
        <label className="label">Bắt đầu nhận đăng ký<input className="input mt-1" type="datetime-local" name="opensAt" required /><span className="mt-1 block text-xs font-normal text-muted">Chủ nhiệm có thể nộp đề tài từ thời điểm này.</span></label>
        <label className="label">Hạn cuối nhận đăng ký<input className="input mt-1" type="datetime-local" name="closesAt" required /><span className="mt-1 block text-xs font-normal text-muted">Sau thời điểm này, hệ thống đóng đăng ký.</span></label>
        <label className="label">Tổng kinh phí dự kiến<input className="input mt-1" name="budget" inputMode="decimal" pattern="[0-9]{1,16}([.][0-9]{1,2})?" placeholder="Ví dụ: 40000000" required /><span className="mt-1 block text-xs font-normal text-muted">Nhập số tiền bằng đồng, không cần dấu phân cách.</span></label>
        <label className="label sm:col-span-2">Định hướng nghiên cứu<textarea className="input mt-1 min-h-28" name="direction" minLength={3} maxLength={10000} placeholder="Nêu lĩnh vực ưu tiên, vấn đề cần giải quyết và định hướng nghiên cứu của năm…" required /><span className="mt-1 block text-xs font-normal text-muted">Mô tả rõ để các đơn vị xây dựng đề xuất phù hợp.</span></label>
        <div className="flex flex-wrap items-center gap-3 border-t border-line/70 pt-4 sm:col-span-2">
          <button className="btn-primary min-w-40" disabled={create.isPending}>{create.isPending ? 'Đang lưu kế hoạch…' : 'Lưu bản nháp'}</button>
          <p className="text-xs text-muted">Bản nháp chưa mở đăng ký. Bạn có thể trình duyệt sau khi rà soát.</p>
          {create.error && <p role="alert" className="w-full rounded-xl border border-bad/15 bg-bad-soft px-3 py-2 text-sm text-bad">{create.error.message}</p>}
        </div>
      </form>
    </section>}

    {plans.isLoading && <div role="status" className="surface-raised p-6 text-sm text-muted">Đang tải danh sách kế hoạch…</div>}
    {plans.error && <p role="alert" className="rounded-xl border border-bad/15 bg-bad-soft p-4 text-sm text-bad">{plans.error.message}</p>}
    {transition.error && <p role="alert" className="rounded-xl border border-bad/15 bg-bad-soft p-4 text-sm text-bad">{transition.error.message}</p>}

    {plans.data?.length === 0 && <section className="surface-raised relative overflow-hidden p-7 sm:p-9">
      <div className="absolute -right-8 -top-10 h-40 w-40 rounded-full border-[24px] border-brand-soft/60" aria-hidden="true" />
      <div className="relative max-w-2xl">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-soft text-brand">
          <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" /><path strokeLinecap="round" d="M8 7h8M8 11h6" /></svg>
        </span>
        <p className="eyebrow mt-5">{canSeeAnyPlan ? 'CHƯA CÓ DỮ LIỆU' : 'ĐANG CHỜ KẾ HOẠCH'}</p>
        <h2 className="mt-1 font-display text-2xl text-ink">{canSeeAnyPlan ? 'Chưa có kế hoạch nghiên cứu nào' : 'Phòng NCKH chưa công bố kế hoạch'}</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          {canSeeAnyPlan
            ? 'Khi kế hoạch được lập, trình duyệt và công bố, thông tin sẽ xuất hiện tại đây.'
            : 'Kế hoạch hằng năm do Phòng Nghiên cứu khoa học lập, lãnh đạo phê duyệt rồi công bố. Bạn có thể lưu đề tài ở dạng nháp trong lúc chờ kế hoạch mở đăng ký.'}
        </p>
        {!canSeeAnyPlan && <p className="mt-4 inline-flex items-center gap-2 rounded-xl border border-line/80 bg-ground/70 px-3 py-2 text-xs font-medium text-muted"><span className="h-1.5 w-1.5 rounded-full bg-warn" />Cần hỗ trợ? Liên hệ Cán bộ phòng NCKH.</p>}
      </div>
    </section>}

    {plans.data && plans.data.length > 0 && <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="eyebrow">DANH MỤC ĐIỀU PHỐI</p><h2 className="mt-1 font-display text-2xl text-ink">Các kế hoạch nghiên cứu</h2></div>
        <span className="rounded-full border border-line bg-paper px-3 py-1.5 text-xs font-medium text-muted">{plans.data.length} kế hoạch</span>
      </div>
      <div className="grid gap-4 xl:grid-cols-2">{plans.data.map((plan) => {
        const next = plan.state in actions ? actions[plan.state as keyof typeof actions] : undefined;
        const canAct = next && (next[0] === 'approve' ? canApprove : canManage);
        return <article key={plan.id} className="surface-raised group overflow-hidden transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_42px_rgba(31,57,43,.1)]">
          <div className="h-1 bg-gradient-to-r from-brand via-[#9b9a64] to-transparent" />
          <div className="space-y-4 p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><p className="eyebrow">KẾ HOẠCH NGHIÊN CỨU · PHIÊN BẢN {plan.revision}</p><h3 className="mt-1 font-display text-3xl text-ink">{plan.year}</h3></div>
              <span className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${stateStyles[plan.state]}`}>{labels[plan.state]}</span>
            </div>
            <p className="whitespace-pre-wrap break-words text-sm leading-6 text-muted">{plan.direction}</p>
            <div className="grid gap-3 rounded-xl bg-ground/80 p-4 sm:grid-cols-2">
              <Info label="Thời gian đăng ký" value={`${new Date(plan.opensAt).toLocaleDateString('vi-VN')} – ${new Date(plan.closesAt).toLocaleDateString('vi-VN')}`} />
              <Info label="Chỉ tiêu" value={`${new Intl.NumberFormat('vi-VN').format(plan.targetCount)} đề tài`} />
              <Info label="Dự toán" value={`${new Intl.NumberFormat('vi-VN').format(Number(plan.budget))} ₫`} />
            </div>
            {canAct && <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line/70 pt-4">
              <p className="text-xs text-muted">{next[0] === 'submit' ? 'Kế hoạch sẽ được gửi lãnh đạo xem xét.' : next[0] === 'approve' ? 'Xác nhận nội dung trước khi công bố.' : 'Mở kế hoạch cho cán bộ đăng ký đề tài.'}</p>
              <button className="btn-quiet" disabled={transition.isPending} onClick={() => transition.mutate({ plan, action: next[0] })}>{transition.isPending ? 'Đang cập nhật…' : next[1]}</button>
            </div>}
          </div>
        </article>;
      })}</div>
    </section>}
  </main>;
}

function Info({ label, value }: { label: string; value: string }) {
  return <div><p className="text-xs font-bold uppercase tracking-[.1em] text-muted">{label}</p><p className="mt-1 text-base font-semibold text-ink">{value}</p></div>;
}
