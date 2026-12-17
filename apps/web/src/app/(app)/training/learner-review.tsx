'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, api, post } from '@/lib/api';

const states = {
  SUBMITTED: 'Chờ tiếp nhận', REVIEW: 'Đang xét duyệt', RETURNED: 'Cần bổ sung',
  APPROVED: 'Đã duyệt · chờ cấp tài khoản', REJECTED: 'Từ chối', PROVISIONED: 'Đã cấp tài khoản',
};
type Row = {
  id: string; requestNo: string; fullName: string; email: string; orgName: string | null;
  phone: string | null; trainingNeed: string | null; status: keyof typeof states; version: number; reason: string | null;
};
type Action = 'receive' | 'return' | 'reject' | 'approve';
const key = ['learner-account-requests'];

export function LearnerReview() {
  const query = useQuery({ queryKey: key, queryFn: () => api<Row[]>('/training/account-requests'), retry: false });
  return <section className="surface-raised space-y-4 p-5 sm:p-7">
    <h2 className="font-display text-2xl">Hồ sơ đăng ký tài khoản học viên</h2>
    {query.isLoading && <p role="status">Đang tải hồ sơ…</p>}
    {query.error && <p role="alert" className="text-sm text-bad">{query.error.message}</p>}
    {query.data?.length === 0 && <p className="text-sm text-muted">Chưa có hồ sơ đã nộp.</p>}
    <div className="grid gap-3 xl:grid-cols-2">
      {query.data?.map((row) => <ReviewCard key={row.id} row={row} />)}
    </div>
  </section>;
}

function ReviewCard({ row }: { row: Row }) {
  const client = useQueryClient();
  const [reason, setReason] = useState('');
  const review = useMutation({
    mutationFn: (action: Action) => post(`/training/account-requests/${row.id}/review`, {
      action, expectedVersion: row.version, ...(action === 'return' || action === 'reject' ? { reason: reason.trim() } : {}),
    }),
    onSuccess: async () => {
      setReason('');
      await client.invalidateQueries({ queryKey: key });
    },
    onError: async (err) => {
      if (err instanceof ApiError && err.status === 409) await client.invalidateQueries({ queryKey: key });
    },
  });
  const provision = useMutation({
    mutationFn: () => api(`/training/account-requests/${row.id}/provision`, {
      method: 'POST',
      headers: { 'Idempotency-Key': crypto.randomUUID() },
      body: JSON.stringify({ expectedVersion: row.version }),
    }),
    onSuccess: () => client.invalidateQueries({ queryKey: key }),
    onError: async (err) => {
      if (err instanceof ApiError && err.status === 409) await client.invalidateQueries({ queryKey: key });
    },
  });
  return <article className="min-w-0 space-y-3 rounded-xl border border-line p-4">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="min-w-0"><h3 className="break-words font-semibold">{row.fullName}</h3><p className="break-all text-xs text-muted">{row.requestNo}</p></div>
      <span className="rounded-full bg-ground px-3 py-1 text-xs">{states[row.status]}</span>
    </div>
    <p className="break-all text-sm text-muted">{row.email}{row.phone ? ` · ${row.phone}` : ''}</p>
    {row.orgName && <p className="break-words text-sm">Đơn vị: {row.orgName}</p>}
    {row.trainingNeed && <p className="whitespace-pre-wrap break-words text-sm">Nhu cầu: {row.trainingNeed}</p>}
    {row.reason && <p className="whitespace-pre-wrap break-words text-sm text-muted">Lý do: {row.reason}</p>}
    {row.status === 'SUBMITTED' && <button className="btn-primary" disabled={review.isPending} onClick={() => review.mutate('receive')}>Tiếp nhận</button>}
    {row.status === 'REVIEW' && <>
      <label className="block text-sm">Lý do trả hồ sơ hoặc từ chối
        <textarea className="input mt-1" value={reason} maxLength={2000} onChange={(event) => setReason(event.target.value)} />
      </label>
      <div className="flex flex-wrap gap-2">
        <button className="btn-quiet" disabled={review.isPending || reason.trim().length < 3} onClick={() => review.mutate('return')}>Trả bổ sung</button>
        <button className="btn-quiet text-bad" disabled={review.isPending || reason.trim().length < 3} onClick={() => review.mutate('reject')}>Từ chối</button>
        <button className="btn-primary" disabled={review.isPending} onClick={() => review.mutate('approve')}>Phê duyệt</button>
      </div>
    </>}
    {row.status === 'APPROVED' && <button className="btn-primary" disabled={provision.isPending} onClick={() => provision.mutate()}>{provision.isPending ? 'Đang cấp tài khoản…' : 'Cấp / liên kết tài khoản'}</button>}
    {row.status === 'PROVISIONED' && <p className="rounded-lg bg-brand-soft p-3 text-sm font-semibold text-brand-dark">Tài khoản đã được liên kết hoặc cấp. Trạng thái kích hoạt được người đăng ký xem qua hồ sơ của họ.</p>}
    {review.error && <p role="alert" className="text-sm text-bad">{review.error.message}</p>}
    {provision.error && <p role="alert" className="text-sm text-bad">{provision.error.message}</p>}
  </article>;
}
