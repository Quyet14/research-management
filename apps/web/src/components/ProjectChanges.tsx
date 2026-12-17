'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, post } from '@/lib/api';
import { ProjectDetail } from '@/lib/types';
import { useState } from 'react';
import { useForms } from './ResearchTemplates';

type Fields = { title: string; summary: string; field?: string | null; budget?: string | null };
const CHANGE_TYPES = [
  'MEMBERS_ROLES', 'OBJECTIVES_METHOD_TASKS', 'TIMELINE_MILESTONES',
  'BUDGET_OUTPUTS', 'LOCATION_UNIT', 'ETHICS', 'RESULT_DECISION_IMPACT',
] as const;
type Change = { id: string; versionNo: number; state: string; returnReason: string | null;
  snapshot: { before: Fields; after: Fields; reason: string; ethicsImpact?: boolean;
    memberEmails?: { email: string; role: string }[];
    ethicsReview?: { cleared: boolean; decisionNo: string; decisionDate: string; file: { id: string; originalName: string } };
    file: { id: string; originalName: string } } };

export default function ProjectChanges({ project }: { project: ProjectDetail }) {
  const forms = useForms('project', project.id, String(project.version));
  const latest = forms.data?.find(r => r.slot === 9)?.history[0];
  const extension = latest?.status !== 'CHANGES' && project.files.find(file => file.id === latest?.projectFileId);
  const [editMembers, setEditMembers] = useState(false);
  const cache = useQueryClient();
  const endpoint = '/projects/' + project.id + '/changes';
  const key = ['project-changes', project.id];
  const history = useQuery({ queryKey: key, queryFn: () => api<{ canReviewEthics: boolean; canDecide: boolean; rows: Change[] }>(endpoint) });
  const save = useMutation({
    mutationFn: ({ path, body }: { path: string; body: Record<string, unknown> }) => post(endpoint + path, { ...body, expectedVersion: project.version }),
    onSettled: () => Promise.all([cache.invalidateQueries({ queryKey: key }), cache.invalidateQueries({ queryKey: ['project', project.id] })]),
  });
  return <section className="surface-raised mt-5 space-y-4 p-5">
    <h2 className="font-display text-xl">Đề nghị điều chỉnh đề tài</h2>
    {extension && project.isPI && project.status === 'IN_PROGRESS' && history.data && !history.data.rows.some(r => r.state === 'SUBMITTED') &&
      <form className="grid gap-3" onSubmit={event => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        save.mutate({ path: '', body: {
          title: project.title, summary: project.summary, fileId: extension.id,
          changeTypes: ['TIMELINE_MILESTONES'], milestones: [{ name: 'Gia hạn nghiệm thu', dueDate: data.get('dueDate') }],
          reason: 'Gia hạn đến ' + data.get('dueDate') + ' · Lý do trong đơn PL09', ethicsImpact: data.has('ethics'),
        } });
      }}>
        <p>Đơn gia hạn · {extension.originalName}</p>
        <label>Gia hạn đến ngày<input className="input" type="date" name="dueDate" required /></label>
        <label><input type="checkbox" name="ethics" /> Có ảnh hưởng tới thẩm định đạo đức</label>
        <button type="submit" className="btn-primary" disabled={save.isPending}>Gửi đề nghị gia hạn</button>
      </form>}
    {(history.error || save.error) && <p role="alert">{(history.error || save.error)?.message}</p>}
    {history.data?.rows.map(row => <details key={row.id} className="rounded-xl border border-line p-3">
      <summary>Đề nghị {row.versionNo} · {row.state === 'SUBMITTED' ? 'Chờ quyết định' : row.state === 'RECEIVED' ? 'Đã duyệt' : 'Không duyệt'}</summary>
      <p>Trước: {row.snapshot.before.title} — {row.snapshot.before.summary}</p>
      <p>Đề xuất: {row.snapshot.after.title} — {row.snapshot.after.summary}</p>
      {row.snapshot.memberEmails?.map(m => <p key={m.email}>{m.role === 'PI' ? 'Chủ nhiệm' : 'Thành viên'}: {m.email}</p>)}
      {row.snapshot.before.field !== row.snapshot.after.field && <p>Lĩnh vực: {row.snapshot.before.field ?? 'Chưa ghi'} → {row.snapshot.after.field ?? 'Không ghi'}</p>}
      {row.snapshot.before.budget !== row.snapshot.after.budget && <p>Kinh phí dự kiến (đồng): {row.snapshot.before.budget ?? 'Chưa ghi'} → {row.snapshot.after.budget ?? 'Không ghi'}</p>}
      <p>Lý do: {row.snapshot.reason}</p><a className="underline" href={'/api/v1/projects/files/' + row.snapshot.file.id}>{row.snapshot.file.originalName}</a>
      {row.returnReason && <p>Quyết định: {row.returnReason}</p>}
      {row.snapshot.ethicsImpact && <p>Thẩm định đạo đức: {row.snapshot.ethicsReview
        ? <>{row.snapshot.ethicsReview.cleared ? 'Cho phép' : 'Không cho phép'} · <a className="underline" href={'/api/v1/projects/files/' + row.snapshot.ethicsReview.file.id}>Văn bản {row.snapshot.ethicsReview.decisionNo}</a> · {row.snapshot.ethicsReview.decisionDate}</>
        : 'Chưa có kết luận'}</p>}
      {project.status === 'IN_PROGRESS' && row.state === 'SUBMITTED' && history.data.canReviewEthics && row.snapshot.ethicsImpact && !row.snapshot.ethicsReview &&
        <form className="grid gap-3" onSubmit={e => {
          e.preventDefault(); const data = new FormData(e.currentTarget);
          save.mutate({ path: '/' + row.id + '/ethics', body: { ...Object.fromEntries(data), cleared: data.get('cleared') === 'yes' } });
        }}>
          <label>Kết luận đạo đức<select name="cleared" defaultValue="" required><option value="">Chọn kết luận</option><option value="yes">Cho phép</option><option value="no">Không cho phép</option></select></label>
          <label>Số văn bản<input name="decisionNo" maxLength={100} required /></label>
          <label>Ngày văn bản<input type="date" name="decisionDate" required /></label>
          <label>Văn bản thẩm định<select name="fileId" defaultValue="" required><option value="">Chọn tệp của đề tài</option>
            {project.files.map(f => <option key={f.id} value={f.id}>{f.originalName}</option>)}</select></label>
          <button className="btn-primary" disabled={save.isPending}>Ghi kết luận thẩm định</button>
        </form>}
      {project.status === 'IN_PROGRESS' && history.data.canDecide && row.state === 'SUBMITTED' && <form className="space-y-2" onSubmit={e => {
        e.preventDefault(); const data = new FormData(e.currentTarget);
        save.mutate({ path: '/' + row.id + '/decision', body: { approve: data.get('outcome') === 'approve', decision: data.get('decision') } });
      }}>
        <label>Kết quả<select name="outcome" required defaultValue=""><option value="">Chọn kết quả</option><option value="approve" disabled={row.snapshot.ethicsImpact && !row.snapshot.ethicsReview?.cleared}>Duyệt</option><option value="reject">Không duyệt</option></select></label>
        <label>Căn cứ quyết định<input name="decision" required minLength={3} maxLength={500}/></label>
        <button className="btn-primary" disabled={save.isPending}>Ghi quyết định</button>
      </form>}
    </details>)}
    {project.status === 'IN_PROGRESS' && project.isPI && history.data && !history.data.rows.some(r => r.state === 'SUBMITTED') &&
      <form className="grid gap-3" onSubmit={e => {
        e.preventDefault(); const data = new FormData(e.currentTarget);
        save.mutate({ path: '', body: {
          ...Object.fromEntries(data),
          changeTypes: data.getAll('changeTypes'),
          ...(editMembers ? { memberEmails: [
            { email: String(data.get('pi')).trim(), role: 'PI' },
            ...String(data.get('team') ?? '').split(/[\n;,]/).map(email => email.trim()).filter(Boolean).map(email => ({ email, role: 'MEMBER' })),
          ] } : {}),
          field: data.get('field') || null,
          budget: data.get('budget') || null,
          ethicsImpact: data.get('ethicsImpact') === 'yes',
        } });
      }}>
        <label>Tên đề xuất<input name="title" defaultValue={project.title} required minLength={5} maxLength={300}/></label>
        <label>Tóm tắt đề xuất<textarea name="summary" defaultValue={project.summary} required minLength={10} maxLength={5000}/></label>
        <label>Lý do<textarea name="reason" required minLength={3} maxLength={2000}/></label>
        <label>Loại điều chỉnh<select name="changeTypes" multiple required size={4} defaultValue={[]} onChange={e => setEditMembers(Array.from(e.currentTarget.selectedOptions).some(o => o.value === 'MEMBERS_ROLES'))}>
          {CHANGE_TYPES.map(type => <option key={type} value={type}>{type}</option>)}
        </select></label>
        {editMembers && <fieldset className="grid gap-2"><legend>Thành phần sau điều chỉnh</legend>
          <label>Email chủ nhiệm<input name="pi" type="email" required defaultValue={project.members.find(m => m.role === 'PI')?.user.email} /></label>
          <label>Email thành viên (mỗi dòng một người)<textarea name="team" defaultValue={project.members.filter(m => m.role !== 'PI').map(m => m.user.email).join('\n')} /></label>
        </fieldset>}
        <label>Lĩnh vực đề xuất<input name="field" maxLength={120} defaultValue={project.field ?? ''} /></label>
        <label>Kinh phí dự kiến (đồng)<input name="budget" inputMode="decimal" defaultValue={project.budget ?? ''} pattern="[0-9]{1,16}([.][0-9]{1,2})?" /></label>
        <label>Ảnh hưởng đến nội dung đã thẩm định đạo đức<select name="ethicsImpact" required defaultValue=""><option value="">Chọn mức ảnh hưởng</option><option value="no">Không ảnh hưởng</option><option value="yes">Có ảnh hưởng, cần thẩm định lại</option></select></label>
        <label>Minh chứng (đề nghị gia hạn: chọn đơn PL09)<select name="fileId" required defaultValue=""><option value="">Chọn tệp đã tải lên</option>
          {project.files.map(f => <option key={f.id} value={f.id}>{f.originalName}</option>)}</select></label>
        <button className="btn-primary" disabled={save.isPending}>Gửi đề nghị</button>
      </form>}
  </section>;
}
