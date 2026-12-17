'use client';
import ResearchTemplates, { useForms } from '@/components/ResearchTemplates';

import { useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api, apiBlob, ApiError } from '@/lib/api';
import { ProjectFile } from '@/lib/types';
import ConfirmDialog from './ConfirmDialog';

export default function ProjectFiles({ projectId, files, canUpload, canRemove, expectedVersion }: {
  projectId: string;
  files: ProjectFile[];
  canUpload: boolean;
  canRemove: boolean;
  expectedVersion: number;
}) {
  const qc = useQueryClient();
  const forms = useForms('project', projectId, String(expectedVersion));
  const filed = new Set(forms.data?.flatMap(r => r.history.map(v => v.projectFileId)));
  const attachments = files.filter(file => !filed.has(file.id));
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [fileToRemove, setFileToRemove] = useState<ProjectFile | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const upload = async (file?: File) => {
    if (!file) return;
    setBusy(true); setError(''); setMessage('');
    try {
      const form = new FormData(); form.set('file', file);
      await api<ProjectFile>(`/projects/${projectId}/files`, { method: 'POST', body: form });
      await qc.invalidateQueries({ queryKey: ['project', projectId] });
      setMessage('Tệp đã được quét an toàn và đính kèm vào hồ sơ.');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Không tải được tệp.');
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  };

  const download = async (file: ProjectFile) => {
    setError('');
    try {
      const { blob, filename } = await apiBlob(`/projects/files/${file.id}`);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a'); link.href = url; link.download = filename; link.click();
      URL.revokeObjectURL(url);
    } catch (e) { setError(e instanceof ApiError ? e.message : 'Không tải được tệp.'); }
  };

  const remove = async (file: ProjectFile) => {
    setRemovingId(file.id); setError(''); setMessage('');
    try {
      await api(`/projects/${projectId}/files/${file.id}`, {
        method: 'DELETE',
        body: JSON.stringify({ expectedVersion }),
      });
      await qc.invalidateQueries({ queryKey: ['project', projectId] });
      setMessage('Đã gỡ tệp khỏi danh sách. Hệ thống vẫn giữ bản lưu nội bộ theo nhật ký hồ sơ.');
      setFileToRemove(null);
    } catch (e) {
      if (e instanceof ApiError && e.code === 'VERSION_CONFLICT') void qc.invalidateQueries({ queryKey: ['project', projectId] });
      setError(e instanceof ApiError ? e.message : 'Không gỡ được tệp.');
      setFileToRemove(null);
    } finally {
      setRemovingId(null);
    }
  };

  return <section className="surface-raised p-5 sm:p-7">
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h2 className="text-xl font-semibold">Tệp đính kèm</h2>
      <span className="num rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-dark">{attachments.length} tệp khác</span>
    </div>
    <ResearchTemplates context="project" id={projectId} stage={String(expectedVersion)} />
    <ul className="mt-4 divide-y divide-line">
      {attachments.map((file) => <li key={file.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
        <div className="min-w-0"><p className="truncate text-sm font-medium">{file.originalName}</p><p className="mt-1 text-xs text-muted">{(file.size / 1024).toFixed(0)} KB · SHA-256 {file.sha256.slice(0, 12)}…</p></div>
        <div className="flex shrink-0 items-center gap-2">
          <button type="button" className="btn-quiet" onClick={() => void download(file)}>Tải xuống</button>
          {canRemove && <button type="button" className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-bad/30 bg-bad-soft text-xl font-bold leading-none text-bad hover:border-bad hover:bg-bad hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bad disabled:opacity-50" aria-label={`Gỡ tệp ${file.originalName}`} title="Gỡ tệp" disabled={removingId !== null} onClick={() => setFileToRemove(file)}>{removingId === file.id ? '…' : '×'}</button>}
        </div>
      </li>)}
      {attachments.length === 0 && <li className="rounded-xl border border-dashed border-line bg-ground px-4 py-5 text-sm text-muted">Không có tệp đính kèm khác.</li>}
    </ul>
    {canUpload && <div className="mt-4 border-t border-line pt-4">
      <input ref={input} className="sr-only" type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg" onChange={(e) => void upload(e.target.files?.[0])} />
      <button type="button" className="btn-primary" disabled={busy} onClick={() => input.current?.click()}>{busy ? 'Đang quét và tải lên…' : 'Chọn tệp để tải lên'}</button>
      <p className="mt-2 text-xs text-muted">PDF, Word, Excel, PNG hoặc JPEG · tối đa 20 MB · được quét virus trước khi lưu.</p>
      {!canRemove && <p className="mt-1 text-xs text-muted">Tệp trong hồ sơ đã nộp được giữ để bảo toàn lịch sử.</p>}
    </div>}
    {message && <p role="status" className="mt-3 text-sm text-brand-dark">{message}</p>}
    {error && <p role="alert" className="mt-3 rounded-lg border-l-4 border-bad bg-bad-soft px-4 py-3 text-sm text-bad">{error}</p>}
    <ConfirmDialog
      open={fileToRemove !== null}
      title="Gỡ tệp khỏi hồ sơ?"
      description={fileToRemove ? `Bạn muốn gỡ “${fileToRemove.originalName}” khỏi danh sách tệp đính kèm? Bản lưu nội bộ vẫn được giữ theo nhật ký hồ sơ.` : ''}
      confirmLabel="Gỡ tệp"
      pending={removingId !== null}
      onCancel={() => setFileToRemove(null)}
      onConfirm={() => { if (fileToRemove) void remove(fileToRemove); }}
    />
  </section>;
}
