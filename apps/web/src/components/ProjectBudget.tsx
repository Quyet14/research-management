'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, post } from '@/lib/api';
import { ProjectDetail } from '@/lib/types';

const blank = { item: '', estimate: '0', approved: '0', incurred: '0', voucher: '' };
const labels = { item: 'Khoản mục', estimate: 'Dự toán', approved: 'Số duyệt', incurred: 'Thực chi', voucher: 'Chứng từ' };
type Line = typeof blank;
type Version = { id: string; versionNo: number; state: string; snapshot: { lines: Line[]; totals: Pick<Line, 'estimate' | 'approved' | 'incurred'> & { overBudget: boolean }; reconciliationReference?: string } };
const columns = Object.keys(labels) as (keyof Line)[];

export default function ProjectBudget({ project }: { project: ProjectDetail }) {
  const path = '/projects/' + project.id + '/budgets';
  const key = ['budgets', project.id];
  const cache = useQueryClient();
  const history = useQuery({ queryKey: key, queryFn: () => api<{ finance: boolean; rows: Version[] }>(path) });
  const [draft, setDraft] = useState<Line[] | null>(null);
  const [baseVersion, setBaseVersion] = useState(project.version);
  const save = useMutation({
    mutationFn: ({ suffix, body }: { suffix: string; body: Record<string, unknown> }) => post(path + suffix, body),
    onSuccess: () => setDraft(null),
    onSettled: () => Promise.all([cache.invalidateQueries({ queryKey: key }), cache.invalidateQueries({ queryKey: ['project', project.id] })]),
  });
  return <section className="surface-raised mt-5 space-y-4 p-5">
    <h2 className="font-display text-xl">Kinh phí đề tài</h2>
    {(history.error || save.error) && <p role="alert">{(history.error || save.error)?.message}</p>}
    {history.data?.rows.length === 0 && <p>Chưa có bảng kinh phí.</p>}
    {history.data?.rows.map((v, index) => <details key={v.id} open={index === 0}>
      <summary>Phiên bản {v.versionNo} · {v.state === 'RECEIVED' ? 'Đã đối soát' : 'Chưa đối soát'}</summary>
      <div className="overflow-x-auto"><table className="w-full text-left text-sm"><caption className="text-right">Đơn vị: đồng</caption>
        <thead><tr>{columns.map(c => <th key={c}>{labels[c]}</th>)}</tr></thead>
        <tbody>{v.snapshot.lines.map((line, i) => <tr key={i}>{columns.map(c => <td key={c}>{line[c]}</td>)}</tr>)}</tbody>
        <tfoot><tr><th>Tổng cộng</th><td>{v.snapshot.totals.estimate}</td><td>{v.snapshot.totals.approved}</td><td>{v.snapshot.totals.incurred}</td><td /></tr></tfoot>
      </table></div>
      {v.snapshot.totals.overBudget && <p className="text-bad">Thực chi vượt số duyệt ở ít nhất một khoản mục.</p>}
      {v.snapshot.reconciliationReference && <p>Căn cứ đối soát: {v.snapshot.reconciliationReference}</p>}
      {index === 0 && v.state === 'SUBMITTED' && history.data.finance && <form onSubmit={e => {
        e.preventDefault(); const data = new FormData(e.currentTarget);
        save.mutate({ suffix: '/' + v.id + '/reconcile', body: { reference: data.get('reference'), expectedVersion: project.version } });
      }}><label>Căn cứ đối soát thực chi<input required maxLength={200} name="reference" /></label>
        <button className="btn-quiet" disabled={save.isPending}>Xác nhận đối soát</button></form>}
    </details>)}
    {!draft && history.data && ['APPROVED','IN_PROGRESS'].includes(project.status) && <button className="btn-quiet" onClick={() => {
      setBaseVersion(project.version); setDraft(history.data.rows[0]?.snapshot.lines ?? [{ ...blank }]);
    }}>Lập phiên bản dự toán</button>}
    {draft && <form className="space-y-3" onSubmit={e => { e.preventDefault(); save.mutate({ suffix: '', body: { expectedVersion: baseVersion, lines: draft } }); }}>
      {draft.map((line, i) => <fieldset className="grid gap-2 border-b py-2 sm:grid-cols-3" key={i}>
        <legend>Khoản mục {i + 1}</legend>{columns.map(c => <label key={c}>{labels[c]}<input value={line[c]}
          required={c !== 'voucher' || Number(line.incurred) > 0} maxLength={200}
          pattern={c === 'item' || c === 'voucher' ? undefined : '[0-9]{1,16}(\\.[0-9]{1,2})?'}
          onChange={e => setDraft(draft.map((l, n) => n === i ? { ...l, [c]: e.target.value } : l))} /></label>)}
        {draft.length > 1 && <button type="button" onClick={() => setDraft(draft.filter((_, n) => n !== i))}>Bỏ khoản mục</button>}
      </fieldset>)}
      <button className="btn-quiet" type="button" disabled={draft.length >= 100} onClick={() => setDraft([...draft, { ...blank }])}>Thêm khoản mục</button>
      <button className="btn-primary" disabled={save.isPending}>Lưu phiên bản</button>
      <button className="btn-quiet" type="button" onClick={() => setDraft(null)}>Hủy</button>
    </form>}
  </section>;
}
