'use client';
import { useParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, post } from '@/lib/api';
import { RATING } from '@/lib/status';
import type { Rating } from '@/lib/types';

const actions = { draft: 'Lập dự thảo mới', submit: 'Trình Giám đốc ký', return: 'Trả lại thư ký', sign: 'Ký qua dịch vụ ký số',
  issue: 'Ban hành', publish: 'Phát hành đến từng thành viên', archive: 'Lưu trữ quyết định' };
const states: Record<string,string> = { DRAFT: 'Dự thảo', SIGN_PENDING: 'Chờ ký', RETURNED: 'Đã trả', SIGNED: 'Đã ký', ISSUED: 'Đã ban hành', PUBLISHED: 'Đã phát hành', ARCHIVED: 'Đã lưu trữ' };
type Detail = { state: string | null; version: number; downloadable: boolean; reason?: string; actions: (keyof typeof actions)[];
  document: { title: string; code: string; decisionNo: string; rating: Rating; conclusion: string; members: { userId: string; name: string; role: string }[] } | null };

export default function RecognitionPage() {
  const { id } = useParams<{ id: string }>();
  const path = '/projects/' + id + '/recognition';
  const cache = useQueryClient();
  const key = ['recognition', id];
  const query = useQuery({ queryKey: key, queryFn: () => api<Detail>(path) });
  const save = useMutation({ mutationFn: (body: object) => post(path, body), onSettled: () => cache.invalidateQueries({ queryKey: key }) });
  const data = query.data;
  return <main className="space-y-5 p-6">
    <header data-screen="recognition" className="atlas-header app-page-header"><h1 className="font-display text-3xl">Quyết định công nhận</h1></header>
    {query.isLoading && <p>Đang tải quyết định…</p>}
    {(query.error || save.error) && <p role="alert" className="text-bad">{(query.error || save.error)?.message}</p>}
    {data && <section className="surface-raised space-y-4 p-6">
      <p>{data.state ? states[data.state] : 'Chưa có quyết định để hiển thị.'}</p>
      {data.document && <><h2 className="font-display text-xl">{data.document.decisionNo} · {data.document.title}</h2>
        <p>{data.document.code} · Xếp loại: {RATING[data.document.rating]}</p><p>{data.document.conclusion}</p>
        <h3>Thành viên được công nhận</h3><ul>{data.document.members.map(m => <li key={m.userId}>{m.name} · {m.role === 'PI' ? 'Chủ nhiệm' : 'Thành viên'}</li>)}</ul></>}
      {data.reason && <p>Lý do trả lại: {data.reason}</p>}
      {data.downloadable && <a className="btn-primary" href={'/api/v1' + path + '/pdf'}>Tải bản PDF đã ký</a>}
      {data.actions.map(action => <form key={action} onSubmit={e => {
        e.preventDefault(); save.mutate({ ...Object.fromEntries(new FormData(e.currentTarget)), action, expectedVersion: data.version });
      }}>
        {action === 'draft' && <label>Số quyết định<input required name="decisionNo" maxLength={100} /></label>}
        {action === 'return' && <label>Lý do trả lại<input required name="reason" minLength={3} maxLength={500} /></label>}
        <button className="btn-quiet" disabled={save.isPending}>{actions[action]}</button>
      </form>)}
    </section>}
  </main>;
}
