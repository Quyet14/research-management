'use client';
import ResearchTemplates, { useForms } from '@/components/ResearchTemplates';
import criteria from '@/lib/bvhn.json';
import { RATING } from '@/lib/status';
import { ProposalSnapshot } from '@/components/ResearchProposals';
import { AcceptanceSnapshot, AcceptanceSnapshotView } from '@/components/AcceptanceDossier';
import type { ComponentProps } from 'react';
import { useState } from 'react';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, post } from '@/lib/api';
import { Me } from '@/lib/types';

type Session = {
  id: string; decisionNo: string; meetingAt: string; kind: string; state: string; version: number;
  signedReference: string | null; conclusion: string | null; canManage: boolean; canSign: boolean; canPublish: boolean;
  canMockSign: boolean;
  signatureVerifiedAt: string | null;
  minimumVotes: number;
  proposal: { revision: number; snapshot: ComponentProps<typeof ProposalSnapshot>['snapshot'] } | null;
  acceptanceSubmission: { versionNo: number; snapshot: AcceptanceSnapshot } | null;
  project: { id: string; code: string; title: string };
  documents: { id: string; kind: string; filename: string }[];
  summary: { averages: number[]; score: number; rating: keyof typeof RATING | null } |
    { passed: number; total: number; approved: boolean } | null;
  members: { ballot: number[] | keyof typeof decisions | null; id: string; duty: string; comment: string | null; votedAt: string | null; acknowledgedAt: string | null; mine: boolean }[];
};
const key = ['councils'];
const states: Record<string, string> = { DRAFT: 'Nháp', PENDING_SIGNATURE: 'Chờ ký', SIGNED: 'Đã ghi nhận bản ký ngoài hệ thống', PUBLISHED: 'Đã phát hành', CLOSED: 'Đã chốt biên bản' };
const duties: Record<string, string> = { CHAIR: 'Chủ tịch', SECRETARY: 'Thư ký', REVIEWER: 'Phản biện', MEMBER: 'Ủy viên' };

export default function CouncilsPage() {
  const client = useQueryClient();
  const [kind, setKind] = useState<'PROPOSAL' | 'ACCEPTANCE'>('PROPOSAL');
  const me = useQuery({ queryKey: ['me'], queryFn: async () => (await api<{ user: Me }>('/auth/me')).user });
  const sessions = useQuery({ queryKey: key, queryFn: () => api<Session[]>('/research/councils') });
  const canCreate = me.data?.permissions.includes('research.council.manage');
  const create = useMutation({ mutationFn: (input: object) => post('/research/councils', input), onSuccess: () => client.invalidateQueries({ queryKey: key }) });
  const projects = useQuery({
    queryKey: ['council-projects'],
    queryFn: () => api<{ items: { id: string; code: string; title: string; status: string }[] }>('/projects?pageSize=100'),
    enabled: !!canCreate,
  });
  return <main className="space-y-5">
    <header data-screen="councils" className="atlas-header app-page-header">
      <div className="relative z-10 max-w-3xl">
        <p className="eyebrow">THẨM ĐỊNH · HỢP THỨC HỒ SƠ</p>
        <h1 className="mt-2 font-display text-4xl font-bold text-white sm:text-5xl">Hội đồng nghiên cứu</h1>
        <p className="mt-3 max-w-2xl text-base font-medium text-white/90">Lập phiên họp, gán thành phần, ký quyết định, thu phiếu và chốt biên bản trong một luồng thống nhất.</p>
      </div>
    </header>
    {canCreate && <form className="surface-raised grid gap-3 p-5 sm:grid-cols-2" onSubmit={(event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const fields = new FormData(form);
      const members = ['CHAIR', 'SECRETARY', 'REVIEWER'].map((duty) => ({ email: fields.get(duty), duty }));
      for (const email of fields.getAll('member')) if (email) members.push({ email, duty: 'MEMBER' });
      create.mutate({
        projectId: fields.get('projectId'), kind: fields.get('kind'),
        decisionNo: fields.get('decisionNo'), meetingAt: new Date(String(fields.get('meetingAt'))).toISOString(), members,
      }, { onSuccess: () => form.reset() });
    }}>
      <label className="sm:col-span-2">Đề tài<select className="input" name="projectId" required>
        <option value="">Chọn đề tài</option>
        {projects.data?.items.filter((item) => kind === 'PROPOSAL'
          ? item.status === 'LIST_APPROVED'
          : ['IN_PROGRESS', 'ACCEPTANCE_PENDING', 'ACCEPTANCE_REVIEW'].includes(item.status)
        ).map((item) => <option key={item.id} value={item.id}>{item.code} · {item.title}</option>)}
      </select></label>
      <label>Loại hội đồng<select className="input" name="kind" value={kind} onChange={(event) => setKind(event.target.value as 'PROPOSAL' | 'ACCEPTANCE')}><option value="PROPOSAL">Đề cương</option><option value="ACCEPTANCE">Nghiệm thu</option></select></label>
      <label>Lịch họp<input className="input" type="datetime-local" name="meetingAt" required /></label>
      <label>Số quyết định<input className="input" name="decisionNo" maxLength={100} required /></label>
      {['CHAIR', 'SECRETARY', 'REVIEWER'].map((duty) => <label key={duty}>Email {duties[duty].toLowerCase()}<input className="input" type="email" name={duty} required /></label>)}
      {[1, 2].map(n => <label key={n}>Email ủy viên {n}<input className="input" type="email" name="member" required={kind === 'ACCEPTANCE'} /></label>)}
      <div><button className="btn-primary" disabled={create.isPending}>Lập phiên hội đồng</button></div>
      {(create.error || projects.error) && <p role="alert" className="text-bad">{(create.error ?? projects.error)?.message}</p>}
    </form>}
    {sessions.isLoading && <p role="status">Đang tải phiên hội đồng…</p>}
    {sessions.error && <p role="alert" className="text-bad">{sessions.error.message}</p>}
    {sessions.data?.length === 0 && <p className="text-muted">Chưa có phiên hội đồng trong phạm vi được cấp.</p>}
    {sessions.data?.map((session) => <CouncilCard key={session.id} session={session} />)}
  </main>;
}

function CouncilCard({ session }: { session: Session }) {
  const client = useQueryClient();
  const run = useMutation({
    mutationFn: (body: object) => post(`/research/councils/${session.id}/actions`, { ...body, expectedVersion: session.version }),
    onSettled: () => client.invalidateQueries({ queryKey: key }),
  });
  const stage = String(session.version) + session.members.find(m => m.mine)?.acknowledgedAt;
  const forms = useForms('council', session.id, stage);
  const voteFile = forms.data?.find(r => r.slot === (session.kind === 'PROPOSAL' ? 7 : 11) && r.submit)?.history[0];
  const minutes = forms.data?.find(r => r.slot === (session.kind === 'PROPOSAL' ? 8 : 12))?.history[0];
  const ownVote = session.members.find((item) => item.mine);
  const acknowledge = useMutation({
    mutationFn: () => post(`/research/councils/${session.id}/acknowledge`),
    onSuccess: () => client.invalidateQueries({ queryKey: key }),
  });
  const actions = [
    { show: session.state === 'DRAFT' && session.canManage, action: 'submit', label: 'Trình ký' },
    { show: session.canSign && (session.state === 'PENDING_SIGNATURE' || (session.state === 'SIGNED' && !session.signatureVerifiedAt)), action: 'record_signature', label: 'Ghi nhận và xác minh bản ký bên ngoài', field: 'signedReference', prompt: 'Mã tham chiếu văn bản đã ký' },
    { show: session.state === 'PENDING_SIGNATURE' && session.canMockSign, action: 'mock_sign', label: 'Ký thử (không có giá trị pháp lý)' },
    { show: session.state === 'SIGNED' && session.canPublish, action: 'publish', label: 'Phát hành đến thành viên' },
    { show: session.state === 'PUBLISHED' && !!ownVote?.acknowledgedAt && !ownVote.votedAt, action: 'vote', label: 'Nộp phiếu', field: 'comment', prompt: 'Nhận xét độc lập' },
    { show: session.state === 'PUBLISHED' && session.canManage && session.members.some((item) => item.votedAt), action: 'close', label: 'Chốt biên bản', field: 'conclusion', prompt: 'Biên bản và kết luận của hội đồng' },
  ];
  return <article className="surface-raised space-y-3 p-5">
    <h2 className="font-display text-xl">{session.project.code} · {session.project.title}</h2>
    <p className="text-sm text-muted">{session.kind === 'PROPOSAL' ? 'Đề cương' : 'Nghiệm thu'} · {session.decisionNo} · {new Date(session.meetingAt).toLocaleString('vi-VN')}</p>
    <p className="text-sm font-medium">{states[session.state]}</p>
    {session.kind === 'ACCEPTANCE' && session.state === 'CLOSED' && ownVote?.duty === 'SECRETARY' && <a className="btn-quiet" href={'/projects/' + session.project.id + '/recognition'}>Hồ sơ công nhận</a>}
    {session.signedReference && <p className="break-words text-sm">Tham chiếu bản ký: {session.signedReference} · {session.signatureVerifiedAt ? 'Đã xác minh qua cổng ký số' : 'Chưa xác minh qua cổng ký số'}</p>}
    {session.canManage && <p className="text-sm text-muted">Số phiếu tối thiểu để chốt phiên: {session.minimumVotes}</p>}
    {session.proposal && <details className="space-y-3 rounded-xl border border-line p-3">
      <summary className="cursor-pointer">Đề cương trình Hội đồng · phiên bản {session.proposal.revision}</summary>
      <ProposalSnapshot snapshot={session.proposal.snapshot} />
    </details>}
    {session.acceptanceSubmission && <details className="space-y-3 rounded-xl border border-line p-3">
      <summary className="cursor-pointer">Hồ sơ nghiệm thu · lần nộp {session.acceptanceSubmission.versionNo}</summary>
      <AcceptanceSnapshotView snapshot={session.acceptanceSubmission.snapshot} />
    </details>}
    <details className="atlas-disclosure"><summary>Thành viên và phiếu Hội đồng ({session.members.length})</summary>{session.members.map((item) => <div className="space-y-1 text-sm" key={item.id}>
      <p>{duties[item.duty]}{item.mine ? ' (bạn)' : ''} · {item.acknowledgedAt ? 'Đã xác nhận nhận quyết định' : 'Chưa xác nhận'} · {item.votedAt ? 'Đã nộp phiếu' : 'Chưa nộp phiếu'}</p>
      {Array.isArray(item.ballot) ? <ScoreTable values={item.ballot} /> : item.ballot && <p>{decisions[item.ballot]}</p>}
      {item.comment && <p className="whitespace-pre-wrap break-words">{item.comment}</p>}
    </div>)}</details>
    {ownVote && !ownVote.acknowledgedAt && ['PUBLISHED', 'CLOSED'].includes(session.state) &&
      <button className="btn-quiet" type="button" disabled={acknowledge.isPending} onClick={() => acknowledge.mutate()}>Xác nhận đã nhận quyết định</button>}
    {acknowledge.error && <p role="alert" className="text-sm text-bad">{acknowledge.error.message}</p>}
    {session.summary && ('score' in session.summary ?
      <details className="atlas-disclosure"><summary>PL12 · Trung bình 5 phiếu: {session.summary.score}/10 · {session.summary.rating ? RATING[session.summary.rating] : 'Không đạt'}</summary>
        <ScoreTable values={session.summary.averages} /></details> :
      <p>PL08 · {session.summary.passed}/{session.summary.total} phiếu đạt · {session.summary.approved ? 'Thực hiện' : 'Không thực hiện'}</p>)}
    {session.documents?.map(doc => <a key={doc.id} className="block break-all text-brand underline"
      href={`/api/v1/research/councils/${session.id}/documents/${doc.id}`}>
      {doc.kind === 'vote' ? 'Phiếu' : 'Biên bản'} · {doc.filename}</a>)}
    {session.conclusion && <p className="whitespace-pre-wrap break-words">Kết luận: {session.conclusion}</p>}
    <ResearchTemplates context="council" id={session.id} stage={stage} />
    {actions.filter((item) => item.show).map((item) => <form key={item.action} className="space-y-2" onSubmit={(event) => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      if (item.action === 'vote') {
        const acceptance = session.kind === 'ACCEPTANCE';
        const ballot = acceptance ? data.getAll('mark').map(Number) : data.get('decision');
        const comment = voteFile ? 'Nhận xét trong phiếu đã nộp, lần ' + voteFile.revision : acceptance ? data.get('comment') :
          topics.map((topic, i) => topic + ': ' + data.get('topic' + i)).join('\n');
        run.mutate({ action: 'vote', ballot, comment, formId: voteFile?.id });
        return;
      }
      run.mutate({ action: item.action, formId: item.action === 'close' ? minutes?.id : undefined,
        present: data.has('present') ? Number(data.get('present')) : undefined, ...(item.field ? { [item.field]: item.action === 'close' && minutes ? 'Theo biên bản đã nộp, lần ' + minutes.revision : data.get(item.field) } : {}) });
    }}>
      {item.action === 'vote' && session.kind === 'ACCEPTANCE' && <ScoreTable />}
      {item.action === 'vote' && session.kind === 'PROPOSAL' ? <ProposalBallot attached={!!voteFile} /> : item.field && !(item.action === 'vote' && voteFile) && !(item.action === 'close' && minutes) && <label className="block text-sm">{item.prompt}<textarea className="input" name={item.field} minLength={3} maxLength={item.field === 'signedReference' ? 250 : 10000} required /></label>}
      {item.action === 'close' && session.kind === 'PROPOSAL' && <label className="block text-sm">
        PL08 · Số thành viên có mặt (mỗi người nộp một phiếu)
        <input className="input" type="number" name="present" min={session.minimumVotes} max={session.members.length}
          defaultValue={session.members.length} required />
      </label>}
      <button className="btn-quiet" disabled={run.isPending}>{item.label}</button>
    </form>)}
    {run.error && <p role="alert" className="text-sm text-bad">{run.error.message}</p>}
  </article>;
}

const decisions = { PASS: 'Thông qua', REVISE: 'Thông qua nhưng cần chỉnh sửa', FAIL: 'Không thông qua' };
const topics = ['Tính cấp thiết và giá trị thực tiễn tại bệnh viện', 'Nội dung và phương pháp nghiên cứu',
  'Sản phẩm và khả năng ứng dụng', 'Tính mới, sáng tạo và không trùng lặp', 'Y đức trong nghiên cứu',
  'Năng lực chủ nhiệm và nhóm nghiên cứu', 'Tên đề tài sau điều chỉnh', 'Nội dung cần bổ sung/thay đổi'];

function ProposalBallot({ attached }: { attached: boolean }) {
  const [choice, setChoice] = useState('');
  return <fieldset className="grid gap-3 sm:grid-cols-2">
    <legend className="label">PL07 · Phiếu xét duyệt đề tài</legend>
    {!attached && topics.map((topic, i) => <label key={topic}>{topic}
      <textarea name={'topic' + i} className="input" maxLength={1100} required={i < 6 || (choice === 'REVISE' && i === 7)} />
    </label>)}
    <label>Kết luận<select className="input" name="decision" required onChange={e => setChoice(e.target.value)}>
      <option value="">Chọn kết luận</option>
      {Object.entries(decisions).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
    </select></label>
  </fieldset>;
}

function ScoreTable({ values }: { values?: number[] }) {
  const [scores, setScores] = useState<number[]>(() => criteria.map(() => 0));
  const points = values ?? scores;
  const total = Math.round(points.reduce((sum, v) => sum + v, 0) * 1000) / 1000;
  return <fieldset className="space-y-2 rounded-xl border border-line p-4">
    <legend className="label">{values ? 'Chi tiết điểm' : 'PL11 · Phiếu nghiệm thu'}</legend>
    {['I. Nội dung khoa học · 6 điểm', 'II. Hình thức toàn văn · 2 điểm', 'III. Trình bày của báo cáo viên · 2 điểm'].map((title, group) => {
      const start = [0, 8, 12][group];
      return <div key={title}><h3 className="my-3 font-semibold">{title}</h3>
        {criteria.slice(start, [8, 12, 15][group]).map(([label, max], offset) => {
          const i = start + offset;
          return <label key={i} className="flex items-center gap-3 border-t border-line py-2 text-sm">
            <span className="flex-1">{offset + 1}. {label}</span>
            {values ? values[i] : <input className="input max-w-24" type="number" name="mark" step="0.01" min={0} max={max} required
              onChange={e => { const next = [...scores]; next[i] = Number(e.target.value); setScores(next); }} />}
            <span className="w-14">/ {max}</span>
          </label>;
        })}
      </div>;
    })}
    <p className="font-semibold">Tổng: {total}/10 · {total >= 9 ? 'Xuất sắc' : total >= 7 ? 'Khá' : total >= 5 ? 'Trung bình' : 'Không đạt'}</p>
  </fieldset>;
}
