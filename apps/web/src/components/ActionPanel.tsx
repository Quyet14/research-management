'use client';
import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, api } from '@/lib/api';
import { DANGER_ACTIONS, RATING } from '@/lib/status';
import { ProjectDetail } from '@/lib/types';

export default function ActionPanel({ project }: { project: ProjectDetail }) {
  const qc = useQueryClient();
  const [selected, setSelected] = useState<ProjectDetail['allowedActions'][number] | null>(null);
  const [reason, setReason] = useState('');
  const rating = project.councilResult?.rating;
  const score = project.councilResult?.score;
  const criteriaVersion = 'BVHN 2026 · PL11–12';
  const [adjustmentReason, setAdjustmentReason] = useState('');
  const assessing = selected?.action === 'accept' || selected?.action === 'not_accept';
  const invalidAssessment = assessing && (score == null || (selected?.action === 'accept') !== !!rating ||
    (!!adjustmentReason.trim() && adjustmentReason.trim().length < 3));
  const [returnPath, setReturnPath] = useState('summary');
  const [returnMessage, setReturnMessage] = useState('');
  const [error, setError] = useState<ApiError | null>(null);
  const [planId, setPlanId] = useState('');
  const choosingPlan = selected?.action === 'submit' && !project.submittedAt;
  const plans = useQuery({
    queryKey: ['research-plans'],
    queryFn: () => api<{ id: string; year: number; revision: number; state: string; opensAt: string; closesAt: string }[]>('/research/plans'),
    enabled: choosingPlan,
  });
  const now = Date.now();
  const openPlans = plans.data?.filter((plan) => plan.state === 'PUBLISHED' && Date.parse(plan.opensAt) <= now && now < Date.parse(plan.closesAt));
  const idempotencyKey = useRef<string | null>(null);
  const receive = useMutation({
    mutationFn: (key: string) => api<ProjectDetail>(`/projects/${project.id}/submissions/receive`, { method: 'POST', headers: { 'Idempotency-Key': key } }),
    onSuccess: (data) => { idempotencyKey.current = null; qc.setQueryData(['project', project.id], data); void qc.invalidateQueries({ queryKey: ['submissions', project.id] }); void qc.invalidateQueries({ queryKey: ['projects'] }); },
    onError: (e) => setError(e as ApiError),
  });

  const run = useMutation({
    mutationFn: (key: string) =>
      api<ProjectDetail>(`/projects/${project.id}/actions`, { method: 'POST', headers: { 'Idempotency-Key': key }, body: JSON.stringify({
        action: selected!.action,
        expectedVersion: project.version,
        researchPlanId: choosingPlan && planId ? planId : undefined,
        reason: reason.trim() || undefined,
        rating: selected?.action === 'accept' ? rating || undefined : undefined,
        assessment: assessing ? { score: Number(score), criteriaVersion: criteriaVersion.trim(), adjustmentReason: adjustmentReason.trim() || undefined } : undefined,
        returnItems: selected?.action === 'return' ? [{ fieldPath: returnPath, message: returnMessage.trim() }] : undefined,
      }) }),
    onSuccess: (data) => {
      qc.setQueryData(['project', project.id], data);
      idempotencyKey.current = null;
      void qc.invalidateQueries({ queryKey: ['history', project.id] });
      void qc.invalidateQueries({ queryKey: ['submissions', project.id] });
      void qc.invalidateQueries({ queryKey: ['projects'] });
      setSelected(null); setReason(''); setReturnMessage(''); setError(null);
    },
    onError: (e) => {
      setError(e as ApiError);
      // Có người khác vừa xử lý hồ sơ: lấy lại dữ liệu mới để nút bấm phản ánh đúng thực tế.
      if (e instanceof ApiError && ['VERSION_CONFLICT', 'INVALID_TRANSITION'].includes(e.code)) {
        void qc.invalidateQueries({ queryKey: ['project', project.id] });
        void qc.invalidateQueries({ queryKey: ['history', project.id] });
      }
    },
  });

  if (project.readOnly) {
    return <p className="rounded-xl bg-brand-soft px-3.5 py-3 text-sm leading-6 text-brand-dark">Bạn đang xem hồ sơ ở chế độ chỉ đọc. Các thao tác nghiệp vụ thuộc vai trò NCKH và lãnh đạo.</p>;
  }

  const needsReceipt = project.canReceiveSubmission && project.latestSubmission?.state === 'SUBMITTED';
  if (project.allowedActions.length === 0 && !needsReceipt) {
    return <p className="text-sm text-muted">Bạn không có thao tác nào ở trạng thái này.</p>;
  }

  const missing = (selected?.requires.includes('reason') && reason.trim().length < 3) || (selected?.requires.includes('rating') && !rating) || (selected?.action === 'return' && (returnPath.trim().length < 1 || returnMessage.trim().length < 3));
  const confirmAction = () => { idempotencyKey.current ??= crypto.randomUUID(); run.mutate(idempotencyKey.current); };
  const receiveAction = () => { idempotencyKey.current ??= crypto.randomUUID(); receive.mutate(idempotencyKey.current); };

  return (
    <div className="space-y-3">
      {project.latestSubmission && (
        <div className="rounded-xl bg-ground px-3 py-3 text-sm">
          <div className="flex items-center justify-between gap-2"><span className="font-medium">Lần nộp {project.latestSubmission.versionNo}</span><span className="text-muted">{project.latestSubmission.state === 'SUBMITTED' ? 'Chờ tiếp nhận' : project.latestSubmission.state === 'RECEIVED' ? 'Đã tiếp nhận' : project.latestSubmission.state === 'RETURNED' ? 'Đã trả bổ sung' : project.latestSubmission.state === 'REJECTED' ? 'Đã từ chối' : 'Đã rút'}</span></div>
          {project.latestSubmission.receiptCode && <p className="mt-1 num text-xs text-muted">Biên nhận: {project.latestSubmission.receiptCode} · {project.latestSubmission.receivedAt ? new Date(project.latestSubmission.receivedAt).toLocaleString('vi-VN') : ''}</p>}
        </div>
      )}
      {needsReceipt && <button type="button" className="btn-primary w-full" disabled={receive.isPending} onClick={receiveAction}>{receive.isPending ? 'Đang ghi nhận…' : 'Ghi nhận tiếp nhận và cấp biên nhận'}</button>}
      {receive.error && <p role="alert" className="text-sm text-bad">{(receive.error as ApiError).message}</p>}
      <div className="flex flex-wrap gap-2">
        {project.allowedActions.map((a) => (
          <button
            key={a.action}
            type="button"
            onClick={() => { idempotencyKey.current = null; setSelected(a); setError(null); }}
            aria-pressed={selected?.action === a.action}
            className={selected?.action === a.action ? 'btn-primary' : DANGER_ACTIONS.has(a.action) ? 'btn-quiet text-bad' : 'btn-quiet'}
          >
            {a.label}
          </button>
        ))}
      </div>

      {selected && (
        <div className="space-y-3 rounded-md border border-line bg-ground/60 p-3">
          <p className="text-sm font-medium">Xác nhận: {selected.label}</p>
          {choosingPlan && <label className="block text-sm">Kế hoạch đang mở đăng ký
            <select className="input mt-1" value={planId} onChange={(event) => { idempotencyKey.current = null; setPlanId(event.target.value); }}>
              <option value="">Dùng kế hoạch đã chọn hoặc kỳ đang mở duy nhất</option>
              {openPlans?.map((plan) => <option key={plan.id} value={plan.id}>Năm {plan.year} · Phiên bản {plan.revision}</option>)}
            </select>
          </label>}
          {selected.requires.includes('reason') && (
            <div>
              <label className="label" htmlFor="reason">Lý do (bắt buộc)</label>
                <textarea id="reason" className="input min-h-20" value={reason} onChange={(e) => { idempotencyKey.current = null; setReason(e.target.value); }} maxLength={2000} />
            </div>
          )}
          {assessing && <fieldset className="grid gap-2">
            <legend className="label">Căn cứ chấm nghiệm thu</legend>
            <p>{criteriaVersion} · {score == null ? 'Chưa có biên bản đủ 5 phiếu' : score + '/10 · ' + (rating ? RATING[rating] : 'Không đạt')}</p>
            {score != null && invalidAssessment && <p className="text-bad">Kiểm tra kết quả đạt/không đạt và lý do điều chỉnh.</p>}
            <label className="text-sm">Lý do điều chỉnh (nếu có)<textarea className="input" maxLength={2000} value={adjustmentReason} onChange={(event) => { idempotencyKey.current = null; setAdjustmentReason(event.target.value); }} /></label>
          </fieldset>}
          {selected.action === 'return' && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="return-path">Trường cần bổ sung</label>
                <select id="return-path" className="input" value={returnPath} onChange={(e) => { idempotencyKey.current = null; setReturnPath(e.target.value); }}>
                  <option value="title">Tên đề tài</option><option value="summary">Tóm tắt</option><option value="field">Lĩnh vực</option><option value="budget">Kinh phí</option><option value="members">Thành viên</option><option value="attachments">Tài liệu đính kèm</option>
                </select>
              </div>
              <div>
                <label className="label" htmlFor="return-message">Nội dung cần bổ sung</label>
                <input id="return-message" className="input" value={returnMessage} onChange={(e) => { idempotencyKey.current = null; setReturnMessage(e.target.value); }} maxLength={1000} />
              </div>
            </div>
          )}
          {!selected.requires.includes('reason') && (
            <div>
              <label className="label" htmlFor="note">Ghi chú (không bắt buộc)</label>
              <input id="note" className="input" value={reason} onChange={(e) => { idempotencyKey.current = null; setReason(e.target.value); }} maxLength={2000} />
            </div>
          )}
          {error && (
            <p role="alert" className="text-sm text-bad">
              {error.message}
              {error.requestId && <span className="block text-xs text-muted">Mã yêu cầu: {error.requestId}</span>}
            </p>
          )}
          <div className="flex gap-2">
            <button type="button" disabled={run.isPending || !!missing || invalidAssessment} onClick={confirmAction} className={DANGER_ACTIONS.has(selected.action) ? 'btn-danger' : 'btn-primary'}>
              {run.isPending ? 'Đang xử lý…' : 'Xác nhận'}
            </button>
            <button type="button" className="btn-quiet" onClick={() => { setSelected(null); setError(null); }}>Hủy</button>
          </div>
        </div>
      )}
    </div>
  );
}
