'use client';

import { FormEvent, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { post } from '@/lib/api';
import { ProjectDetail } from '@/lib/types';

const labels = { REQUIRED: 'Cần thẩm định', CLEARED: 'Đã được chấp thuận', EXEMPT: 'Xác nhận không thuộc diện', NOT_CLEARED: 'Không được chấp thuận' };

export default function EthicsPanel({ project }: { project: ProjectDetail }) {
  const client = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [status, setStatus] = useState(project.ethicsStatus ?? 'REQUIRED');
  const record = project.ethicsRecord;
  const decisionRequired = status === 'CLEARED' || status === 'NOT_CLEARED';
  const save = useMutation({
    mutationFn: (data: Record<string, unknown>) => post<ProjectDetail>(`/projects/${project.id}/ethics`, data),
    onSuccess: (next) => client.setQueryData(['project', project.id], next),
  });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const decisionDate = data.get('decisionDate');
    save.mutate({
      status, expectedVersion: project.version, notes: data.get('notes'), dossierCode: data.get('dossierCode') || undefined,
      decisionNo: data.get('decisionNo') || undefined,
      decisionDate: decisionDate ? new Date(`${decisionDate}T00:00:00.000Z`).toISOString() : undefined,
    });
  }
  return <section className="mt-5 space-y-3 border-t border-line pt-4">
    <h3 className="font-semibold">Thẩm định đạo đức</h3>
    <p className="text-sm">{project.ethicsStatus ? labels[project.ethicsStatus] : 'Chưa có thông tin thẩm định'}</p>
    {record && !editing && <div className="space-y-1 text-sm text-muted">
      {record.dossierCode && <p>Mã hồ sơ: {record.dossierCode}</p>}
      {record.decisionNo && <p>Quyết định: {record.decisionNo}{record.decisionDate && ` · ${record.decisionDate.slice(0, 10)}`}</p>}
      <p className="whitespace-pre-wrap break-words">{record.notes}</p>
    </div>}
    {(project.canDeclareEthics || project.canReviewEthics) && !editing && <button className="btn-quiet" onClick={() => setEditing(true)}>Ghi nhận thẩm định</button>}
    {editing && <form className="space-y-3" onSubmit={submit}>
      {project.canReviewEthics && <label className="block text-sm">Kết quả
        <select className="input" value={status} onChange={(event) => setStatus(event.target.value as keyof typeof labels)}>
          {(Object.keys(labels) as Array<keyof typeof labels>).map((key) => <option key={key} value={key}>{labels[key]}</option>)}
        </select>
      </label>}
      <label className="block text-sm">Mã hồ sơ<input className="input" name="dossierCode" defaultValue={record?.dossierCode} required={decisionRequired} maxLength={100} /></label>
      {decisionRequired && <>
        <label className="block text-sm">Số quyết định<input className="input" name="decisionNo" defaultValue={record?.decisionNo} required maxLength={100} /></label>
        <label className="block text-sm">Ngày quyết định<input className="input" name="decisionDate" type="date" defaultValue={record?.decisionDate?.slice(0, 10)} required /></label>
      </>}
      <label className="block text-sm">Căn cứ hoặc điều kiện<textarea className="input" name="notes" defaultValue={record?.notes} minLength={3} maxLength={3000} required /></label>
      {save.error && <p role="alert" className="text-sm text-bad">{save.error.message}</p>}
      <div className="flex gap-2"><button className="btn-primary" disabled={save.isPending}>Lưu</button><button className="btn-quiet" type="button" onClick={() => setEditing(false)}>Hủy</button></div>
    </form>}
  </section>;
}
