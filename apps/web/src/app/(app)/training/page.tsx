'use client';

import { FormEvent, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, api, apiBlob, post } from '@/lib/api';
import { fmtDate } from '@/lib/status';
import { Me, OrgUnit } from '@/lib/types';
import { LearnerReview } from './learner-review';

type ClassState = 'DRAFT' | 'OPEN' | 'CLOSED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
type EnrollmentState = 'SUBMITTED' | 'RECEIVED' | 'RETURNED' | 'REJECTED' | 'APPROVED' | 'ENROLLED' | 'IN_TRAINING' | 'EVALUATION' | 'COMPLETED' | 'NOT_COMPLETED' | 'CERTIFIED' | 'WITHDRAWN';
type TrainingClass = { id: string; programId: string; code: string; title: string; startsAt: string; endsAt: string; venue: string | null; capacity: number | null; enrolledCount: number; status: ClassState; version: number };
type TrainingProgram = { id: string; code: string; title: string; description: string; orgUnitId: string; orgUnit: OrgUnit; registrationTarget: 'PROGRAM' | 'CLASS'; registrationOpensAt: string | null; registrationClosesAt: string | null; capacity: number | null; enrolledCount: number; minimumAttendancePercent: number | null; passingScore: number | null; status: 'DRAFT' | 'PUBLISHED' | 'CLOSED' | 'ARCHIVED'; version: number; classes: TrainingClass[]; _count: { enrollments: number } };
type Enrollment = { id: string; programId: string; classId: string | null; userId: string; status: EnrollmentState; version: number; reason: string | null; user: { id: string; fullName: string; email: string; orgUnitId: string | null }; class: TrainingClass | null; history: { action: string; fromStatus: EnrollmentState; toStatus: EnrollmentState; reason: string | null; createdAt: string }[]; evaluation: { score: number; attendancePercent: number; passed: boolean; comments: string | null } | null; certificate: { serialNo: string; issuedAt: string } | null };
type MyEnrollment = { id: string; programId: string; classId: string | null; status: EnrollmentState; version: number; reason: string | null; program: { id: string; code: string; title: string }; class: TrainingClass | null; evaluation: { score: number; attendancePercent: number; passed: boolean; comments: string | null } | null; certificate: { serialNo: string | null; issuedAt: string | null; status: CertificateState; verifyToken: string | null } | null; latestSubmission: { state: string; receiptCode: string | null; submittedAt: string; receivedAt: string | null } | null };
type CertificateDelivery = { id: string; status: 'SENT' | 'READ' | 'DOWNLOADED'; sentAt: string; certificate: { id: string; serialNo: string | null; enrollment: { program: { code: string; title: string } } } };
type Session = { id: string; code: string; topic: string; startsAt: string; endsAt: string };
type CertificateState = 'DRAFT' | 'SIGN_PENDING' | 'SIGNED' | 'ISSUED' | 'PUBLISHED' | 'RETURNED' | 'SIGN_FAILED';
type TrainingCertificate = { id: string; serialNo: string | null; status: CertificateState; version: number; returnedReason: string | null };
type RosterRow = { id: string; user: { fullName: string; email: string }; status: EnrollmentState; evaluation: { score: number; attendancePercent: number; passed: boolean } | null; certificate: TrainingCertificate | null; attendance: { sessionId: string; status: 'PRESENT' | 'ABSENT' | 'EXCUSED' }[] };
type OutboundNominee = { id: string; fullName: string; email: string | null; employeeCode: string | null; jobTitle: string | null; status: string; result: string | null; followUp: string | null; followUpDueAt: string | null; version: number };
type OutboundPlan = { id: string; code: string; title: string; provider: string; description: string; orgUnitId: string; startsAt: string; endsAt: string; budget: string | null; status: string; version: number; nominees: OutboundNominee[] };
type OutboundRequest = { id: string; requestNo: string; requesterId: string; orgUnitId: string; title: string; provider: string; description: string; startsAt: string; endsAt: string; budgetEstimate: string | null; evidence: { name: string; storageKey: string }[] | null; status: 'DRAFT' | 'SUBMITTED' | 'UNIT_RETURNED' | 'UNIT_APPROVED' | 'OFFICER_RECEIVED' | 'OFFICER_REJECTED' | 'APPROVED' | 'IN_PROGRESS' | 'COMPLETION_PENDING' | 'COMPLETED' | 'CANCELLED'; version: number; reason: string | null; adjustmentRequested: string | null; result: string | null; followUp: string | null; followUpDueAt: string | null };
type TrainingDocument = { id: string; documentType: 'ADMISSION' | 'ASSIGNMENT' | 'RESULT_CONFIRMATION' | 'ADJUSTMENT' | 'COMPLETION_CERTIFICATE'; serialNo: string | null; title: string; content: unknown; status: 'DRAFT' | 'SIGN_PENDING' | 'SIGNED' | 'ISSUED' | 'PUBLISHED' | 'RETURNED' | 'SIGN_FAILED'; version: number; signFailureReason: string | null; returnedReason: string | null; deliveries: { userId: string; status: string }[] };

const labels: Record<EnrollmentState, string> = {
  SUBMITTED: 'Chờ tiếp nhận', RECEIVED: 'Đã tiếp nhận', RETURNED: 'Cần bổ sung', REJECTED: 'Không được duyệt',
  APPROVED: 'Đã phê duyệt', ENROLLED: 'Đã ghi danh', IN_TRAINING: 'Đang học', EVALUATION: 'Chờ đánh giá',
  COMPLETED: 'Hoàn thành', NOT_COMPLETED: 'Chưa đạt', CERTIFIED: 'Đã cấp chứng nhận', WITHDRAWN: 'Đã rút',
};

export default function TrainingPage() {
  const me = useQuery({ queryKey: ['me'], queryFn: async () => (await api<{ user: Me }>('/auth/me')).user });
  const programs = useQuery({ queryKey: ['training-programs'], queryFn: () => api<TrainingProgram[]>('/training/programs') });
  const mine = useQuery({ queryKey: ['training-mine'], queryFn: () => api<MyEnrollment[]>('/training/my/enrollments') });
  const units = useQuery({
    queryKey: ['org-units'],
    queryFn: () => api<OrgUnit[]>('/org-units'),
    enabled: !!me.data?.permissions.includes('orgunit.read'),
  });
  const canManagePrograms = !!me.data?.permissions.includes('training.program.manage');
  const hasOperations = !!(me.data?.permissions.includes('training.account_request.review') || me.data?.permissions.includes('training.outbound.manage') || me.data?.permissions.includes('training.outbound.review') || me.data?.permissions.includes('training.certificate.issue') || me.data?.permissions.includes('decision.sign') || me.data?.permissions.includes('publication.manage'));
  const [activeView, setActiveView] = useState<'programs' | 'enrollments' | 'certificates' | 'operations'>('programs');

  return <div className="training-page space-y-5">
    <header data-screen="training" className="atlas-header app-page-header">
      <div className="relative z-10 flex h-full flex-wrap items-end justify-between gap-4">
        <div><p className="eyebrow">ĐÀO TẠO NỘI VIỆN</p><h1 className="mt-2 font-display text-4xl font-bold text-white sm:text-5xl">Chương trình học tập</h1><p className="mt-3 max-w-2xl text-base font-medium leading-7 text-white/90">Đăng ký, tiếp nhận, lịch lớp, điểm danh và kết quả trong một hồ sơ thống nhất.</p></div>
        <div className="shrink-0 rounded-2xl border border-teal-200 bg-white/80 px-4 py-2 text-teal-800 shadow-sm"><span className="num block text-3xl font-bold">{mine.data?.length ?? '—'}</span><span className="mt-1 block text-sm font-semibold text-ink">đăng ký của tôi</span></div>
      </div>
    </header>

    <div className="training-tabs" role="tablist" aria-label="Nội dung đào tạo">
      <button id="training-tab-programs" type="button" role="tab" aria-controls="training-programs-panel" aria-selected={activeView === 'programs'} onClick={() => setActiveView('programs')}>Chương trình</button>
      <button id="training-tab-enrollments" type="button" role="tab" aria-controls="training-enrollments-panel" aria-selected={activeView === 'enrollments'} onClick={() => setActiveView('enrollments')}>Đăng ký của tôi</button>
      <button id="training-tab-certificates" type="button" role="tab" aria-controls="training-certificates-panel" aria-selected={activeView === 'certificates'} onClick={() => setActiveView('certificates')}>Chứng nhận</button>
      {hasOperations && <button id="training-tab-operations" type="button" role="tab" aria-controls="training-operations-panel" aria-selected={activeView === 'operations'} onClick={() => setActiveView('operations')}>Nghiệp vụ quản lý</button>}
    </div>

    {activeView === 'programs' && <div id="training-programs-panel" role="tabpanel" aria-labelledby="training-tab-programs" className="training-panel space-y-4">
    {canManagePrograms && <div className="training-create"><CreateProgram units={units.data ?? []} /></div>}

    <section id="training-programs" className="training-section space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="eyebrow">DANH MỤC ĐÀO TẠO</p><h2 className="mt-1 font-display text-2xl">Chương trình đang quản lý / mở đăng ký</h2></div><span className="text-sm text-muted">{programs.data?.length ?? 0} chương trình</span></div>
      {programs.isLoading && <p className="text-sm text-muted">Đang tải chương trình…</p>}
      {programs.error && <p role="alert" className="rounded-xl bg-bad-soft p-4 text-sm text-bad">Không tải được chương trình đào tạo.</p>}
      <div className="grid gap-4 xl:grid-cols-2">{programs.data?.map((program) => <ProgramCard key={program.id} program={program} me={me.data!} />)}</div>
      {programs.data?.length === 0 && !programs.isLoading && <div className="surface-raised p-8 text-center text-sm text-muted">Chưa có chương trình được công bố hoặc thuộc phạm vi quản lý của bạn.</div>}
    </section>
    </div>}

    {activeView === 'enrollments' && <div id="training-enrollments-panel" role="tabpanel" aria-labelledby="training-tab-enrollments"><MyEnrollments rows={mine.data ?? []} /></div>}
    {activeView === 'certificates' && <div id="training-certificates-panel" role="tabpanel" aria-labelledby="training-tab-certificates"><MyCertificateDeliveries /></div>}

    {activeView === 'operations' && hasOperations && <section id="training-operations-panel" role="tabpanel" aria-labelledby="training-tab-operations" className="training-operations">
      <div className="mb-4"><p className="eyebrow">DÀNH CHO NGƯỜI PHỤ TRÁCH</p><h2 className="mt-1">Nghiệp vụ quản lý đào tạo</h2><p className="mt-1 text-sm text-muted">Tiếp nhận hồ sơ, quản lý chương trình và xử lý văn bản theo quyền được cấp.</p></div>
      <div className="space-y-5">
        {me.data?.permissions.includes('training.account_request.review') && <LearnerReview />}
        <OutboundTraining units={units.data ?? []} permissions={me.data?.permissions ?? []} />
        <OutboundRequests permissions={me.data?.permissions ?? []} />
        <TrainingDocuments permissions={me.data?.permissions ?? []} />
      </div>
    </section>}
  </div>;
}

function TrainingDocuments({ permissions }: { permissions: string[] }) {
  const qc = useQueryClient();
  const canIssue = permissions.includes('training.certificate.issue');
  const canSign = permissions.includes('decision.sign');
  const canPublish = permissions.includes('publication.manage');
  const query = useQuery({ queryKey: ['training-documents'], queryFn: () => api<TrainingDocument[]>('/training/documents') });
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ documentType: 'ADMISSION' as TrainingDocument['documentType'], title: '', content: '{\n  "ghi_chu": ""\n}' });
  const [reason, setReason] = useState<Record<string, string>>({});
  const [signedKey, setSignedKey] = useState<Record<string, string>>({});
  const [signedSha, setSignedSha] = useState<Record<string, string>>({});
  const [recipients, setRecipients] = useState<Record<string, string>>({});

  const create = useMutation({
    mutationFn: () => {
      let content: unknown;
      try { content = JSON.parse(form.content); }
      catch { throw new ApiError(400, 'INVALID_JSON', 'Nội dung dự thảo phải là JSON hợp lệ'); }
      return post('/training/documents', { documentType: form.documentType, title: form.title, content });
    },
    onSuccess: () => { setOpen(false); setForm({ documentType: 'ADMISSION', title: '', content: '{\n  "ghi_chu": ""\n}' }); qc.invalidateQueries({ queryKey: ['training-documents'] }); },
  });
  const action = useMutation({
    mutationFn: ({ row, action }: { row: TrainingDocument; action: string }) => post(`/training/documents/${row.id}/actions`, {
      action, expectedVersion: row.version,
      ...(reason[row.id] ? { reason: reason[row.id] } : {}),
      ...(signedKey[row.id] ? { signedDocumentKey: signedKey[row.id] } : {}),
      ...(signedSha[row.id] ? { signedDocumentSha256: signedSha[row.id] } : {}),
      ...(recipients[row.id] ? { recipientUserIds: recipients[row.id].split(/[,\n]/).map((value) => value.trim()).filter(Boolean) } : {}),
    }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['training-documents'] }),
  });
  const labels: Record<TrainingDocument['status'], string> = {
    DRAFT: 'Bản nháp', SIGN_PENDING: 'Chờ ký', SIGNED: 'Đã ký', ISSUED: 'Đã ban hành',
    PUBLISHED: 'Đã phát hành', RETURNED: 'Đã trả bổ sung', SIGN_FAILED: 'Ký lỗi',
  };
  if (!canIssue && !canSign && !canPublish) return null;
  return <section className="surface-raised space-y-5 p-5 sm:p-7">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><p className="eyebrow">VĂN BẢN ĐÀO TẠO</p><h2 className="mt-1 font-display text-2xl">Quyết định, xác nhận, điều chỉnh và chứng nhận</h2></div>
      {canIssue && <button className="btn-primary" onClick={() => setOpen((value) => !value)}>{open ? 'Đóng' : 'Tạo văn bản'}</button>}
    </div>
    {open && <form className="grid gap-3 rounded-xl border border-line bg-ground/60 p-4 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); create.mutate(); }}>
      <select className="input" value={form.documentType} onChange={(event) => setForm({ ...form, documentType: event.target.value as TrainingDocument['documentType'] })}>
        <option value="ADMISSION">Quyết định tiếp nhận</option><option value="ASSIGNMENT">Quyết định phân công</option><option value="RESULT_CONFIRMATION">Văn bản xác nhận kết quả</option><option value="ADJUSTMENT">Văn bản điều chỉnh</option><option value="COMPLETION_CERTIFICATE">Giấy chứng nhận hoàn thành</option>
      </select>
      <input className="input" required placeholder="Tên văn bản" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
      <textarea className="input min-h-32 font-mono text-xs sm:col-span-2" value={form.content} onChange={(event) => setForm({ ...form, content: event.target.value })} />
      {create.error && <p className="text-sm text-bad sm:col-span-2">{create.error instanceof ApiError ? create.error.message : 'JSON nội dung không hợp lệ hoặc không tạo được văn bản'}</p>}
      <button className="btn-primary sm:col-span-2" disabled={create.isPending}>Lưu dự thảo</button>
    </form>}
    {query.isLoading && <p className="text-sm text-muted">Đang tải văn bản…</p>}
    {query.error && <p className="text-sm text-bad">{query.error.message}</p>}
    <div className="grid gap-3 xl:grid-cols-2">
      {query.data?.map((row) => <article key={row.id} className="rounded-xl border border-line bg-paper p-4">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="eyebrow">{row.serialNo || 'Chưa cấp số'} · {row.documentType}</p><h3 className="mt-1 font-display text-lg">{row.title}</h3></div><span className="rounded-full bg-ground px-3 py-1 text-xs font-bold">{labels[row.status]}</span></div>
        {row.returnedReason && <p className="mt-2 text-sm text-warn">Lý do trả: {row.returnedReason}</p>}
        {row.signFailureReason && <p className="mt-2 text-sm text-bad">Ký lỗi: {row.signFailureReason}</p>}
        <details className="mt-3 rounded-lg border border-line p-3"><summary className="cursor-pointer text-sm font-semibold">Xem dữ liệu dự thảo</summary><pre className="mt-2 overflow-x-auto whitespace-pre-wrap text-xs text-muted">{JSON.stringify(row.content, null, 2)}</pre></details>
        {row.status === 'SIGN_PENDING' && (canSign || canIssue) && <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <input className="input" placeholder="Lý do trả hoặc ký lỗi" value={reason[row.id] ?? ''} onChange={(event) => setReason({ ...reason, [row.id]: event.target.value })} />
          {canSign && <><input className="input" placeholder="Khóa tệp bản ký" value={signedKey[row.id] ?? ''} onChange={(event) => setSignedKey({ ...signedKey, [row.id]: event.target.value })} /><input className="input" placeholder="SHA-256 bản ký" value={signedSha[row.id] ?? ''} onChange={(event) => setSignedSha({ ...signedSha, [row.id]: event.target.value })} /></>}
        </div>}
        {row.status === 'ISSUED' && canPublish && <input className="input mt-3" placeholder="UUID người nhận, cách nhau bằng dấu phẩy" value={recipients[row.id] ?? ''} onChange={(event) => setRecipients({ ...recipients, [row.id]: event.target.value })} />}
        <div className="mt-3 flex flex-wrap gap-2">
          {canIssue && (row.status === 'DRAFT' || row.status === 'RETURNED' || row.status === 'SIGN_FAILED') && <button className="btn-primary" disabled={action.isPending} onClick={() => action.mutate({ row, action: 'submit-sign' })}>Trình ký</button>}
          {canSign && row.status === 'SIGN_PENDING' && <><button className="btn-primary" disabled={action.isPending || !signedKey[row.id] || !signedSha[row.id]} onClick={() => action.mutate({ row, action: 'sign' })}>Ghi nhận ký số</button><button className="btn-quiet text-bad" disabled={action.isPending || !reason[row.id]?.trim()} onClick={() => action.mutate({ row, action: 'sign-failed' })}>Ghi ký lỗi</button><button className="btn-quiet" disabled={action.isPending || !reason[row.id]?.trim()} onClick={() => action.mutate({ row, action: 'return' })}>Trả bổ sung</button></>}
          {canIssue && row.status === 'SIGNED' && <button className="btn-primary" disabled={action.isPending} onClick={() => action.mutate({ row, action: 'issue' })}>Ban hành văn bản</button>}
          {canPublish && row.status === 'ISSUED' && <button className="btn-primary" disabled={action.isPending || !recipients[row.id]?.trim()} onClick={() => action.mutate({ row, action: 'publish' })}>Phát hành theo người nhận</button>}
          {row.status === 'PUBLISHED' && <><button className="btn-quiet" onClick={() => post(`/training/documents/${row.id}/read`)}>Đánh dấu đã xem</button><button className="btn-primary" onClick={async () => { const data = await apiBlob(`/training/documents/${row.id}/download`); const url = URL.createObjectURL(data.blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = data.filename; anchor.click(); URL.revokeObjectURL(url); }}>Tải bản ký đã phát hành</button></>}
        </div>
        {action.error && <p className="mt-2 text-sm text-bad">{action.error.message}</p>}
      </article>)}
      {query.data?.length === 0 && <p className="rounded-xl bg-ground p-5 text-center text-sm text-muted sm:col-span-2">Chưa có văn bản đào tạo.</p>}
    </div>
  </section>;
}

function OutboundRequests({ permissions }: { permissions: string[] }) {
  const qc = useQueryClient();
  const canUnitReview = permissions.includes('training.outbound.review');
  const canOfficerManage = permissions.includes('training.outbound.manage');
  const query = useQuery({ queryKey: ['training-outbound-requests'], queryFn: () => api<OutboundRequest[]>('/training/outbound/requests') });
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<Record<string, string>>({});
  const [adjustment, setAdjustment] = useState<Record<string, string>>({});
  const [result, setResult] = useState<Record<string, string>>({});
  const [followUp, setFollowUp] = useState<Record<string, string>>({});
  const [evidence, setEvidence] = useState<Record<string, string>>({});
  const [form, setForm] = useState({ title: '', provider: '', description: '', startsAt: '', endsAt: '', budgetEstimate: '' });

  const create = useMutation({
    mutationFn: () => post('/training/outbound/requests', {
      ...form,
      startsAt: new Date(form.startsAt).toISOString(),
      endsAt: new Date(form.endsAt).toISOString(),
      budgetEstimate: form.budgetEstimate ? Number(form.budgetEstimate) : undefined,
    }),
    onSuccess: async () => {
      setOpen(false);
      setForm({ title: '', provider: '', description: '', startsAt: '', endsAt: '', budgetEstimate: '' });
      await qc.invalidateQueries({ queryKey: ['training-outbound-requests'] });
    },
  });
  const action = useMutation({
    mutationFn: ({ row, action }: { row: OutboundRequest; action: string }) => post(`/training/outbound/requests/${row.id}/actions`, {
      action, expectedVersion: row.version,
      ...(reason[row.id] ? { reason: reason[row.id] } : {}),
      ...(adjustment[row.id] ? { adjustment: adjustment[row.id] } : {}),
      ...(result[row.id] ? { result: result[row.id] } : {}),
      ...(followUp[row.id] ? { followUp: followUp[row.id] } : {}),
      ...(evidence[row.id] ? { evidence: evidence[row.id].split('\n').map((line) => line.trim()).filter(Boolean).map((line, index) => {
        const [name, storageKey] = line.split('|').map((part) => part.trim());
        return { name: name || `Minh chứng ${index + 1}`, storageKey: storageKey || `request-evidence-${row.id}-${index + 1}` };
      }) } : {}),
    }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['training-outbound-requests'] }),
  });
  const labels: Record<OutboundRequest['status'], string> = {
    DRAFT: 'Bản nháp', SUBMITTED: 'Chờ lãnh đạo đơn vị', UNIT_RETURNED: 'Đơn vị yêu cầu bổ sung',
    UNIT_APPROVED: 'Đơn vị đã xác nhận', OFFICER_RECEIVED: 'Đào tạo đã tiếp nhận', OFFICER_REJECTED: 'Đào tạo từ chối',
    APPROVED: 'Đã phê duyệt', IN_PROGRESS: 'Đang đi học', COMPLETION_PENDING: 'Chờ xác nhận kết quả',
    COMPLETED: 'Hoàn tất', CANCELLED: 'Đã hủy',
  };
  return <section className="surface-raised space-y-5 p-5 sm:p-7">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><p className="eyebrow">ĐỀ NGHỊ CỬ ĐI HỌC</p><h2 className="mt-1 font-display text-2xl">Hồ sơ từ nhân viên đến phê duyệt và kết quả</h2></div>
      <button className="btn-primary" onClick={() => setOpen((value) => !value)}>{open ? 'Đóng biểu mẫu' : 'Nộp đề nghị'}</button>
    </div>
    {open && <form className="grid gap-3 rounded-xl border border-line bg-ground/60 p-4 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); create.mutate(); }}>
      <input className="input" required placeholder="Tên khóa học / mục tiêu" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
      <input className="input" required placeholder="Cơ sở / đơn vị đào tạo" value={form.provider} onChange={(event) => setForm({ ...form, provider: event.target.value })} />
      <label className="text-xs text-muted">Bắt đầu<input className="input mt-1" type="datetime-local" required value={form.startsAt} onChange={(event) => setForm({ ...form, startsAt: event.target.value })} /></label>
      <label className="text-xs text-muted">Kết thúc<input className="input mt-1" type="datetime-local" required value={form.endsAt} onChange={(event) => setForm({ ...form, endsAt: event.target.value })} /></label>
      <input className="input" type="number" min="0" step="0.01" placeholder="Kinh phí dự kiến" value={form.budgetEstimate} onChange={(event) => setForm({ ...form, budgetEstimate: event.target.value })} />
      <textarea className="input min-h-24 sm:col-span-2" required placeholder="Nội dung, lý do cử đi học và kết quả mong đợi" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
      {create.error && <p className="text-sm text-bad sm:col-span-2">{create.error.message}</p>}
      <button className="btn-primary sm:col-span-2" disabled={create.isPending}>{create.isPending ? 'Đang lưu…' : 'Lưu và nộp đề nghị'}</button>
    </form>}
    {query.isLoading && <p className="text-sm text-muted">Đang tải đề nghị…</p>}
    {query.error && <p className="text-sm text-bad">{query.error.message}</p>}
    <div className="space-y-3">
      {query.data?.map((row) => <article key={row.id} className="rounded-xl border border-line bg-paper p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="eyebrow">{row.requestNo}</p><h3 className="mt-1 font-display text-xl">{row.title}</h3><p className="mt-1 text-sm text-muted">{row.provider} · {fmtDate(row.startsAt)} – {fmtDate(row.endsAt)}{row.budgetEstimate ? ` · ${Number(row.budgetEstimate).toLocaleString('vi-VN')} ₫` : ''}</p></div><span className="rounded-full bg-ground px-3 py-1 text-xs font-bold">{labels[row.status]}</span></div>
        <p className="mt-3 text-sm leading-6 text-ink">{row.description}</p>
        {(row.reason || row.adjustmentRequested) && <p className="mt-2 text-sm text-warn">{row.reason ? `Lý do: ${row.reason}` : `Điều chỉnh: ${row.adjustmentRequested}`}</p>}
        {(row.result || row.followUp) && <div className="mt-3 rounded-xl bg-ground p-3 text-sm"><p><strong>Kết quả:</strong> {row.result || 'Chưa ghi nhận'}</p>{row.followUp && <p className="mt-1"><strong>Hậu đào tạo:</strong> {row.followUp}</p>}</div>}
        {['SUBMITTED', 'UNIT_APPROVED', 'OFFICER_RECEIVED', 'OFFICER_REJECTED'].includes(row.status) && (canUnitReview || canOfficerManage) && <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <label className="text-xs font-semibold text-muted">Lý do trả / bổ sung / từ chối
            <textarea className="input mt-1 min-h-20" value={reason[row.id] ?? ''} maxLength={2000} onChange={(event) => setReason({ ...reason, [row.id]: event.target.value })} />
          </label>
          {row.status === 'OFFICER_RECEIVED' && <label className="text-xs font-semibold text-muted">Nội dung điều chỉnh / gia hạn
            <textarea className="input mt-1 min-h-20" value={adjustment[row.id] ?? ''} maxLength={2000} onChange={(event) => setAdjustment({ ...adjustment, [row.id]: event.target.value })} />
          </label>}
        </div>}
        {row.status === 'IN_PROGRESS' && <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="text-xs font-semibold text-muted">Nội dung điều chỉnh / gia hạn
            <textarea className="input mt-1 min-h-20" value={adjustment[row.id] ?? ''} maxLength={2000} onChange={(event) => setAdjustment({ ...adjustment, [row.id]: event.target.value })} />
          </label>
          <label className="text-xs font-semibold text-muted">Báo cáo kết quả
            <textarea className="input mt-1 min-h-20" value={result[row.id] ?? ''} maxLength={5000} onChange={(event) => setResult({ ...result, [row.id]: event.target.value })} />
          </label>
          <label className="text-xs font-semibold text-muted sm:col-span-2">Tên minh chứng và mã/tệp tham chiếu (mỗi dòng)
            <textarea className="input mt-1 min-h-20" value={evidence[row.id] ?? ''} placeholder={'Chứng chỉ đào tạo | chứng-chi.pdf\nBáo cáo học tập | bao-cao.pdf'} onChange={(event) => setEvidence({ ...evidence, [row.id]: event.target.value })} />
          </label>
        </div>}
        <div className="mt-3 flex flex-wrap gap-2">
          {['DRAFT', 'UNIT_RETURNED'].includes(row.status) && <button className="btn-primary" disabled={action.isPending} onClick={() => action.mutate({ row, action: 'submit' })}>Nộp đề nghị</button>}
          {row.status === 'SUBMITTED' && canUnitReview && <><button className="btn-primary" disabled={action.isPending} onClick={() => action.mutate({ row, action: 'unit-approve' })}>Lãnh đạo đơn vị xác nhận</button><button className="btn-quiet text-bad" disabled={action.isPending || !reason[row.id]?.trim()} onClick={() => action.mutate({ row, action: 'unit-return' })}>Yêu cầu bổ sung</button></>}
          {row.status === 'UNIT_APPROVED' && canOfficerManage && <><button className="btn-primary" disabled={action.isPending} onClick={() => action.mutate({ row, action: 'officer-receive' })}>Đào tạo tiếp nhận</button><button className="btn-quiet text-bad" disabled={action.isPending || !reason[row.id]?.trim()} onClick={() => action.mutate({ row, action: 'officer-reject' })}>Từ chối hồ sơ</button></>}
          {row.status === 'OFFICER_RECEIVED' && canUnitReview && <button className="btn-primary" disabled={action.isPending} onClick={() => action.mutate({ row, action: 'approve' })}>Phê duyệt quyết định</button>}
          {row.status === 'APPROVED' && canOfficerManage && <button className="btn-primary" disabled={action.isPending} onClick={() => action.mutate({ row, action: 'start' })}>Xác nhận bắt đầu</button>}
          {row.status === 'IN_PROGRESS' && canOfficerManage && <button className="btn-primary" disabled={action.isPending || !adjustment[row.id]?.trim()} onClick={() => action.mutate({ row, action: 'adjust' })}>Ghi nhận điều chỉnh</button>}
          {row.status === 'IN_PROGRESS' && <button className="btn-primary" disabled={action.isPending || !result[row.id]?.trim() || !evidence[row.id]?.trim()} onClick={() => action.mutate({ row, action: 'submit-result' })}>Nộp báo cáo và minh chứng</button>}
          {row.status === 'IN_PROGRESS' && canOfficerManage && <button className="btn-quiet" disabled={action.isPending} onClick={() => action.mutate({ row, action: 'complete' })}>Chuyển chờ xác nhận kết quả</button>}
          {row.status === 'COMPLETION_PENDING' && canOfficerManage && <button className="btn-primary" disabled={action.isPending || (!row.result && !result[row.id]?.trim())} onClick={() => action.mutate({ row, action: 'completed' })}>Xác nhận hoàn tất hồ sơ</button>}
        </div>
      </article>)}
      {query.data?.length === 0 && <p className="rounded-xl bg-ground p-5 text-center text-sm text-muted">Chưa có đề nghị cử đi học.</p>}
    </div>
  </section>;
}

function OutboundTraining({ units, permissions }: { units: OrgUnit[]; permissions: string[] }) {
  const qc = useQueryClient();
  const canManage = permissions.includes('training.outbound.manage');
  const canReview = permissions.includes('training.outbound.review');
  const query = useQuery({ queryKey: ['training-outbound'], queryFn: () => api<OutboundPlan[]>('/training/outbound/plans'), enabled: canManage || canReview });
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ code: '', title: '', provider: '', description: '', orgUnitId: '', startsAt: '', endsAt: '', budget: '' });
  const [error, setError] = useState('');
  const create = useMutation({ mutationFn: () => post('/training/outbound/plans', { ...form, startsAt: new Date(form.startsAt).toISOString(), endsAt: new Date(form.endsAt).toISOString(), budget: form.budget ? Number(form.budget) : undefined }), onSuccess: async () => { setOpen(false); setForm({ code: '', title: '', provider: '', description: '', orgUnitId: '', startsAt: '', endsAt: '', budget: '' }); setError(''); await qc.invalidateQueries({ queryKey: ['training-outbound'] }); }, onError: (e) => setError(errorText(e)) });
  if (!canManage && !canReview) return null;
  return <section className="surface-raised space-y-5 p-5 sm:p-7">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="eyebrow">ĐÀO TẠO NGOẠI VIỆN</p><h2 className="mt-1 font-display text-2xl">Kế hoạch, đề cử và theo dõi sau khóa học</h2><p className="mt-1 text-sm text-muted">Quản lý đơn vị tổ chức, học viên được cử đi, kết quả và nội dung áp dụng sau đào tạo.</p></div>{canManage && <button className="btn-primary" onClick={() => setOpen((value) => !value)}>{open ? 'Đóng biểu mẫu' : 'Lập kế hoạch'}</button>}</div>
    {open && <form className="grid gap-3 rounded-xl border border-line bg-ground/60 p-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); create.mutate(); }}>
      <input className="input" required placeholder="Mã kế hoạch" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
      <input className="input" required placeholder="Tên khóa / chương trình" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
      <input className="input" required placeholder="Đơn vị đào tạo bên ngoài" value={form.provider} onChange={(e) => setForm({ ...form, provider: e.target.value })} />
      <select className="input" required value={form.orgUnitId} onChange={(e) => setForm({ ...form, orgUnitId: e.target.value })}><option value="">Đơn vị cử đi</option>{units.map((unit) => <option key={unit.id} value={unit.id}>{unit.name}</option>)}</select>
      <label className="text-xs text-muted">Bắt đầu<input className="input mt-1" type="date" required value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} /></label>
      <label className="text-xs text-muted">Kết thúc<input className="input mt-1" type="date" required value={form.endsAt} onChange={(e) => setForm({ ...form, endsAt: e.target.value })} /></label>
      <input className="input" type="number" min="0" step="0.01" placeholder="Kinh phí dự kiến (nếu có)" value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} />
      <textarea className="input min-h-20 sm:col-span-2" required placeholder="Mục tiêu, nội dung và yêu cầu đầu ra" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      {error && <p className="text-sm text-bad sm:col-span-2" role="alert">{error}</p>}<button className="btn-primary sm:col-span-2" disabled={create.isPending}>Lưu kế hoạch nháp</button>
    </form>}
    {query.isLoading && <p className="text-sm text-muted">Đang tải kế hoạch…</p>}{query.error && <p role="alert" className="text-sm text-bad">Không tải được kế hoạch ngoại viện.</p>}
    <div className="space-y-4">{query.data?.map((plan) => <OutboundPlanCard key={plan.id} plan={plan} canManage={canManage} canReview={canReview} />)}{query.data?.length === 0 && <p className="rounded-xl bg-ground p-5 text-center text-sm text-muted">Chưa có kế hoạch trong phạm vi được cấp.</p>}</div>
  </section>;
}

function OutboundPlanCard({ plan, canManage, canReview }: { plan: OutboundPlan; canManage: boolean; canReview: boolean }) {
  const qc = useQueryClient();
  const [nominee, setNominee] = useState({ fullName: '', email: '', employeeCode: '', jobTitle: '' });
  const [result, setResult] = useState<Record<string, string>>({});
  const [followUp, setFollowUp] = useState<Record<string, string>>({});
  const transition = useMutation({ mutationFn: (action: string) => post(`/training/outbound/plans/${plan.id}/actions`, { action, expectedVersion: plan.version }), onSuccess: () => qc.invalidateQueries({ queryKey: ['training-outbound'] }), onError: (e) => window.alert(errorText(e)) });
  const add = useMutation({ mutationFn: () => post(`/training/outbound/plans/${plan.id}/nominees`, { ...nominee, email: nominee.email || undefined, employeeCode: nominee.employeeCode || undefined, jobTitle: nominee.jobTitle || undefined }), onSuccess: async () => { setNominee({ fullName: '', email: '', employeeCode: '', jobTitle: '' }); await qc.invalidateQueries({ queryKey: ['training-outbound'] }); }, onError: (e) => window.alert(errorText(e)) });
  const changeNominee = useMutation({ mutationFn: ({ row, action }: { row: OutboundNominee; action: string }) => post(`/training/outbound/nominees/${row.id}/actions`, { action, expectedVersion: row.version, ...(result[row.id] ? { result: result[row.id] } : {}), ...(followUp[row.id] ? { followUp: followUp[row.id] } : {}) }), onSuccess: () => qc.invalidateQueries({ queryKey: ['training-outbound'] }), onError: (e) => window.alert(errorText(e)) });
  const actions: Record<string, string> = { DRAFT: 'submit', SUBMITTED: 'approve', APPROVED: 'start', IN_PROGRESS: 'complete' };
  const actionName = actions[plan.status];
  const actionLabel: Record<string, string> = { submit: 'Trình duyệt', approve: 'Phê duyệt kế hoạch', start: 'Xác nhận bắt đầu', complete: 'Hoàn tất khóa học' };
  return <article className="rounded-xl border border-line bg-paper p-4 sm:p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="eyebrow">{plan.code} · {plan.provider}</p><h3 className="mt-1 font-display text-xl">{plan.title}</h3><p className="mt-1 text-xs text-muted">{fmtDate(plan.startsAt)} – {fmtDate(plan.endsAt)} · {plan.budget ? `Kinh phí ${Number(plan.budget).toLocaleString('vi-VN')} ₫` : 'Chưa ghi nhận kinh phí'}</p><p className="mt-2 text-sm text-muted">{plan.description}</p></div><span className="rounded-full bg-ground px-3 py-1 text-xs">{plan.status}</span></div>
    <div className="mt-4 space-y-3">{plan.nominees.map((row) => <div key={row.id} className="rounded-lg border border-line p-3"><div className="flex flex-wrap justify-between gap-2"><div><p className="text-sm font-semibold">{row.fullName}{row.employeeCode ? ` · ${row.employeeCode}` : ''}</p><p className="text-xs text-muted">{[row.jobTitle, row.email].filter(Boolean).join(' · ') || 'Thông tin liên hệ chưa bổ sung'}</p></div><span className="text-xs text-muted">{row.status}</span></div>{row.result && <p className="mt-2 text-sm">Kết quả: {row.result}</p>}{row.followUp && <p className="mt-1 text-sm text-muted">Áp dụng sau đào tạo: {row.followUp}</p>}
      {canReview && row.status === 'NOMINATED' && <div className="mt-2 flex gap-2"><button className="btn-quiet" disabled={changeNominee.isPending} onClick={() => changeNominee.mutate({ row, action: 'reject' })}>Từ chối đề cử</button><button className="btn-primary" disabled={changeNominee.isPending} onClick={() => changeNominee.mutate({ row, action: 'approve' })}>Duyệt đề cử</button></div>}
      {canManage && row.status === 'APPROVED' && <button className="btn-quiet mt-2" onClick={() => changeNominee.mutate({ row, action: 'attended' })}>Xác nhận đã tham dự</button>}
      {canManage && row.status === 'ATTENDED' && <div className="mt-2 flex flex-wrap gap-2"><input className="input min-w-48 flex-1" placeholder="Kết quả / chứng nhận" value={result[row.id] ?? ''} onChange={(e) => setResult({ ...result, [row.id]: e.target.value })} /><button className="btn-quiet" disabled={!result[row.id]?.trim()} onClick={() => changeNominee.mutate({ row, action: 'failed' })}>Chưa đạt</button><button className="btn-primary" disabled={!result[row.id]?.trim()} onClick={() => changeNominee.mutate({ row, action: 'passed' })}>Ghi nhận đạt</button></div>}
      {canManage && ['PASSED', 'FAILED'].includes(row.status) && <div className="mt-2 flex flex-wrap gap-2"><input className="input min-w-48 flex-1" placeholder="Kế hoạch áp dụng / chia sẻ sau khóa học" value={followUp[row.id] ?? ''} onChange={(e) => setFollowUp({ ...followUp, [row.id]: e.target.value })} /><button className="btn-quiet" disabled={!followUp[row.id]?.trim()} onClick={() => changeNominee.mutate({ row, action: 'follow_up' })}>Lưu hậu đào tạo</button></div>}</div>)}
    {canManage && ['DRAFT', 'SUBMITTED', 'APPROVED'].includes(plan.status) && <form className="grid gap-2 border-t border-line pt-3 sm:grid-cols-4" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}><input className="input" required placeholder="Họ tên người được cử" value={nominee.fullName} onChange={(e) => setNominee({ ...nominee, fullName: e.target.value })} /><input className="input" placeholder="Mã nhân viên" value={nominee.employeeCode} onChange={(e) => setNominee({ ...nominee, employeeCode: e.target.value })} /><input className="input" type="email" placeholder="Email" value={nominee.email} onChange={(e) => setNominee({ ...nominee, email: e.target.value })} /><div className="flex gap-2"><input className="input min-w-0" placeholder="Chức danh" value={nominee.jobTitle} onChange={(e) => setNominee({ ...nominee, jobTitle: e.target.value })} /><button className="btn-quiet" disabled={add.isPending}>+ Đề cử</button></div></form>}
    {canManage && actionName && plan.status !== 'SUBMITTED' || canReview && plan.status === 'SUBMITTED' ? <div className="mt-3 border-t border-line pt-3"><button className="btn-quiet" disabled={transition.isPending} onClick={() => transition.mutate(actionName)}>{actionLabel[actionName]}</button></div> : null}
    </div></article>;
}

function CreateProgram({ units }: { units: OrgUnit[] }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ code: '', title: '', description: '', orgUnitId: '', registrationTarget: 'PROGRAM' as 'PROGRAM' | 'CLASS', registrationOpensAt: '', registrationClosesAt: '', capacity: '', minimumAttendancePercent: '80', passingScore: '50' });
  const save = useMutation({
    mutationFn: () => post('/training/programs', {
      ...form, code: form.code.trim(), capacity: form.capacity ? Number(form.capacity) : undefined,
      minimumAttendancePercent: Number(form.minimumAttendancePercent), passingScore: Number(form.passingScore),
      registrationOpensAt: new Date(form.registrationOpensAt).toISOString(), registrationClosesAt: new Date(form.registrationClosesAt).toISOString(),
    }),
    onSuccess: async () => { setError(''); setOpen(false); await qc.invalidateQueries({ queryKey: ['training-programs'] }); },
    onError: (e) => setError(e instanceof ApiError ? e.message : 'Không tạo được chương trình.'),
  });
  if (!open) return <button className="btn-primary" onClick={() => setOpen(true)}>Tạo chương trình đào tạo</button>;
  return <section className="surface-raised p-5 sm:p-7"><div className="flex items-start justify-between"><div><p className="eyebrow">THIẾT LẬP CHƯƠNG TRÌNH</p><h2 className="mt-1 font-display text-xl">Thông tin đào tạo và điều kiện hoàn thành</h2><p className="mt-1 text-sm text-muted">Cách thức đăng ký, cửa sổ thời gian và ngưỡng hoàn thành được cấu hình riêng cho từng chương trình.</p></div><button className="btn-quiet" onClick={() => setOpen(false)}>Đóng</button></div>
    <form className="mt-5 grid gap-4 md:grid-cols-2" onSubmit={(e) => { e.preventDefault(); setError(''); save.mutate(); }}>
      <label className="label">Mã chương trình<input className="input mt-1" required maxLength={40} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></label>
      <label className="label">Đơn vị phụ trách<select className="input mt-1" required value={form.orgUnitId} onChange={(e) => setForm({ ...form, orgUnitId: e.target.value })}><option value="">Chọn đơn vị</option>{units.map((unit) => <option key={unit.id} value={unit.id}>{unit.name}</option>)}</select></label>
      <label className="label md:col-span-2">Tên chương trình<input className="input mt-1" required maxLength={250} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
      <label className="label md:col-span-2">Mô tả<textarea className="input mt-1 min-h-24" required minLength={10} maxLength={10000} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
      <label className="label">Đối tượng đăng ký<select className="input mt-1" value={form.registrationTarget} onChange={(e) => setForm({ ...form, registrationTarget: e.target.value as 'PROGRAM' | 'CLASS' })}><option value="PROGRAM">Đăng ký chương trình, xếp lớp sau</option><option value="CLASS">Đăng ký trực tiếp theo lớp</option></select></label>
      <label className="label">Sức chứa tối đa (để trống nếu không giới hạn)<input className="input mt-1" type="number" min={1} value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} /></label>
      <label className="label">Mở đăng ký<input className="input mt-1" type="datetime-local" required value={form.registrationOpensAt} onChange={(e) => setForm({ ...form, registrationOpensAt: e.target.value })} /></label>
      <label className="label">Đóng đăng ký<input className="input mt-1" type="datetime-local" required value={form.registrationClosesAt} onChange={(e) => setForm({ ...form, registrationClosesAt: e.target.value })} /></label>
      <label className="label">Tỷ lệ tham dự tối thiểu (%)<input className="input mt-1" type="number" min={0} max={100} required value={form.minimumAttendancePercent} onChange={(e) => setForm({ ...form, minimumAttendancePercent: e.target.value })} /></label>
      <label className="label">Điểm đạt tối thiểu<input className="input mt-1" type="number" min={0} max={100} required value={form.passingScore} onChange={(e) => setForm({ ...form, passingScore: e.target.value })} /></label>
      {error && <p role="alert" className="md:col-span-2 text-sm text-bad">{error}</p>}
      <div className="flex gap-2 md:col-span-2"><button className="btn-primary" disabled={save.isPending || !form.orgUnitId}>{save.isPending ? 'Đang lưu…' : 'Lưu bản nháp'}</button></div>
    </form>
  </section>;
}

function ProgramCard({ program, me }: { program: TrainingProgram; me: Me }) {
  const qc = useQueryClient();
  const canManageProgram = me.permissions.includes('training.program.manage');
  const canManageClass = me.permissions.includes('training.class.manage');
  const canReview = me.permissions.includes('training.enrollment.review');
  const canAttendance = me.permissions.includes('training.attendance.manage');
  const canEvaluate = me.permissions.includes('training.evaluation.manage');
  const canCertify = me.permissions.includes('training.certificate.issue');
  const canSign = me.permissions.includes('decision.sign');
  const canPublishCertificate = me.permissions.includes('publication.manage');
  const [classChoice, setClassChoice] = useState('');
  const [classFormOpen, setClassFormOpen] = useState(false);
  const [classForm, setClassForm] = useState({ code: '', title: '', startsAt: '', endsAt: '', venue: '', capacity: '' });
  const [showRoster, setShowRoster] = useState(false);
  const [error, setError] = useState('');
  const enrollments = useQuery({ queryKey: ['training-enrollments', program.id], queryFn: () => api<Enrollment[]>(`/training/programs/${program.id}/enrollments`), enabled: canReview });
  const publish = useMutation({ mutationFn: () => post(`/training/programs/${program.id}/publish`), onSuccess: () => qc.invalidateQueries({ queryKey: ['training-programs'] }), onError: (e) => setError(errorText(e)) });
  const createClass = useMutation({ mutationFn: () => post(`/training/programs/${program.id}/classes`, { ...classForm, startsAt: new Date(classForm.startsAt).toISOString(), endsAt: new Date(classForm.endsAt).toISOString(), capacity: classForm.capacity ? Number(classForm.capacity) : undefined }), onSuccess: async () => { setClassFormOpen(false); setClassForm({ code: '', title: '', startsAt: '', endsAt: '', venue: '', capacity: '' }); await qc.invalidateQueries({ queryKey: ['training-programs'] }); }, onError: (e) => setError(errorText(e)) });
  const enroll = useMutation({ mutationFn: () => post('/training/enrollments', { programId: program.id, ...(program.registrationTarget === 'CLASS' ? { classId: classChoice } : {}) }), onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['training-mine'] }); setError(''); }, onError: (e) => setError(errorText(e)) });
  const availableClasses = program.classes.filter((c) => c.status === 'OPEN');

  return <article className="surface-raised overflow-hidden">
    <div className="border-b border-line p-5 sm:p-6"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="num text-xs font-semibold tracking-[.12em] text-brand">{program.code} · {program.orgUnit.name}</p><h3 className="mt-2 font-display text-xl">{program.title}</h3></div><span className={`rounded-full px-3 py-1 text-xs font-semibold ${program.status === 'PUBLISHED' ? 'bg-ok-soft text-ok' : 'bg-ground text-muted'}`}>{program.status === 'PUBLISHED' ? 'Đang công bố' : 'Bản nháp'}</span></div><details className="compact-disclosure mt-3"><summary>Chi tiết chương trình và điều kiện hoàn thành</summary><div className="p-4"><p className="whitespace-pre-wrap text-sm leading-6 text-ink">{program.description}</p><div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted"><span>{program.registrationTarget === 'CLASS' ? 'Đăng ký theo lớp' : 'Đăng ký chương trình, xếp lớp sau'}</span><span>{program._count.enrollments} đăng ký</span><span>Đạt từ {program.passingScore ?? '—'} điểm</span><span>Chuyên cần {program.minimumAttendancePercent ?? '—'}%</span>{program.registrationClosesAt && <span>Đóng {fmtDate(program.registrationClosesAt)}</span>}</div></div></details>
      <div className="mt-4 flex flex-wrap gap-2">{canManageProgram && program.status === 'DRAFT' && <button className="btn-primary" disabled={publish.isPending} onClick={() => publish.mutate()}>Công bố chương trình</button>}{program.status === 'PUBLISHED' && (program.registrationTarget === 'PROGRAM' || availableClasses.length > 0) && <div className="flex flex-wrap items-center gap-2">{program.registrationTarget === 'CLASS' && <select className="input min-w-48" value={classChoice} onChange={(e) => setClassChoice(e.target.value)}><option value="">Chọn lớp đang mở</option>{availableClasses.map((c) => <option key={c.id} value={c.id}>{c.code} · {c.title}</option>)}</select>}<button className="btn-quiet" disabled={enroll.isPending || (program.registrationTarget === 'CLASS' && !classChoice)} onClick={() => enroll.mutate()}>{enroll.isPending ? 'Đang đăng ký…' : 'Đăng ký tham gia'}</button></div>}{canManageClass && <button className="btn-quiet" onClick={() => setClassFormOpen((value) => !value)}>{classFormOpen ? 'Ẩn biểu mẫu lớp' : 'Thêm lớp học'}</button>}{canReview && <button className="btn-quiet" onClick={() => setShowRoster((value) => !value)}>{showRoster ? 'Ẩn danh sách đăng ký' : 'Xử lý đăng ký'}</button>}</div>
      {error && <p role="alert" className="mt-3 text-sm text-bad">{error}</p>}
      {publish.error && <p role="alert" className="mt-2 text-sm text-bad">{errorText(publish.error)}</p>}
    </div>

    {classFormOpen && <form className="grid gap-3 border-b border-line bg-ground/40 p-5 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); createClass.mutate(); }}>
      <p className="eyebrow sm:col-span-2">LỚP MỚI</p><label className="label">Mã lớp<input className="input mt-1" required maxLength={40} value={classForm.code} onChange={(e) => setClassForm({ ...classForm, code: e.target.value })} /></label><label className="label">Tên lớp<input className="input mt-1" required maxLength={250} value={classForm.title} onChange={(e) => setClassForm({ ...classForm, title: e.target.value })} /></label><label className="label">Bắt đầu<input className="input mt-1" type="datetime-local" required value={classForm.startsAt} onChange={(e) => setClassForm({ ...classForm, startsAt: e.target.value })} /></label><label className="label">Kết thúc<input className="input mt-1" type="datetime-local" required value={classForm.endsAt} onChange={(e) => setClassForm({ ...classForm, endsAt: e.target.value })} /></label><label className="label">Địa điểm<input className="input mt-1" maxLength={255} value={classForm.venue} onChange={(e) => setClassForm({ ...classForm, venue: e.target.value })} /></label><label className="label">Sức chứa<input className="input mt-1" type="number" min={1} value={classForm.capacity} onChange={(e) => setClassForm({ ...classForm, capacity: e.target.value })} /></label><div className="sm:col-span-2"><button className="btn-primary" disabled={createClass.isPending}>{createClass.isPending ? 'Đang lưu…' : 'Tạo lớp nháp'}</button></div>
    </form>}

    {program.classes.length > 0 && <div className="divide-y divide-line">{program.classes.map((item) => <TrainingClassRow key={item.id} item={item} program={program} canManageClass={canManageClass} canAttendance={canAttendance} canEvaluate={canEvaluate} canCertify={canCertify} canSign={canSign} canPublishCertificate={canPublishCertificate} />)}</div>}
    {showRoster && <div className="border-t border-line bg-ground/40 p-5"><div className="flex items-center justify-between gap-3"><div><p className="eyebrow">HỒ SƠ TIẾP NHẬN</p><h4 className="mt-1 font-display text-lg">Danh sách đăng ký</h4></div><span className="text-xs text-muted">{enrollments.data?.length ?? 0}</span></div>{enrollments.isLoading ? <p className="mt-3 text-sm text-muted">Đang tải…</p> : <div className="mt-3 space-y-3">{enrollments.data?.map((row) => <EnrollmentReviewRow key={row.id} row={row} program={program} />)}{enrollments.data?.length === 0 && <p className="text-sm text-muted">Chưa có đăng ký.</p>}</div>}{enrollments.error && <p className="mt-3 text-sm text-bad">Không tải được danh sách đăng ký.</p>}</div>}
  </article>;
}

function TrainingClassRow({ item, program, canManageClass, canAttendance, canEvaluate, canCertify, canSign, canPublishCertificate }: { item: TrainingClass; program: TrainingProgram; canManageClass: boolean; canAttendance: boolean; canEvaluate: boolean; canCertify: boolean; canSign: boolean; canPublishCertificate: boolean }) {
  const qc = useQueryClient();
  const [sessionOpen, setSessionOpen] = useState(false);
  const [form, setForm] = useState({ code: '', topic: '', startsAt: '', endsAt: '' });
  const [score, setScore] = useState<Record<string, string>>({});
  const [returnReason, setReturnReason] = useState<Record<string, string>>({});
  const sessions = useQuery({ queryKey: ['training-sessions', item.id], queryFn: () => api<Session[]>(`/training/classes/${item.id}/sessions`), enabled: sessionOpen });
  const roster = useQuery({ queryKey: ['training-roster', item.id], queryFn: () => api<RosterRow[]>(`/training/classes/${item.id}/roster`), enabled: sessionOpen && canAttendance });
  const classAction = useMutation({ mutationFn: (action: 'start' | 'finish' | 'close') => post(`/training/classes/${item.id}/actions`, { action, expectedVersion: item.version }), onSuccess: () => qc.invalidateQueries({ queryKey: ['training-programs'] }), onError: (e) => window.alert(errorText(e)) });
  const addSession = useMutation({ mutationFn: () => post(`/training/classes/${item.id}/sessions`, { ...form, startsAt: new Date(form.startsAt).toISOString(), endsAt: new Date(form.endsAt).toISOString() }), onSuccess: async () => { setForm({ code: '', topic: '', startsAt: '', endsAt: '' }); await qc.invalidateQueries({ queryKey: ['training-sessions', item.id] }); }, onError: (e) => window.alert(errorText(e)) });
  const attendance = useMutation({ mutationFn: ({ sessionId, enrollmentId, status }: { sessionId: string; enrollmentId: string; status: 'PRESENT' | 'ABSENT' | 'EXCUSED' }) => post(`/training/sessions/${sessionId}/attendance`, { enrollmentId, status }), onSuccess: () => qc.invalidateQueries({ queryKey: ['training-roster', item.id] }), onError: (e) => window.alert(errorText(e)) });
  const evaluate = useMutation({ mutationFn: ({ enrollmentId, points }: { enrollmentId: string; points: string }) => post(`/training/enrollments/${enrollmentId}/evaluation`, { score: Number(points) }), onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['training-roster', item.id] }); await qc.invalidateQueries({ queryKey: ['training-mine'] }); }, onError: (e) => window.alert(errorText(e)) });
  const issue = useMutation({ mutationFn: (enrollmentId: string) => post(`/training/enrollments/${enrollmentId}/certificate`), onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['training-roster', item.id] }); await qc.invalidateQueries({ queryKey: ['training-mine'] }); }, onError: (e) => window.alert(errorText(e)) });
  const certificateAction = useMutation({
    mutationFn: ({ certificate, action }: { certificate: TrainingCertificate; action: 'submit-sign' | 'mock-sign' | 'sign-failed' | 'return' | 'issue' | 'publish' }) => post(`/training/certificates/${certificate.id}/actions`, {
      action, expectedVersion: certificate.version, ...(action === 'return' ? { reason: returnReason[certificate.id] } : {}),
    }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['training-roster', item.id] });
      await qc.invalidateQueries({ queryKey: ['training-mine'] });
      await qc.invalidateQueries({ queryKey: ['training-my-certificates'] });
    },
    onError: (e) => window.alert(errorText(e)),
  });

  return <div className="px-5 py-4 sm:px-6"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm font-semibold">{item.code} · {item.title}</p><p className="mt-1 text-xs text-muted">{fmtDate(item.startsAt)} – {fmtDate(item.endsAt)}{item.venue ? ` · ${item.venue}` : ''} · {item.enrolledCount}{item.capacity ? `/${item.capacity}` : ''} học viên</p></div><div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-ground px-2.5 py-1 text-xs text-muted">{item.status}</span>{canManageClass && item.status === 'DRAFT' && <button className="btn-quiet" disabled={classAction.isPending} onClick={() => post(`/training/classes/${item.id}/open`).then(() => qc.invalidateQueries({ queryKey: ['training-programs'] })).catch((e) => window.alert(errorText(e)))}>Mở đăng ký</button>}{canManageClass && item.status === 'OPEN' && <button className="btn-quiet" disabled={classAction.isPending} onClick={() => classAction.mutate('start')}>Bắt đầu lớp</button>}{canManageClass && item.status === 'IN_PROGRESS' && <button className="btn-quiet" disabled={classAction.isPending} onClick={() => classAction.mutate('finish')}>Kết thúc lớp</button>}{(canManageClass || canAttendance) && <button className="btn-quiet" onClick={() => setSessionOpen((value) => !value)}>{sessionOpen ? 'Ẩn buổi học' : 'Buổi học / điểm danh'}</button>}</div></div>
    {sessionOpen && <div className="mt-4 space-y-4 border-t border-line pt-4">{canManageClass && <form className="grid gap-2 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); addSession.mutate(); }}><p className="eyebrow sm:col-span-2">THÊM BUỔI HỌC</p><input className="input" required placeholder="Mã buổi" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /><input className="input" required placeholder="Chủ đề" value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} /><input className="input" type="datetime-local" required value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} /><input className="input" type="datetime-local" required value={form.endsAt} onChange={(e) => setForm({ ...form, endsAt: e.target.value })} /><div><button className="btn-quiet" disabled={addSession.isPending}>Lưu buổi học</button></div></form>}
      <div className="space-y-2">{sessions.data?.map((session) => <div key={session.id} className="rounded-xl border border-line bg-paper p-3"><p className="text-sm font-semibold">{session.code} · {session.topic}</p><p className="mt-1 text-xs text-muted">{fmtDate(session.startsAt)}</p>{canAttendance && <div className="mt-3 space-y-2">{roster.data?.map((person) => { const current = person.attendance.find((r) => r.sessionId === session.id)?.status ?? 'ABSENT'; return <div key={person.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2"><span className="text-xs">{person.user.fullName}</span><select className="input max-w-44 py-1.5 text-xs" value={current} onChange={(e) => attendance.mutate({ sessionId: session.id, enrollmentId: person.id, status: e.target.value as 'PRESENT' | 'ABSENT' | 'EXCUSED' })}><option value="PRESENT">Có mặt</option><option value="ABSENT">Vắng</option><option value="EXCUSED">Có phép</option></select></div>; })}</div>}</div>)}{sessions.data?.length === 0 && <p className="text-sm text-muted">Chưa có buổi học.</p>}</div>
      {canEvaluate && <section className="space-y-2"><p className="eyebrow">TỔNG KẾT KẾT QUẢ</p>{roster.data?.filter((person) => person.status === 'EVALUATION').map((person) => <form key={person.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-paper p-3" onSubmit={(e) => { e.preventDefault(); evaluate.mutate({ enrollmentId: person.id, points: score[person.id] ?? '' }); }}><span className="min-w-40 flex-1 text-sm">{person.user.fullName}</span><input className="input max-w-28" type="number" min={0} max={100} required placeholder="Điểm" value={score[person.id] ?? ''} onChange={(e) => setScore({ ...score, [person.id]: e.target.value })} /><button className="btn-quiet" disabled={evaluate.isPending}>Lưu kết quả</button></form>)}</section>}
      {(canCertify || canSign || canPublishCertificate) && <section className="space-y-2"><p className="eyebrow">TRÌNH KÝ VÀ PHÁT HÀNH CHỨNG NHẬN</p>{roster.data?.filter((person) => person.status === 'COMPLETED' || person.certificate).map((person) => {
        const certificate = person.certificate;
        const action = !certificate ? null
          : certificate.status === 'DRAFT' || certificate.status === 'RETURNED' || certificate.status === 'SIGN_FAILED' ? (canCertify ? 'submit-sign' as const : null)
            : certificate.status === 'SIGN_PENDING' ? (canSign ? 'mock-sign' as const : null)
              : certificate.status === 'SIGNED' ? (canCertify ? 'issue' as const : null)
                : certificate.status === 'ISSUED' ? (canPublishCertificate ? 'publish' as const : null) : null;
        const createDraft = !certificate && person.status === 'COMPLETED' && canCertify;
        const labels: Record<string, string> = { DRAFT: 'Bản nháp', SIGN_PENDING: 'Chờ ký', SIGNED: 'Đã ký thử nghiệm', ISSUED: 'Đã ban hành', PUBLISHED: 'Đã phát hành', RETURNED: 'Đã trả bổ sung', SIGN_FAILED: 'Ký lỗi — chưa phát hành' };
        const actionLabels = { 'submit-sign': 'Trình ký', 'mock-sign': 'Ký thử nghiệm', issue: 'Ban hành', publish: 'Phát hành cho học viên' };
        return <div key={person.id} className="rounded-xl border border-line bg-paper p-3">
          <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-sm font-semibold">{person.user.fullName}</span><span className="rounded-full bg-ground px-2 py-1 text-xs">{certificate ? labels[certificate.status] : 'Chưa lập dự thảo'}</span></div>
          {certificate?.returnedReason && <p className="mt-1 text-xs text-warn">Lý do trả: {certificate.returnedReason}</p>}
          {certificate?.status === 'SIGN_PENDING' && canSign && <input className="input mt-2" placeholder="Lý do trả (nếu cần)" value={returnReason[certificate.id] ?? ''} onChange={(e) => setReturnReason({ ...returnReason, [certificate.id]: e.target.value })} />}
          {certificate?.status === 'SIGN_PENDING' && canSign && <button className="btn-quiet mt-2 mr-2" disabled={!returnReason[certificate.id]?.trim() || certificateAction.isPending} onClick={() => certificateAction.mutate({ certificate, action: 'return' })}>Trả bổ sung</button>}
          {certificate?.status === 'SIGN_PENDING' && canSign && <button className="btn-quiet mt-2 mr-2 text-bad" disabled={!returnReason[certificate.id]?.trim() || certificateAction.isPending} onClick={() => certificateAction.mutate({ certificate, action: 'sign-failed' })}>Ghi ký lỗi</button>}
          {(action || createDraft) && <button className="btn-primary mt-2" disabled={issue.isPending || certificateAction.isPending} onClick={() => certificate && action ? certificateAction.mutate({ certificate, action }) : issue.mutate(person.id)}>{certificate && action ? actionLabels[action] : 'Tạo dự thảo chứng nhận'}</button>}
        </div>;
      })}</section>}
    </div>}
  </div>;
}

function EnrollmentReviewRow({ row, program }: { row: Enrollment; program: TrainingProgram }) {
  const qc = useQueryClient();
  const [reason, setReason] = useState('');
  const [assignedClass, setAssignedClass] = useState('');
  const action = useMutation({ mutationFn: (name: 'receive' | 'return' | 'reject' | 'approve' | 'enroll') => name === 'receive' ? post(`/training/enrollments/${row.id}/receive`) : post(`/training/enrollments/${row.id}/actions`, { action: name, expectedVersion: row.version, ...(reason ? { reason } : {}) }), onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['training-enrollments', program.id] }); await qc.invalidateQueries({ queryKey: ['training-programs'] }); }, onError: (e) => window.alert(errorText(e)) });
  const assign = useMutation({ mutationFn: () => post(`/training/enrollments/${row.id}/assign-class`, { classId: assignedClass, expectedVersion: row.version }), onSuccess: () => qc.invalidateQueries({ queryKey: ['training-enrollments', program.id] }), onError: (e) => window.alert(errorText(e)) });
  const canDecide = row.status === 'RECEIVED';
  return <article className="rounded-xl border border-line bg-paper p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-sm font-semibold">{row.user.fullName}</p><p className="mt-1 text-xs text-muted">{row.user.email} · {row.class ? `${row.class.code} / ${row.class.title}` : 'Chưa xếp lớp'}</p>{row.reason && <p className="mt-2 text-xs text-warn">Lý do: {row.reason}</p>}</div><span className="rounded-full bg-ground px-2.5 py-1 text-xs">{labels[row.status]}</span></div>
    <div className="mt-3 flex flex-wrap gap-2">{row.status === 'SUBMITTED' && <button className="btn-primary" disabled={action.isPending} onClick={() => action.mutate('receive')}>Tiếp nhận / cấp biên nhận</button>}{canDecide && <><input className="input max-w-72" placeholder="Lý do trả / từ chối (nếu cần)" value={reason} onChange={(e) => setReason(e.target.value)} />{program.registrationTarget === 'PROGRAM' && <button className="btn-quiet" disabled={action.isPending || !reason.trim()} onClick={() => action.mutate('return')}>Trả bổ sung</button>}<button className="btn-quiet" disabled={action.isPending || !reason.trim()} onClick={() => action.mutate('reject')}>Từ chối</button><button className="btn-primary" disabled={action.isPending} onClick={() => action.mutate('approve')}>Phê duyệt</button></>}{row.status === 'APPROVED' && program.registrationTarget === 'PROGRAM' && !row.classId && <><select className="input max-w-64" value={assignedClass} onChange={(e) => setAssignedClass(e.target.value)}><option value="">Chọn lớp</option>{program.classes.filter((c) => c.status === 'OPEN').map((c) => <option key={c.id} value={c.id}>{c.code} · {c.title}</option>)}</select><button className="btn-quiet" disabled={!assignedClass || assign.isPending} onClick={() => assign.mutate()}>Xếp lớp</button></>}{row.status === 'APPROVED' && row.classId && <button className="btn-primary" disabled={action.isPending} onClick={() => action.mutate('enroll')}>Ghi danh</button>}</div>
  </article>;
}

function MyEnrollments({ rows }: { rows: MyEnrollment[] }) {
  const qc = useQueryClient();
  const withdraw = useMutation({ mutationFn: (row: MyEnrollment) => post(`/training/enrollments/${row.id}/actions`, { action: 'withdraw', expectedVersion: row.version }), onSuccess: () => qc.invalidateQueries({ queryKey: ['training-mine'] }), onError: (e) => window.alert(errorText(e)) });
  return <section className="surface-raised p-5 sm:p-7"><div className="flex flex-wrap items-baseline justify-between gap-3"><div><p className="eyebrow">HỒ SƠ CỦA TÔI</p><h2 className="mt-1 font-display text-2xl">Đăng ký đào tạo</h2></div><span className="text-sm text-muted">{rows.length} hồ sơ</span></div>
    {rows.length === 0 ? <p className="mt-4 rounded-xl bg-ground p-5 text-center text-sm text-muted">Bạn chưa đăng ký chương trình nào.</p> : <ul className="mt-4 divide-y divide-line">{rows.map((row) => <li key={row.id} className="py-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-semibold">{row.program.code} · {row.program.title}</p><p className="mt-1 text-xs text-muted">{row.class ? `${row.class.code} · ${row.class.title}` : 'Chưa xếp lớp'} · {row.latestSubmission?.receiptCode ? `Biên nhận ${row.latestSubmission.receiptCode}` : row.latestSubmission?.state === 'SUBMITTED' ? 'Chờ tiếp nhận' : 'Chưa có biên nhận'}</p>{row.evaluation && <p className="mt-1 text-xs text-muted">Điểm {row.evaluation.score} · Chuyên cần {row.evaluation.attendancePercent}% · {row.evaluation.passed ? 'Đạt' : 'Chưa đạt'}</p>}{row.certificate?.status === 'PUBLISHED' && row.certificate.serialNo && row.certificate.verifyToken && <a className="mt-2 inline-block text-xs font-semibold text-brand underline" href={`/certificates/${encodeURIComponent(row.certificate.serialNo)}/verify?token=${encodeURIComponent(row.certificate.verifyToken)}`} target="_blank" rel="noreferrer">Kiểm tra chứng nhận · {row.certificate.serialNo}</a>}</div><div className="flex items-center gap-2"><span className="rounded-full bg-ground px-2.5 py-1 text-xs">{labels[row.status]}</span>{['SUBMITTED', 'RECEIVED', 'RETURNED'].includes(row.status) && <button className="btn-quiet text-bad" disabled={withdraw.isPending} onClick={() => withdraw.mutate(row)}>Rút hồ sơ</button>}</div></div></li>)}</ul>}
  </section>;
}

function MyCertificateDeliveries() {
  const cache = useQueryClient();
  const deliveries = useQuery({
    queryKey: ['training-my-certificates'],
    queryFn: () => api<CertificateDelivery[]>('/training/my/certificates'),
  });
  const markRead = useMutation({
    mutationFn: (id: string) => post(`/training/certificates/${id}/read`),
    onSuccess: () => cache.invalidateQueries({ queryKey: ['training-my-certificates'] }),
  });
  return <section className="surface-raised p-5 sm:p-7">
    <div className="flex flex-wrap items-baseline justify-between gap-3">
      <div><p className="eyebrow">VĂN BẢN ĐÃ PHÁT HÀNH</p><h2 className="mt-1 font-display text-2xl">Chứng nhận của tôi</h2></div>
      <span className="text-sm text-muted">{deliveries.data?.length ?? 0} văn bản</span>
    </div>
    {deliveries.isLoading && <p role="status" className="mt-4 text-sm text-muted">Đang tải chứng nhận…</p>}
    {deliveries.error && <p role="alert" className="mt-4 text-sm text-bad">{errorText(deliveries.error)}</p>}
    {deliveries.data?.length === 0 && <p className="mt-4 rounded-xl bg-ground p-5 text-center text-sm text-muted">Chưa có chứng nhận nào được phát hành cho bạn.</p>}
    {!!deliveries.data?.length && <ul className="mt-4 divide-y divide-line">{deliveries.data.map(({ id, status, certificate }) => <li key={id} className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div><p className="font-semibold">{certificate.enrollment.program.code} · {certificate.enrollment.program.title}</p><p className="text-xs text-muted">{certificate.serialNo ?? 'Chưa cấp số'}</p></div>
      <div className="flex items-center gap-2"><span className="rounded-full bg-ground px-2.5 py-1 text-xs">{status === 'SENT' ? 'Mới nhận' : status === 'READ' ? 'Đã xem' : 'Đã tải'}</span>
        {status === 'SENT' && <button className="btn-quiet" disabled={markRead.isPending} onClick={() => markRead.mutate(certificate.id)}>Đánh dấu đã xem</button>}
        <a className="btn-primary" href={`/api/v1/training/certificates/${certificate.id}/download`}>Tải bản ký</a>
      </div>
    </li>)}</ul>}
  </section>;
}

function errorText(error: unknown) { return error instanceof ApiError ? error.message : 'Có lỗi xảy ra, vui lòng thử lại.'; }
