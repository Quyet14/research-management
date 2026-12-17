'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { fmtDate, RATING, STATUS } from '@/lib/status';
import type { Rating, Status } from '@/lib/types';

type AcceptanceResult = {
  score: number;
  adjustmentReason?: string | null;
  submissionVersion: number;
  decisionNo: string;
  conclusion: string | null;
  confirmedAt?: string | null;
};

type Portfolio = {
  user: { id: string; fullName: string; email: string };
  recognizedResults: {
    projectId: string; versionNo: number; code: string; title: string; role: string;
    memberName: string; decisionNo: string; rating: string; recognizedAt: string | null;
    year: number | null; archived: boolean;
  }[];
  projects: {
    id: string; code: string; title: string; summary: string; field: string | null; status: string;
    rating: string | null; createdAt: string; updatedAt: string; acceptanceResult: AcceptanceResult | null; role: string;
    orgUnit: { name: string };
    submissions: { version: number; submittedAt: string; snapshot: unknown }[];
    proposals: { revision: number; submittedAt: string; snapshot: unknown }[];
    councils: { kind: string; meetingAt: string; state: string; decisionNo: string; conclusion: string | null }[];
  }[];
  progressReports: {
    id: string; period: string; percentComplete: number; achievements: string; issues: string | null;
    nextPeriodPlan: string; submittedAt: string; project: { id: string; code: string; title: string };
  }[];
  training: {
    enrollments: {
      id: string; status: string; createdAt: string; updatedAt: string;
      program: { code: string; title: string };
      class: { code: string; title: string; startsAt: string; endsAt: string } | null;
      evaluation: { score: number; attendancePercent: number; passed: boolean; evaluatedAt: string } | null;
      certificate: { serialNo: string | null; status: string; issuedAt: string | null; signedAt: string | null; publishedAt: string | null } | null;
    }[];
    outboundNominations: {
      id: string; status: string; result: string | null; followUp: string | null; followUpDueAt: string | null;
      plan: { code: string; title: string; provider: string; startsAt: string; endsAt: string; status: string };
    }[];
  };
};

export default function PortfolioPage() {
  const portfolio = useQuery({ queryKey: ['scientific-portfolio'], queryFn: () => api<Portfolio>('/me/scientific-portfolio') });
  const [activeSection, setActiveSection] = useState<'projects' | 'recognition' | 'reports' | 'training'>('projects');
  if (portfolio.isLoading) return <p className="text-sm text-muted">Đang tổng hợp hồ sơ cá nhân…</p>;
  if (portfolio.error || !portfolio.data) return <p role="alert" className="rounded-xl bg-bad-soft p-4 text-sm font-semibold text-bad">Không tải được hồ sơ cá nhân. Vui lòng thử lại sau.</p>;

  const data = portfolio.data;
  const trainingCount = data.training.enrollments.length + data.training.outboundNominations.length;
  return <div className="portfolio-page space-y-5">
    <header data-screen="portfolio" className="atlas-header hero-ledger relative overflow-hidden rounded-2xl px-6 py-7 text-paper sm:px-9 sm:py-9">
      <div aria-hidden className="absolute -right-10 -top-20 h-64 w-64 rounded-full border-[38px] border-paper/[0.07]" />
      <div className="relative flex flex-wrap items-end justify-between gap-5">
        <div><p className="eyebrow text-white">HỒ SƠ CÁ NHÂN</p><h1 className="mt-2 font-display text-3xl font-bold sm:text-4xl">{data.user.fullName}</h1><p className="mt-2 text-base font-medium text-white">{data.user.email}</p><p className="mt-2 max-w-2xl text-sm font-medium leading-6 text-white">Tổng hợp vai trò trong đề tài, kết quả nghiên cứu, báo cáo tiến độ và quá trình đào tạo của bạn.</p></div>
        <button type="button" onClick={() => {
          const closed = Array.from(document.querySelectorAll<HTMLDetailsElement>("main details:not([open])"));
          closed.forEach(detail => { detail.open = true; });
          window.addEventListener("afterprint", () => closed.forEach(detail => { detail.open = false; }), { once: true });
          window.print();
        }} className="rounded-xl border border-white/40 bg-white/15 px-4 py-3 text-sm font-bold text-white transition hover:bg-white/25">In / lưu PDF</button>
      </div>
    </header>

    <section aria-label="Tóm tắt hồ sơ" className="portfolio-metrics grid gap-3 sm:grid-cols-3">
      <Metric label="Đề tài tham gia" value={data.projects.length} />
      <Metric label="Báo cáo tiến độ đã gửi" value={data.progressReports.length} />
      <Metric label="Hồ sơ đào tạo" value={trainingCount} />
    </section>

    <div className="portfolio-tabs" role="tablist" aria-label="Nội dung hồ sơ cá nhân">
      <button id="portfolio-tab-projects" type="button" role="tab" aria-controls="portfolio-projects" aria-selected={activeSection === 'projects'} onClick={() => setActiveSection('projects')}>Đề tài</button>
      <button id="portfolio-tab-recognition" type="button" role="tab" aria-controls="portfolio-recognition" aria-selected={activeSection === 'recognition'} onClick={() => setActiveSection('recognition')}>Kết quả công nhận</button>
      <button id="portfolio-tab-reports" type="button" role="tab" aria-controls="portfolio-reports" aria-selected={activeSection === 'reports'} onClick={() => setActiveSection('reports')}>Báo cáo tiến độ</button>
      <button id="portfolio-tab-training" type="button" role="tab" aria-controls="portfolio-training" aria-selected={activeSection === 'training'} onClick={() => setActiveSection('training')}>Đào tạo</button>
    </div>

    {activeSection === 'projects' && <section id="portfolio-projects" role="tabpanel" aria-labelledby="portfolio-tab-projects" className="portfolio-section space-y-4">
      <SectionHeading eyebrow="NGHIÊN CỨU KHOA HỌC" title="Đề tài và kết quả tham gia" count={data.projects.length} />
      <div className="grid gap-4 xl:grid-cols-2">
        {data.projects.map((project) => <article key={project.id} className="surface-raised space-y-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><p className="eyebrow">{project.code} · {project.orgUnit.name}</p><h3 className="mt-1 font-display text-xl font-bold text-ink">{project.title}</h3><p className="mt-1 text-sm font-semibold text-brand-dark">{roleLabel(project.role)} · {statusLabel(project.status)}{project.rating ? ` · Xếp loại ${ratingLabel(project.rating)}` : ''}</p></div>
            <Link href={`/projects/${project.id}`} className="btn-quiet">Mở đề tài</Link>
          </div>
          <details className="atlas-disclosure"><summary>Chi tiết hồ sơ và quá trình tham gia</summary><p className="mb-3 text-sm leading-6 text-ink">{project.summary}</p>
          <div className="grid gap-3 sm:grid-cols-3">
            <Fact label="Lĩnh vực" value={project.field || 'Chưa phân loại'} />
            <Fact label="Phiên bản hồ sơ" value={String(project.submissions.length)} />
            <Fact label="Lần cập nhật" value={fmtDate(project.updatedAt)} />
          </div>
          {project.submissions.length > 0 && <div className="rounded-xl bg-ground p-4"><p className="text-sm font-bold text-ink">Lịch sử nộp hồ sơ</p><ul className="mt-2 space-y-1 text-sm text-muted">{project.submissions.map((submission) => <li key={submission.version}>Phiên bản {submission.version} · {fmtDate(submission.submittedAt)}</li>)}</ul></div>}
          {project.proposals.length > 0 && <div className="rounded-xl bg-ground p-4"><p className="text-sm font-bold text-ink">Đề cương đã trình</p><ul className="mt-2 space-y-1 text-sm text-muted">{project.proposals.map((proposal) => <li key={proposal.revision}>Lần trình {proposal.revision} · {fmtDate(proposal.submittedAt)}</li>)}</ul></div>}
          {project.councils.length > 0 && <div className="rounded-xl bg-ground p-4"><p className="text-sm font-bold text-ink">Các phiên hội đồng</p><ul className="mt-2 space-y-2 text-sm text-muted">{project.councils.map((council, index) => <li key={`${council.kind}-${council.meetingAt}-${index}`}><span className="font-semibold text-ink">{councilKindLabel(council.kind)} · {council.decisionNo}</span><span className="block">{fmtDate(council.meetingAt)} · {councilStateLabel(council.state)}{council.conclusion ? ` · ${council.conclusion}` : ''}</span></li>)}</ul></div>}
          {project.acceptanceResult && <details className="rounded-xl border border-line p-4"><summary className="cursor-pointer text-sm font-bold text-ink">Xem kết quả nghiệm thu</summary><dl className="mt-3 grid gap-3 sm:grid-cols-2"> <Fact label="Điểm nghiệm thu" value={`${project.acceptanceResult.score}/10`} /><Fact label="Phiên bản hồ sơ" value={`Lần ${project.acceptanceResult.submissionVersion}`} /><Fact label="Số quyết định" value={project.acceptanceResult.decisionNo || 'Chưa cập nhật'} />{project.acceptanceResult.confirmedAt && <Fact label="Ngày xác nhận" value={fmtDate(project.acceptanceResult.confirmedAt)} />}</dl>{project.acceptanceResult.conclusion && <p className="mt-3 rounded-lg bg-ground p-3 text-sm text-ink"><strong>Kết luận:</strong> {project.acceptanceResult.conclusion}</p>}{project.acceptanceResult.adjustmentReason && <p className="mt-3 rounded-lg bg-warn-soft p-3 text-sm text-ink"><strong>Lý do điều chỉnh:</strong> {project.acceptanceResult.adjustmentReason}</p>}</details>}</details>
        </article>)}
      </div>
      {data.projects.length === 0 && <Empty text="Chưa ghi nhận đề tài có bạn là thành viên." />}
    </section>}

    {activeSection === 'recognition' && <section id="portfolio-recognition" role="tabpanel" aria-labelledby="portfolio-tab-recognition" className="portfolio-section space-y-4">
      <SectionHeading eyebrow="QUYẾT ĐỊNH ĐÃ BAN HÀNH" title="Kết quả đã được công nhận" count={data.recognizedResults.length} />
      <div className="grid gap-3 xl:grid-cols-2">
        {data.recognizedResults.map((result) => <article key={`${result.projectId}-${result.versionNo}`} className="surface-raised flex flex-wrap items-start justify-between gap-4 p-5">
          <div>
            <p className="eyebrow">{result.code} · {result.year ?? 'Chưa rõ năm'}</p>
            <h3 className="mt-1 font-display text-lg font-bold text-ink">{result.title}</h3>
            <p className="mt-2 text-sm font-semibold text-brand-dark">{roleLabel(result.role)} · Xếp loại {ratingLabel(result.rating)}</p>
            <p className="mt-1 text-sm text-muted">Quyết định {result.decisionNo}{result.recognizedAt ? ` · Ban hành ${fmtDate(result.recognizedAt)}` : ''}{result.archived ? ' · Đã lưu trữ' : ''}</p>
          </div>
          <Link href={`/projects/${result.projectId}/recognition`} className="btn-quiet">Xem quyết định</Link>
        </article>)}
      </div>
      {data.recognizedResults.length === 0 && <Empty text="Chưa có quyết định công nhận đã ban hành gắn với tài khoản này." />}
    </section>}

    {activeSection === 'reports' && <section id="portfolio-reports" role="tabpanel" aria-labelledby="portfolio-tab-reports" className="portfolio-section space-y-4">
      <SectionHeading eyebrow="TIẾN ĐỘ NGHIÊN CỨU" title="Báo cáo tiến độ đã gửi" count={data.progressReports.length} />
      <div className="space-y-3">{data.progressReports.map((report) => <article key={report.id} className="surface-raised p-5">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="eyebrow">{report.project.code} · Kỳ {report.period}</p><h3 className="mt-1 font-semibold text-ink">{report.project.title}</h3></div><span className="rounded-full bg-brand-soft px-3 py-1 text-sm font-bold text-brand-dark">{report.percentComplete}%</span></div>
        <p className="mt-3 text-sm leading-6 text-ink">{report.achievements}</p>
        <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2"><p><strong className="text-ink">Vướng mắc:</strong> <span className="text-muted">{report.issues || 'Không ghi nhận'}</span></p><p><strong className="text-ink">Kế hoạch tiếp:</strong> <span className="text-muted">{report.nextPeriodPlan}</span></p></div>
        <p className="mt-3 text-xs font-medium text-muted">Đã gửi {fmtDate(report.submittedAt)}</p>
      </article>)}</div>
      {data.progressReports.length === 0 && <Empty text="Chưa có báo cáo tiến độ nào do bạn gửi." />}
    </section>}

    {activeSection === 'training' && <section id="portfolio-training" role="tabpanel" aria-labelledby="portfolio-tab-training" className="portfolio-section space-y-4">
      <SectionHeading eyebrow="ĐÀO TẠO" title="Quá trình học tập và bồi dưỡng" count={trainingCount} />
      <div className="grid gap-4 xl:grid-cols-2">
        {data.training.enrollments.map((enrollment) => <article key={enrollment.id} className="surface-raised p-5">
          <p className="eyebrow">{enrollment.program.code}</p><h3 className="mt-1 font-display text-lg font-bold text-ink">{enrollment.program.title}</h3>
          <p className="mt-2 text-sm text-muted">{enrollment.class ? `${enrollment.class.code} · ${enrollment.class.title}` : 'Chưa xếp lớp'} · {enrollmentStatusLabel(enrollment.status)}</p>
          {enrollment.evaluation && <p className="mt-3 text-sm font-semibold text-ink">Kết quả: {enrollment.evaluation.score} điểm · tham dự {enrollment.evaluation.attendancePercent}% · {enrollment.evaluation.passed ? 'Đạt' : 'Chưa đạt'}</p>}
          {enrollment.certificate && <p className="mt-2 text-sm text-muted">Chứng nhận {enrollment.certificate.serialNo || 'chưa có số'} · {certificateStatusLabel(enrollment.certificate.status)}{enrollment.certificate.issuedAt ? ` · ban hành ${fmtDate(enrollment.certificate.issuedAt)}` : ''}</p>}
          <p className="mt-3 text-xs text-muted">Cập nhật {fmtDate(enrollment.updatedAt)}</p>
        </article>)}
        {data.training.outboundNominations.map((nomination) => <article key={nomination.id} className="surface-raised p-5">
          <p className="eyebrow">{nomination.plan.code} · {nomination.plan.provider}</p><h3 className="mt-1 font-display text-lg font-bold text-ink">{nomination.plan.title}</h3>
          <p className="mt-2 text-sm text-muted">{fmtDate(nomination.plan.startsAt)} – {fmtDate(nomination.plan.endsAt)} · {nomineeStatusLabel(nomination.status)}</p>
          {nomination.result && <p className="mt-3 text-sm text-ink"><strong>Kết quả:</strong> {nomination.result}</p>}
          {nomination.followUp && <p className="mt-2 text-sm text-muted"><strong>Áp dụng sau khóa học:</strong> {nomination.followUp}</p>}
        </article>)}
      </div>
      {trainingCount === 0 && <Empty text="Chưa có hồ sơ đào tạo gắn với tài khoản này." />}
    </section>}
  </div>;
}

function Metric({ label, value }: { label: string; value: number }) {
  return <div className="surface-raised p-5"><p className="text-sm font-semibold text-muted">{label}</p><p className="num mt-1 font-display text-3xl font-bold text-ink">{value}</p></div>;
}

function SectionHeading({ eyebrow, title, count }: { eyebrow: string; title: string; count: number }) {
  return <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="eyebrow">{eyebrow}</p><h2 className="mt-1 font-display text-2xl font-bold text-ink">{title}</h2></div><span className="text-sm font-semibold text-muted">{count} mục</span></div>;
}

function Fact({ label, value }: { label: string; value: string }) {
  return <div className="rounded-lg border border-line bg-paper p-3"><p className="text-xs font-semibold text-muted">{label}</p><p className="mt-1 text-sm font-bold text-ink">{value}</p></div>;
}

function Empty({ text }: { text: string }) {
  return <p className="surface-raised p-6 text-center text-sm font-medium text-muted">{text}</p>;
}

function roleLabel(role: string) {
  return ({ PI: 'Chủ nhiệm', MEMBER: 'Thành viên', CO_PI: 'Đồng chủ nhiệm' } as Record<string, string>)[role] ?? role;
}

function statusLabel(status: string) {
  return STATUS[status as Status]?.label ?? status;
}

function ratingLabel(rating: string) {
  return RATING[rating as Rating] ?? rating;
}

function councilKindLabel(kind: string) {
  return ({ PROPOSAL: 'Hội đồng xét duyệt đề cương', ACCEPTANCE: 'Hội đồng nghiệm thu' } as Record<string, string>)[kind] ?? kind;
}

function councilStateLabel(state: string) {
  return ({ DRAFT: 'Bản nháp', PENDING_SIGNATURE: 'Chờ ký', SIGNED: 'Đã ghi nhận chữ ký', PUBLISHED: 'Đã phát hành', CLOSED: 'Đã kết thúc' } as Record<string, string>)[state] ?? state;
}

function enrollmentStatusLabel(status: string) {
  return ({ SUBMITTED: 'Chờ tiếp nhận', RECEIVED: 'Đã tiếp nhận', RETURNED: 'Cần bổ sung', REJECTED: 'Không được duyệt', APPROVED: 'Đã phê duyệt', ENROLLED: 'Đã ghi danh', IN_TRAINING: 'Đang học', EVALUATION: 'Chờ đánh giá', COMPLETED: 'Hoàn thành', NOT_COMPLETED: 'Chưa đạt', CERTIFIED: 'Đã cấp chứng nhận', WITHDRAWN: 'Đã rút hồ sơ' } as Record<string, string>)[status] ?? status;
}

function certificateStatusLabel(status: string) {
  return ({ DRAFT: 'Bản nháp', SIGN_PENDING: 'Chờ ký', SIGNED: 'Đã ký', ISSUED: 'Đã ban hành', PUBLISHED: 'Đã phát hành', RETURNED: 'Cần bổ sung', SIGN_FAILED: 'Ký chưa thành công' } as Record<string, string>)[status] ?? status;
}

function nomineeStatusLabel(status: string) {
  return ({ NOMINATED: 'Đã đề cử', APPROVED: 'Đã duyệt', REJECTED: 'Không được duyệt', ATTENDED: 'Đã tham dự', PASSED: 'Đạt', FAILED: 'Chưa đạt', FOLLOW_UP_DONE: 'Đã hoàn thành theo dõi sau đào tạo' } as Record<string, string>)[status] ?? status;
}
