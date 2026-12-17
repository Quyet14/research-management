'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, post } from '@/lib/api';

type Program = { id: string; startsAt: string; endsAt: string; capacity: number };
type Participant = { id: string; personCode: string; fullName: string; attendance: string | null; result: string | null; notes: string | null; version: number; certificateNo: string | null; verifyToken: string | null };
const attendanceLabels: Record<string, string> = { PRESENT: 'Có mặt', ABSENT: 'Vắng', EXCUSED: 'Vắng có phép' };
const resultLabels: Record<string, string> = { PASSED: 'Đạt', FAILED: 'Chưa đạt' };

export function OutreachRoster({ program, permissions }: { program: Program; permissions: string[] }) {
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const register = permissions.includes('outreach.registration.manage');
  const attendance = permissions.includes('outreach.attendance.manage');
  const evaluate = permissions.includes('outreach.evaluation.manage');
  const certify = permissions.includes('outreach.certificate.issue');
  const allowed = register || attendance || evaluate || certify || permissions.includes('outreach.program.manage');
  const endpoint = `/outreach/programs/${program.id}/participants`;
  const key = ['outreach-roster', program.id];
  const roster = useQuery({ queryKey: key, queryFn: () => api<Participant[]>(endpoint), enabled: open && allowed, retry: false });
  const refresh = () => client.invalidateQueries({ queryKey: key });
  const add = useMutation({ mutationFn: (data: { personCode: string; fullName: string }) => post(endpoint, data), onSettled: refresh });
  const issue = useMutation({ mutationFn: (id: string) => post(`${endpoint}/${id}/certificate`), onSettled: refresh });
  const record = useMutation({
    mutationFn: ({ person, kind, status, notes }: { person: Participant; kind: string; status: string; notes?: string }) =>
      post(`${endpoint}/${person.id}/results`, { kind, status, notes, expectedVersion: person.version }),
    onSettled: refresh,
  });
  if (!allowed) return null;
  const now = Date.now();
  return <div className="w-full space-y-3">
    <button type="button" className="btn-quiet" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Ẩn danh sách' : 'Danh sách và kết quả'}</button>
    {open && <div className="space-y-3 rounded-xl border border-line p-4">
      {roster.isLoading && <p role="status">Đang tải danh sách…</p>}
      {roster.data && <p className="text-sm text-muted">{roster.data.length}/{program.capacity} người đã ghi danh</p>}
      {(roster.error || add.error || record.error || issue.error) && <p role="alert" className="text-sm text-bad">{(roster.error ?? add.error ?? record.error ?? issue.error)?.message}</p>}
      {register && roster.data && now < Date.parse(program.startsAt) && roster.data.length < program.capacity &&
        <form className="flex flex-wrap items-end gap-2" onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const data = new FormData(form);
          add.mutate({ personCode: String(data.get('code')), fullName: String(data.get('name')) }, { onSuccess: () => form.reset() });
        }}>
          <label className="text-sm">Mã cán bộ<input className="input" name="code" maxLength={60} required /></label>
          <label className="text-sm">Họ tên<input className="input" name="name" minLength={2} maxLength={200} required /></label>
          <button className="btn-primary" disabled={add.isPending}>Ghi danh</button>
        </form>}
      {roster.data?.map((person) => <div key={person.id} className="space-y-2 border-t border-line pt-3">
        <p className="text-sm font-medium">{person.fullName} · {person.personCode}</p>
        <p className="text-sm text-muted">{attendanceLabels[person.attendance ?? ''] ?? 'Chưa điểm danh'} · {resultLabels[person.result ?? ''] ?? 'Chưa đánh giá'}</p>
        {person.notes && <p className="break-words text-sm">{person.notes}</p>}
        {attendance && !person.result && now >= Date.parse(program.startsAt) && <div className="flex flex-wrap gap-2">
          {Object.entries(attendanceLabels).map(([status, label]) => <button key={status} className="btn-quiet" disabled={record.isPending || person.attendance === status}
            onClick={() => record.mutate({ person, kind: 'attendance', status })}>{label}</button>)}
        </div>}
        {evaluate && !person.certificateNo && person.attendance === 'PRESENT' && now >= Date.parse(program.endsAt) &&
          <form key={person.version} className="flex flex-wrap items-end gap-2" onSubmit={(event) => {
            event.preventDefault();
            const fields = new FormData(event.currentTarget);
            record.mutate({ person, kind: 'evaluation', status: String(fields.get('result')), notes: String(fields.get('notes')) });
          }}>
            <label className="text-sm">Kết quả<select className="input" name="result" defaultValue={person.result ?? 'PASSED'}><option value="PASSED">Đạt</option><option value="FAILED">Chưa đạt</option></select></label>
            <label className="text-sm">Nhận xét<input className="input" name="notes" defaultValue={person.notes ?? ''} minLength={3} maxLength={3000} required /></label>
            <button className="btn-quiet" disabled={record.isPending}>Lưu kết quả</button>
          </form>}
        {certify && person.result === 'PASSED' && !person.certificateNo && now >= Date.parse(program.endsAt) &&
          <button className="btn-quiet" disabled={issue.isPending} onClick={() => issue.mutate(person.id)}>Cấp chứng nhận</button>}
        {person.certificateNo && person.verifyToken && <a className="block break-all text-sm text-brand underline"
          href={`/certificates/${encodeURIComponent(person.certificateNo)}/verify?token=${encodeURIComponent(person.verifyToken)}`}>Tra cứu chứng nhận {person.certificateNo}</a>}
      </div>)}
    </div>}
  </div>;
}
