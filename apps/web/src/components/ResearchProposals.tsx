'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, post } from '@/lib/api';
import { ProjectDetail } from '@/lib/types';

const fields = { objectives: 'Mục tiêu', background: 'Tổng quan', methodology: 'Đối tượng và phương pháp', tasks: 'Nhiệm vụ', schedule: 'Tiến độ', outputs: 'Sản phẩm', estimate: 'Dự toán' };
type Snapshot = Record<keyof typeof fields, string> & { fileOnly?: boolean; files: { id: string; originalName: string }[] };
type Proposal = { id: string; revision: number; submittedAt: string; snapshot: Snapshot };

export function ProposalSnapshot({ snapshot }: { snapshot: Snapshot }) {
  return <dl className="space-y-3 text-sm">
    {!snapshot.fileOnly && Object.entries(fields).map(([key, label]) => <div key={key}><dt className="font-medium">{label}</dt><dd className="whitespace-pre-wrap break-words">{snapshot[key as keyof typeof fields]}</dd></div>)}
    <div><dt className="font-medium">Tệp đã nộp</dt><dd>{snapshot.files.length ? snapshot.files.map((file) =>
      <a key={file.id} className="block break-all text-brand underline" href={`/api/v1/projects/files/${file.id}`}>{file.originalName}</a>) : 'Không có tệp'}</dd></div>
  </dl>;
}

export default function ResearchProposals({ project }: { project: ProjectDetail }) {
  const client = useQueryClient();
  const key = ['project-proposals', project.id];
  const endpoint = `/projects/${project.id}/proposals`;
  const versions = useQuery({ queryKey: key, queryFn: () => api<Proposal[]>(endpoint) });
  const submit = useMutation({ mutationFn: (body: Record<string, unknown>) => post(endpoint, body),
    onSuccess: () => Promise.all([client.invalidateQueries({ queryKey: key }), client.invalidateQueries({ queryKey: ['project', project.id] })]) });
  return <section className="surface-raised mt-5 space-y-4 p-5">
    <h2 className="font-display text-xl">Đề cương nghiên cứu</h2>
    {(versions.error || submit.error) && <p role="alert" className="text-bad">{(versions.error ?? submit.error)?.message}</p>}
    {versions.data?.length === 0 && <p className="text-sm text-muted">Chưa có phiên bản đã nộp.</p>}
    {versions.data?.map((row) => <details key={row.id} className="space-y-3 rounded-xl border border-line p-3">
      <summary className="cursor-pointer">Phiên bản {row.revision} · {new Date(row.submittedAt).toLocaleString('vi-VN')}</summary>
      <ProposalSnapshot snapshot={row.snapshot} />
    </details>)}
    {project.isPI && project.status === 'LIST_APPROVED' && versions.data && !versions.data[0]?.snapshot.fileOnly && <details><summary className="cursor-pointer">Hoặc nhập đề cương trực tuyến thay cho file PL06</summary><form key={versions.data[0]?.id ?? 'first'} className="grid gap-3" onSubmit={(event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const data = new FormData(form);
      submit.mutate({ ...Object.fromEntries(data), fileIds: data.getAll('files'), expectedVersion: project.version }, { onSuccess: () => form.reset() });
    }}>
      {Object.entries(fields).map(([key, label]) => <label className="block text-sm" key={key}>{label}
        <textarea className="input mt-1" name={key} defaultValue={versions.data?.[0]?.snapshot[key as keyof typeof fields]} minLength={3} maxLength={10000} required />
      </label>)}
      {project.files.length > 0 && <fieldset><legend className="text-sm font-medium">PL06 · Chọn thuyết minh và tài liệu đi kèm phiên bản này</legend>
        {project.files.map((file) => <label key={file.id} className="flex gap-2 text-sm"><input type="checkbox" name="files" value={file.id}
          defaultChecked={versions.data?.[0]?.snapshot.files.some((previous) => previous.id === file.id)} />{file.originalName}</label>)}
      </fieldset>}
      <button className="btn-primary justify-self-start" disabled={submit.isPending}>Nộp phiên bản đề cương</button>
    </form></details>}
  </section>;
}
