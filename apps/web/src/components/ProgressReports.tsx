'use client';

import { FormEvent, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, api, post } from '@/lib/api';
import { fmtDate } from '@/lib/status';
import { ProgressReport, ProjectFile } from '@/lib/types';

type Values = { fileId?: string; period: string; percentComplete: number; achievements: string; issues: string; nextPeriodPlan: string };
const empty: Values = { period: '', percentComplete: 0, achievements: '', issues: '', nextPeriodPlan: '' };

export default function ProgressReports({ files, projectId, isPI, inProgress }: { files: ProjectFile[]; projectId: string; isPI: boolean; inProgress: boolean }) {
  const qc = useQueryClient();
  const [values, setValues] = useState<Values>(empty);
  const reports = useQuery({ queryKey: ['progress-reports', projectId], queryFn: () => api<ProgressReport[]>(`/projects/${projectId}/progress-reports`) });
  const submit = useMutation({
    mutationFn: (body: Values) => post<ProgressReport[]>(`/projects/${projectId}/progress-reports`, { ...body,
      ...(body.fileId ? { achievements: 'Xem kết quả trong báo cáo đính kèm', nextPeriodPlan: 'Xem kế hoạch trong báo cáo đính kèm' } : {}),
      fileId: body.fileId || undefined, issues: body.issues || undefined }),
    onSuccess: (items) => { qc.setQueryData(['progress-reports', projectId], items); setValues(empty); },
  });
  const set = (key: keyof Values, value: string | number) => setValues((v) => ({ ...v, [key]: value }));
  const onSubmit = (e: FormEvent) => { e.preventDefault(); submit.mutate(values); };

  return <section className="surface-raised p-5 sm:p-7">
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <div><p className="eyebrow">THEO DÕI THỰC HIỆN</p><h2 className="mt-1 font-display text-xl">Báo cáo tiến độ</h2></div>
      <span className="text-sm text-muted">{reports.data?.length ?? 0} kỳ báo cáo</span>
    </div>
    {reports.isError && <p role="alert" className="mt-3 text-sm text-bad">Không tải được báo cáo tiến độ.</p>}
    <ol className="mt-4 space-y-3">
      {reports.data?.map((r) => <li key={r.id} className="rounded-xl border border-line p-4">
        {r.fileId && <a className="text-brand underline" href={'/api/v1/projects/files/' + r.fileId}>PL10 · Tải báo cáo đã nộp</a>}
        <div className="flex flex-wrap items-center justify-between gap-2"><strong>{r.period}</strong><span className="num text-sm text-muted">{r.percentComplete}% · {fmtDate(r.submittedAt)}</span></div>
        <p className="mt-3 text-sm"><span className="font-medium">Kết quả: </span>{r.achievements}</p>
        {r.issues && <p className="mt-2 text-sm text-warn"><span className="font-medium">Vướng mắc: </span>{r.issues}</p>}
        <p className="mt-2 text-sm"><span className="font-medium">Kỳ tiếp theo: </span>{r.nextPeriodPlan}</p>
      </li>)}
      {reports.data?.length === 0 && <li className="rounded-xl bg-ground px-4 py-5 text-center text-sm text-muted">Chưa có báo cáo tiến độ.</li>}
    </ol>
    {isPI && inProgress && <form onSubmit={onSubmit} className="mt-5 space-y-3 border-t border-line pt-5">
      <h3 className="text-sm font-semibold">Gửi báo cáo kỳ mới</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="label">Kỳ báo cáo<input className="input mt-1" required maxLength={80} placeholder="Ví dụ: 2026-Q4" value={values.period} onChange={(e) => set('period', e.target.value)} /></label>
        <label className="label">Hoàn thành (%)<input className="input mt-1" type="number" min={0} max={100} required value={values.percentComplete} onChange={(e) => set('percentComplete', Number(e.target.value))} /></label>
      </div>
      <label>PL10 · Báo cáo tình hình thực hiện đề tài
        <select className="input" value={values.fileId ?? ''} onChange={e => set('fileId', e.target.value)}>
          <option value="">Chọn bản đã tải lên ở Tệp đính kèm (nếu có)</option>
          {files.map(file => <option key={file.id} value={file.id}>{file.originalName}</option>)}
        </select>
      </label>
      {!values.fileId && <>
      <label className="label">Kết quả thực hiện<textarea className="input mt-1 min-h-20" required minLength={10} maxLength={10000} value={values.achievements} onChange={(e) => set('achievements', e.target.value)} /></label>
      <label className="label">Khó khăn, vướng mắc<textarea className="input mt-1 min-h-16" maxLength={10000} value={values.issues} onChange={(e) => set('issues', e.target.value)} /></label>
      <label className="label">Kế hoạch kỳ tiếp theo<textarea className="input mt-1 min-h-20" required minLength={10} maxLength={10000} value={values.nextPeriodPlan} onChange={(e) => set('nextPeriodPlan', e.target.value)} /></label>
      </>}
      {submit.error && <p role="alert" className="text-sm text-bad">{(submit.error as ApiError).message}</p>}
      <button className="btn-primary" disabled={submit.isPending}>{submit.isPending ? 'Đang gửi…' : 'Gửi báo cáo tiến độ'}</button>
    </form>}
  </section>;
}
