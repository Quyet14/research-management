'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, api, patch, post } from '@/lib/api';
import { RATING, STATUS, fmtDate } from '@/lib/status';
import { HistoryItem, ProjectDetail, SubmissionRecord } from '@/lib/types';
import StatusPill from '@/components/StatusPill';
import WorkflowRail from '@/components/WorkflowRail';
import ActionPanel from '@/components/ActionPanel';
import EthicsPanel from '@/components/EthicsPanel';
import ResearchProposals from '@/components/ResearchProposals';
import AcceptanceDossier from '@/components/AcceptanceDossier';
import ProjectChanges from '@/components/ProjectChanges';
import ProjectBudget from '@/components/ProjectBudget';
import History from '@/components/History';
import ProjectForm, { ProjectFormValues } from '@/components/ProjectForm';
import ProgressReports from '@/components/ProgressReports';
import ProjectFiles from '@/components/ProjectFiles';
import ConfirmDialog from '@/components/ConfirmDialog';

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [email, setEmail] = useState('');
  const [memberToRemove, setMemberToRemove] = useState<ProjectDetail['members'][number] | null>(null);

  const project = useQuery({ queryKey: ['project', id], queryFn: () => api<ProjectDetail>(`/projects/${id}`) });
  const history = useQuery({ queryKey: ['history', id], queryFn: () => api<HistoryItem[]>(`/projects/${id}/history`) });
  const submissions = useQuery({ queryKey: ['submissions', id], queryFn: () => api<SubmissionRecord[]>(`/projects/${id}/submissions`) });

  const save = useMutation({
    mutationFn: (v: ProjectFormValues) => patch<ProjectDetail>(`/projects/${id}`, {
      title: v.title, summary: v.summary, field: v.field || undefined,
      budget: v.budget ? Number(v.budget.replace(/[.,\s]/g, '')) : undefined,
      expectedVersion: project.data!.version,
    }),
    onSuccess: (p) => { qc.setQueryData(['project', id], p); setEditing(false); },
    onError: (e) => { if (e instanceof ApiError && e.code === 'VERSION_CONFLICT') void qc.invalidateQueries({ queryKey: ['project', id] }); },
  });
  const addMember = useMutation({
    mutationFn: () => post<ProjectDetail>(`/projects/${id}/members`, { email, expectedVersion: project.data!.version }),
    onSuccess: (p) => { qc.setQueryData(['project', id], p); setEmail(''); },
    onError: (e) => { if (e instanceof ApiError && e.code === 'VERSION_CONFLICT') void qc.invalidateQueries({ queryKey: ['project', id] }); },
  });
  const removeMember = useMutation({
    mutationFn: (memberId: string) => api<ProjectDetail>(`/projects/${id}/members/${memberId}`, {
      method: 'DELETE',
      body: JSON.stringify({ expectedVersion: project.data!.version }),
    }),
    onSuccess: (p) => { qc.setQueryData(['project', id], p); },
    onError: (e) => { if (e instanceof ApiError && e.code === 'VERSION_CONFLICT') void qc.invalidateQueries({ queryKey: ['project', id] }); },
  });

  if (project.isLoading) return <p className="text-sm text-muted">Đang tải…</p>;
  if (project.error instanceof ApiError && project.error.status === 404) {
    return (
      <div>
        <h1 className="font-display text-2xl">Không tìm thấy đề tài</h1>
        <p className="mt-2 text-sm text-muted">Đề tài không tồn tại hoặc bạn không có quyền xem.</p>
        <Link href="/projects" className="btn-quiet mt-4">Về danh sách</Link>
      </div>
    );
  }
  if (!project.data) return <p role="alert" className="text-sm text-bad">Không tải được hồ sơ. Thử tải lại trang.</p>;

  const p = project.data;
  const terminalNote = p.lastReason && ['RETURNED', 'REJECTED', 'NOT_ACCEPTED'].includes(p.status);

  return (
    <div>
      <Link href="/projects" className="text-sm text-brand hover:underline">← Danh sách đề tài</Link>

      <header data-screen="project-detail" className="atlas-header hero-ledger relative mt-4 overflow-hidden rounded-2xl px-6 py-7 text-paper sm:px-9 sm:py-9">
        <p className="num text-sm font-bold tracking-[.1em] text-white">{p.code} <span className="mx-2 text-white/75">/</span> {p.orgUnit.name}</p>
        <h1 className="mt-3 max-w-4xl font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl">{p.title}</h1>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <StatusPill status={p.status} />
          {p.rating && <span className="text-base font-semibold text-white">Xếp loại: {RATING[p.rating]}</span>}
        </div>
      </header>

      <section aria-label="Tiến trình" className="surface-raised mt-6 overflow-x-auto p-5 sm:p-7">
        <WorkflowRail status={p.status} history={history.data ?? []} />
        {terminalNote && (
          <p className={`mt-4 rounded-md px-3 py-2 text-sm ${p.status === 'RETURNED' ? 'bg-warn-soft text-warn' : 'bg-bad-soft text-bad'}`}>
            <span className="font-medium">{STATUS[p.status].label}:</span> {p.lastReason}
          </p>
        )}
      </section>

      {p.returnRequests.length > 0 && (p.status === 'RETURNED' || p.returnRequests[0].createdAt) && (
        <section className="surface-raised mt-6 border-l-4 border-warn p-5 sm:p-6" aria-label="Yêu cầu bổ sung">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-xl">Nội dung cần bổ sung</h2>
            <span className="text-xs text-muted">Lần gần nhất · {fmtDate(p.returnRequests[0].createdAt)}</span>
          </div>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {p.returnRequests[0].items.map((item, index) => (
              <li key={`${item.fieldPath}-${index}`} className="rounded-lg bg-warn-soft px-3 py-2 text-sm">
                <span className="font-medium">{item.fieldPath}</span><span className="text-muted"> — {item.message}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(16rem,20rem)]">
        <div className="space-y-6">
          <section className="surface-raised p-5 sm:p-7">
            <div className="flex items-center justify-between border-b border-line pb-4">
              <h2 className="font-display text-xl">Nội dung</h2>
              {p.editable && !editing && <button className="btn-quiet" onClick={() => setEditing(true)}>Chỉnh sửa</button>}
            </div>
            {editing ? (
              <div className="mt-4">
                <ProjectForm
                  initial={{ title: p.title, summary: p.summary, field: p.field ?? '', budget: p.budget ? String(Number(p.budget)) : '', orgUnitId: p.orgUnit.id }}
                  submitLabel="Lưu thay đổi" pending={save.isPending} error={save.error as ApiError | null}
                  onSubmit={(v) => save.mutate(v)} onCancel={() => setEditing(false)}
                />
              </div>
            ) : (
              <div className="mt-3 space-y-4">
                <p className="max-w-prose whitespace-pre-wrap font-display text-[17px] leading-relaxed">{p.summary}</p>
                <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
                  <div><dt className="text-muted">Lĩnh vực</dt><dd>{p.field ?? '—'}</dd></div>
                  <div><dt className="text-muted">Kinh phí dự kiến</dt><dd className="num">{p.budget ? `${Number(p.budget).toLocaleString('vi-VN')} đ` : '—'}</dd></div>
                  <div><dt className="text-muted">Ngày tạo</dt><dd className="num">{fmtDate(p.createdAt)}</dd></div>
                  <div><dt className="text-muted">Ngày nộp</dt><dd className="num">{p.submittedAt ? fmtDate(p.submittedAt) : '—'}</dd></div>
                </dl>
              </div>
            )}
          </section>

          <ProjectFiles
            projectId={p.id}
            files={p.files}
            expectedVersion={p.version}
            canUpload={p.isPI && (p.editable || ['LIST_APPROVED', 'IN_PROGRESS'].includes(p.status))}
            canRemove={p.isPI && p.editable}
          />
          <ResearchProposals project={p} />
          {p.status === 'ACCEPTED' && <Link className="btn-quiet" href={'/projects/' + p.id + '/recognition'}>Quyết định công nhận</Link>}
          {p.canViewBudget && <ProjectBudget project={p} />}
          {['IN_PROGRESS', 'ACCEPTED', 'NOT_ACCEPTED'].includes(p.status) && <>
            <ProjectChanges project={p} />
            <AcceptanceDossier project={p} />
          </>}
          {p.acceptanceResult && <section className="surface-raised mt-5 space-y-2 p-5">
            <h2 className="font-display text-xl">Kết quả nghiệm thu đã xác nhận</h2>
            <p>Điểm: {p.acceptanceResult.score} · Bộ tiêu chí: {p.acceptanceResult.criteriaVersion}</p>
            <p className="text-sm text-muted">Quyết định Hội đồng: {p.acceptanceResult.decisionNo} · Hồ sơ lần {p.acceptanceResult.submissionVersion}</p>
            {p.acceptanceResult.conclusion && <p className="whitespace-pre-wrap">Kết luận: {p.acceptanceResult.conclusion}</p>}
            {p.acceptanceResult.adjustmentReason && <p className="whitespace-pre-wrap">Lý do điều chỉnh: {p.acceptanceResult.adjustmentReason}</p>}
          </section>}

          <section className="surface-raised p-5 sm:p-7">
            <h2 className="font-display text-xl">Nhóm nghiên cứu</h2>
            <ul className="mt-3 divide-y divide-line text-sm">
              {p.members.map((m) => (
                <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span>{m.user.fullName} <span className="text-muted">· {m.user.email}</span></span>
                  <div className="flex items-center gap-3">
                    <span className="text-muted">{m.role === 'PI' ? 'Chủ nhiệm' : 'Thành viên'}</span>
                    {p.isPI && p.editable && m.role === 'MEMBER' && (
                      <button
                        type="button"
                        className="rounded-md px-2 py-1 text-sm font-semibold text-bad hover:bg-bad-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bad disabled:opacity-50"
                        disabled={removeMember.isPending}
                        onClick={() => {
                          setMemberToRemove(m);
                        }}
                      >
                        × Loại bỏ
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            {p.isPI && p.editable && (
              <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); addMember.mutate(); }}>
                <input aria-label="Email thành viên" type="email" className="input" placeholder="Email thành viên cần thêm" value={email} onChange={(e) => setEmail(e.target.value)} />
                <button className="btn-quiet whitespace-nowrap" disabled={!email || addMember.isPending}>Thêm</button>
              </form>
            )}
            {p.isPI && !p.editable && !['REJECTED', 'WITHDRAWN', 'ACCEPTED', 'NOT_ACCEPTED', 'RECOGNIZED', 'ARCHIVED', 'CANCELLED', 'TERMINATED'].includes(p.status) && (
              <p className="mt-3 text-xs text-muted">Sau khi nộp hồ sơ, thay đổi thành viên cần thực hiện qua đề nghị điều chỉnh.</p>
            )}
            {addMember.error && <p role="alert" className="mt-2 text-sm text-bad">{(addMember.error as ApiError).message}</p>}
            {removeMember.error && <p role="alert" className="mt-2 text-sm text-bad">{(removeMember.error as ApiError).message}</p>}
          </section>

          <details className="surface-raised dossier-fold"><summary>Các lần nộp hồ sơ <span>{submissions.data?.length ?? "—"} phiên bản</span></summary>
            <ol className="mt-4 space-y-3">
              {submissions.data?.map((submission) => <li key={submission.id} className="rounded-xl border border-line p-4">
                <div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-sm">Phiên bản {submission.versionNo} · {submission.snapshot.title}</strong><span className="num text-xs text-muted">{fmtDate(submission.submittedAt)}</span></div>
                <p className="mt-2 text-sm text-muted">{submission.state === 'SUBMITTED' ? 'Đã nộp, chờ tiếp nhận' : submission.state === 'RECEIVED' ? 'Đã tiếp nhận' : submission.state === 'RETURNED' ? 'Đã trả bổ sung' : submission.state === 'REJECTED' ? 'Đã từ chối' : 'Đã rút'} · {submission.documentIds.length} tệp</p>
                {submission.receiptCode && <p className="mt-1 num text-xs text-brand-dark">Biên nhận: {submission.receiptCode}</p>}
                <details className="mt-3"><summary className="cursor-pointer text-xs font-medium text-brand">Xem nội dung đã nộp</summary><p className="mt-2 whitespace-pre-wrap text-sm leading-6">{submission.snapshot.summary}</p></details>
              </li>)}
              {submissions.data?.length === 0 && <li className="text-sm text-muted">Chưa có phiên bản nộp.</li>}
            </ol>
            {submissions.isError && <p role="alert" className="mt-3 text-sm text-bad">Không tải được lịch sử nộp hồ sơ.</p>}
          </details>
        </div>

        <aside className="space-y-6">
          <section className="surface-raised p-5">
            <h2 className="font-display text-xl">Xử lý</h2>
            <div className="mt-3"><ActionPanel project={p} key={p.version} /></div>
            <EthicsPanel project={p} key={`ethics-${p.version}`} />
          </section>
          <details className="surface-raised dossier-fold"><summary>Lịch sử xử lý <span>{history.data?.length ?? "—"} sự kiện</span></summary>
            <div className="mt-4">{history.data ? <History items={history.data} /> : <p className="text-sm text-muted">Đang tải…</p>}</div>
          </details>
        </aside>
      </div>
      {(p.status === 'IN_PROGRESS' || p.status === 'ACCEPTED' || p.status === 'NOT_ACCEPTED') && (
        <div className="mt-6"><ProgressReports files={p.files} projectId={p.id} isPI={p.isPI} inProgress={p.status === 'IN_PROGRESS'} /></div>
      )}
      <ConfirmDialog
        open={memberToRemove !== null}
        title="Loại thành viên khỏi nhóm?"
        description={memberToRemove ? `Bạn muốn loại ${memberToRemove.user.fullName} khỏi nhóm nghiên cứu? Thông tin trong các hồ sơ đã nộp vẫn được giữ nguyên.` : ''}
        confirmLabel="Loại thành viên"
        pending={removeMember.isPending}
        onCancel={() => setMemberToRemove(null)}
        onConfirm={() => {
          if (memberToRemove) {
            removeMember.mutate(memberToRemove.id, { onSettled: () => setMemberToRemove(null) });
          }
        }}
      />
    </div>
  );
}
