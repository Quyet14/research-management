'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, post } from '@/lib/api';
import { ProjectDetail } from '@/lib/types';

export type AcceptanceSnapshot = {
  finalReport: string; outputs: string; proposal: { revision: number };
  files: { id: string; originalName: string }[];
  checklist?: { label: string; fileId: string; originalName: string }[];
};
type Row = { id: string; versionNo: number; state: string; receiptCode: string | null; returnReason: string | null; snapshot: AcceptanceSnapshot };
const labels: Record<string, string> = { SUBMITTED: 'Chờ tiếp nhận', RECEIVED: 'Đã tiếp nhận', RETURNED: 'Cần bổ sung' };

export function AcceptanceSnapshotView({ snapshot }: { snapshot: AcceptanceSnapshot }) {
  return <div className="space-y-2 text-sm">
    <p>Đề cương tham chiếu: phiên bản {snapshot.proposal.revision}</p>
    <p className="whitespace-pre-wrap break-words"><strong>Báo cáo tổng kết:</strong> {snapshot.finalReport}</p>
    <p className="whitespace-pre-wrap break-words"><strong>Sản phẩm:</strong> {snapshot.outputs}</p>
    {snapshot.checklist?.map((item) => <p key={item.label}>{item.label}: {item.originalName}</p>)}
    {snapshot.files.map((file) => <a key={file.id} className="block break-all text-brand underline" href={`/api/v1/projects/files/${file.id}`}>{file.originalName}</a>)}
  </div>;
}

export default function AcceptanceDossier({ project }: { project: ProjectDetail }) {
  const cache = useQueryClient();
  const endpoint = `/projects/${project.id}/acceptance-submissions`;
  const key = ['project-acceptance', project.id];
  const history = useQuery({ queryKey: key, queryFn: () => api<{ rows: Row[]; canReview: boolean; checklist: string[] }>(endpoint) });
  const latest = history.data?.rows[0];
  const update = useMutation({
    mutationFn: ({ review, ...body }: { review: boolean } & Record<string, unknown>) =>
      post(review ? `${endpoint}/review` : endpoint, { ...body, expectedVersion: project.version }),
    onSettled: () => Promise.all([cache.invalidateQueries({ queryKey: key }), cache.invalidateQueries({ queryKey: ['project', project.id] }), cache.invalidateQueries({ queryKey: ['submissions', project.id] })]),
  });
  return <section className="surface-raised mt-5 space-y-4 p-5">
    <h2 className="font-display text-xl">Hồ sơ nghiệm thu</h2>
    {history.isLoading && <p role="status">Đang tải hồ sơ…</p>}
    {(history.error || update.error) && <p className="text-bad" role="alert">{(history.error ?? update.error)?.message}</p>}
    {history.data?.rows.map((row) => <details key={row.id} className="space-y-2 rounded-xl border border-line p-3">
      <summary className="cursor-pointer">Lần nộp {row.versionNo} · {labels[row.state] ?? row.state}</summary>
      {row.receiptCode && <p className="break-all text-sm">Biên nhận: {row.receiptCode}</p>}
      {row.returnReason && <p className="break-words text-sm">Lý do trả: {row.returnReason}</p>}
      <AcceptanceSnapshotView snapshot={row.snapshot} />
    </details>)}
    {['IN_PROGRESS', 'ACCEPTANCE_PENDING', 'ACCEPTANCE_REVIEW'].includes(project.status) && history.data?.canReview && latest?.state === 'SUBMITTED' && <div className="space-y-2">
      <button className="btn-primary" disabled={update.isPending} onClick={() => update.mutate({ review: true, action: 'receive' })}>Tiếp nhận và cấp biên nhận</button>
      <form className="flex flex-wrap items-end gap-2" onSubmit={(event) => {
        event.preventDefault();
        update.mutate({ review: true, action: 'return', reason: new FormData(event.currentTarget).get('reason') });
      }}>
        <label className="text-sm">Lý do trả bổ sung<input className="input" name="reason" minLength={3} maxLength={2000} required /></label>
        <button className="btn-quiet" disabled={update.isPending}>Trả bổ sung</button>
      </form>
    </div>}
    {project.isPI && project.status === 'IN_PROGRESS' && history.data && (!latest || latest.state === 'RETURNED') &&
      <form className="space-y-3" key={latest?.id ?? 'new'} onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const checklist = history.data.checklist.map((label, index) => ({ label, fileId: String(data.get(`check-${index}`)) }));
        const fileIds = [...new Set([...data.getAll('fileIds').map(String), ...checklist.map((entry) => entry.fileId)])];
        update.mutate({ review: false, finalReport: data.get('finalReport') || undefined, outputs: data.get('outputs') || undefined, fileIds, checklist });
      }}>
        <p className="text-sm text-muted">Nếu đã chọn báo cáo Word/PDF, không cần nhập lại nội dung bên dưới.</p>
        <label className="block text-sm">Báo cáo tổng kết<textarea className="input" name="finalReport" defaultValue={latest?.snapshot.finalReport} minLength={3} maxLength={10000} /></label>
        <label className="block text-sm">Sản phẩm nghiên cứu<textarea className="input" name="outputs" defaultValue={latest?.snapshot.outputs} minLength={3} maxLength={10000} /></label>
        <fieldset><legend className="text-sm font-medium">Tệp minh chứng (chọn ít nhất một)</legend>
          {history.data.checklist.map((label, index) => <label key={label} className="block text-sm">{label}
            <select className="input" name={`check-${index}`} required defaultValue={latest?.snapshot.checklist?.find((item) => item.label === label)?.fileId ?? ''}>
              <option value="">Chọn tệp minh chứng</option>{project.files.map((file) => <option key={file.id} value={file.id}>{file.originalName}</option>)}
            </select>
          </label>)}
          {!project.files.length && <p className="text-sm text-muted">Tải tệp ở mục tài liệu trước khi nộp.</p>}
          {project.files.map((file) => <label className="block text-sm" key={file.id}><input type="checkbox" name="fileIds" value={file.id} defaultChecked={latest?.snapshot.files.some((item) => item.id === file.id)} /> {file.originalName}</label>)}
        </fieldset>
        <button className="btn-primary" disabled={update.isPending || !project.files.length}>Nộp hồ sơ nghiệm thu</button>
      </form>}
  </section>;
}
