'use client';

import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, apiBlob, post, postForm } from '@/lib/api';
import { docxText } from '@/lib/docx-text';

const names: Record<number, string> = {
  0: 'Trọn bộ hồ sơ', 5: 'Đơn đăng ký đề tài', 6: 'Thuyết minh đề tài',
  7: 'Phiếu xét duyệt', 8: 'Biên bản kiểm phiếu', 9: 'Đơn xin gia hạn',
  10: 'Báo cáo tiến độ', 11: 'Phiếu nghiệm thu', 12: 'Biên bản nghiệm thu',
};
const states = { SUBMITTED: 'Đã nộp', CHANGES: 'Yêu cầu sửa', APPROVED: 'Đã duyệt' };
type Version = { id: string; filename: string; revision: number; status: keyof typeof states;
  submittedAt: string; reason?: string; projectFileId?: string; authorId: string };
type Row = { slot: number; ownerId: string; label?: string; active: boolean; submit: boolean; review: boolean;
  filename?: string; history: Version[] };
type Context = 'admin' | 'new' | 'project' | 'council';
const path = '/research/templates';
const code = (slot: number) => slot ? 'PL' + String(slot).padStart(2, '0') : 'BVHN';
const query = (context: Context, id: string) => '?' + new URLSearchParams({ context, id });

export function useForms(context: Context, id: string, stage: string) {
  return useQuery({ queryKey: ['forms', context, id, stage],
    queryFn: () => api<Row[]>(path + query(context, id)), retry: false });
}

export default function ResearchTemplates({ context, id = '', stage = '' }: {
  context: Context; id?: string; stage?: string;
}) {
  const forms = useForms(context, id, stage);
  if (forms.error) return <p role="alert" className="text-bad">{forms.error.message}</p>;
  if (!forms.data?.length) return null;
  if (context === 'admin') return <details className="rounded-xl border border-line bg-paper px-4">
    <summary className="cursor-pointer py-3 text-sm font-semibold text-brand-dark">
      Biểu mẫu ĐTCS · Bệnh viện Hữu Nghị 2026
      <span className="ml-2 font-normal text-muted">({forms.data.length} mục)</span>
    </summary>
    <p className="mb-2 text-xs text-muted">Đăng lại trọn bộ không thay đổi các mẫu riêng.</p>
    <div className="grid gap-x-6 pb-2 xl:grid-cols-2">
      {forms.data.map(row => <FormRow key={row.slot} row={row} context={context} id={id} />)}
    </div>
  </details>;
  return <section className="my-4 rounded-xl border border-line bg-paper p-4">
    <h3 className="font-semibold text-brand-dark">Biểu mẫu ĐTCS · Bệnh viện Hữu Nghị 2026</h3>
    {context === 'new' && <p className="my-2 text-sm text-muted">Lưu nháp để nộp đơn trong hồ sơ đề tài.</p>}
    {forms.data.filter(row => row.active || row.submit || row.review).map(row =>
      <FormRow key={row.slot + row.ownerId} row={row} context={context} id={id} />)}
    {forms.data.some(row => !row.active && !row.submit && !row.review) && <details className="mt-3">
      <summary className="cursor-pointer text-sm text-muted">Biểu mẫu đã nộp ở các bước trước</summary>
      {forms.data.filter(row => !row.active && !row.submit && !row.review).map(row =>
        <FormRow key={row.slot + row.ownerId} row={row} context={context} id={id} />)}
    </details>}
  </section>;
}

function FormRow({ row, context, id }: { row: Row; context: Context; id: string }) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [reason, setReason] = useState('');
  const [preview, setPreview] = useState<{ url: string; filename: string; text?: string }>();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const { slot, history } = row;
  const last = history[0];
  const root = path + '/' + context + '/' + id;
  const admin = context === 'admin';
  useEffect(() => {
    if (!preview) return;
    dialog.current?.showModal();
    return () => URL.revokeObjectURL(preview.url);
  }, [preview]);

  async function act(fn: () => Promise<void>) {
    setBusy(true); setNotice('');
    try { await fn(); } catch (e) { setNotice(e instanceof Error ? e.message : 'Không thể xử lý tệp'); }
    finally { setBusy(false); }
  }
  async function refresh() {
    await Promise.all([['forms', context, id], ['project', id], ['project-proposals', id], ['councils']]
      .map(queryKey => qc.invalidateQueries({ queryKey })));
  }
  function view(v: Version) {
    void act(async () => {
      const { blob, filename } = await apiBlob(root + '/files/' + v.id);
      const text = /\.docx$/i.test(filename) ? await docxText(blob).catch(() => 'Không thể xem trước. Hãy tải file để mở bằng Word.') : undefined;
      setPreview({ filename, url: URL.createObjectURL(blob), text });
    });
  }
  function decide(status: 'APPROVED' | 'CHANGES') {
    void act(async () => {
      await post(root + '/review/' + last.id, { status, reason: reason.trim() || undefined });
      setReason(''); await refresh();
    });
  }

  return <div className={admin
    ? 'min-w-0 border-t border-line py-1.5 text-sm [&_button]:!min-h-8 [&_button]:!px-3 [&_button]:!py-1.5 [&_button]:!text-xs'
    : 'mt-3 space-y-2 border-t border-line pt-3 text-sm'}>
    <div className="flex flex-wrap items-center gap-2">
      <div className="min-w-0 flex-auto break-words">
        <b>{code(slot)}</b> · {names[slot]} {row.label && ' · ' + row.label}
        {(last || row.filename) && <span className="block text-xs text-muted">{last?.filename ?? row.filename}</span>}
      </div>
      {!admin && context !== 'new' && <span className={last?.status === 'CHANGES' ? 'text-warn' : 'text-brand-dark'}>
        {last ? states[last.status] : 'Chưa nộp'}</span>}
      {(row.active || row.submit) && <button type="button" className="btn-quiet" disabled={busy} onClick={() => act(async () => {
        const { blob } = await apiBlob(path + '/' + slot + query(context, id));
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob); link.download = code(slot) + ' - ' + names[slot] + '.docx'; link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      })}>Tải mẫu</button>}
      {last && <button className="btn-quiet" type="button" disabled={busy} onClick={() => view(last)}>Xem file</button>}
      {(admin || row.submit) && <>
        <input hidden ref={input} type="file" accept={admin ? '.docx' : '.doc,.docx,.pdf'} onChange={event => {
          const file = event.target.files?.[0]; event.target.value = '';
          if (!file) return;
          void act(async () => {
            const form = new FormData(); form.set('file', file); form.set('previous', last?.id ?? '');
            await postForm(admin ? path + '/' + slot : root + '/submit/' + slot, form);
            await refresh(); setNotice(admin ? 'Đã đăng mẫu.' : 'Đã lưu phiên bản mới.');
          });
        }} />
        <button type="button" className="btn-primary" disabled={busy} onClick={() => input.current?.click()}>
          {admin ? 'Đăng mẫu' : last ? 'Nộp lại' : 'Nộp file'}
        </button>
      </>}
    </div>
    {last?.reason && <p className="text-warn">Ý kiến: {last.reason}</p>}
    {row.submit && <p className="text-xs text-muted">{({
      5: 'Sau khi nộp đơn, gửi hồ sơ để đăng ký đề tài.', 6: 'Nộp file sẽ tạo phiên bản đề cương, không cần nhập lại nội dung.',
      9: 'Chọn đơn đã nộp khi gửi đề nghị gia hạn.', 10: 'Chọn file trong báo cáo kỳ mới để chỉ nhập kỳ và tỷ lệ hoàn thành.',
      7: 'Sau khi nộp file, chọn kết luận để gửi phiếu.', 11: 'Sau khi nộp file, nhập điểm để gửi phiếu.',
      8: 'Nộp file không tự chốt phiên.', 12: 'Nộp file không tự chốt phiên.',
    } as Record<number, string>)[slot]}</p>}
    {row.review && <div className="flex flex-wrap gap-2">
      <input className="input min-w-0 flex-auto" value={reason} maxLength={2000} onChange={e => setReason(e.target.value)} placeholder="Lý do nếu yêu cầu sửa" />
      <button type="button" className="btn-quiet" disabled={busy || !reason.trim()} onClick={() => { if (slot !== 5 || window.confirm('Yêu cầu sửa đơn sẽ trả hồ sơ đã nộp về cho chủ nhiệm. Tiếp tục?')) decide('CHANGES'); }}>Yêu cầu sửa</button>
      <button type="button" className="btn-primary" disabled={busy} onClick={() => decide('APPROVED')}>Duyệt file</button>
    </div>}
    {history.length > 0 && <details><summary className="cursor-pointer">Lịch sử nộp ({history.length})</summary>
      {history.map(v => <div className="flex flex-wrap items-center gap-2 py-1" key={v.id}>
        <span className="min-w-0 break-all">Lần {v.revision} · {new Date(v.submittedAt).toLocaleString('vi-VN')} · {v.filename} · {states[v.status]} {v.reason}</span>
        <button type="button" className="text-brand underline" onClick={() => view(v)}>Xem file</button>
      </div>)}
    </details>}
    {(busy || notice) && <p role="status">{busy ? 'Đang xử lý…' : notice}</p>}
    {preview && <dialog ref={dialog} onClose={() => setPreview(undefined)} className="m-auto w-[min(90vw,54rem)] rounded-xl p-5 backdrop:bg-black/40">
      <div className="mb-3 flex flex-wrap items-center gap-3"><b className="flex-1 break-all">{preview.filename}</b>
        <a className="btn-quiet" href={preview.url} download={preview.filename}>Tải file</a>
        <button type="button" className="btn-quiet" onClick={() => dialog.current?.close()}>Đóng</button>
      </div>
      {/\.pdf$/i.test(preview.filename) ? <iframe className="h-[65vh] w-full" src={preview.url} title="Xem PDF" /> :
        <div className="max-h-[65vh] overflow-auto whitespace-pre-wrap break-words">{preview.text ?? 'Tải file .doc để mở bằng Word.'}</div>}
    </dialog>}
  </div>;
}
