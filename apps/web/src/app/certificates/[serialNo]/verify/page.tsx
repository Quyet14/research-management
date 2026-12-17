'use client';

import { useParams, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { fmtDate } from '@/lib/status';

type Verification = { valid: boolean; serialNo?: string; learnerName?: string; programTitle?: string; programCode?: string; issuedAt?: string };

export default function CertificateVerificationPage() {
  const { serialNo } = useParams<{ serialNo: string }>();
  const token = useSearchParams().get('token') ?? '';
  const result = useQuery({
    queryKey: ['certificate-verify', serialNo, token],
    queryFn: () => api<Verification>(`/${serialNo.startsWith('CDT-') ? 'outreach' : 'training'}/certificates/${encodeURIComponent(serialNo)}/verify?token=${encodeURIComponent(token)}`),
    enabled: !!serialNo && !!token,
    retry: false,
  });

  return <main className="min-h-screen bg-ground px-5 py-12 sm:py-20">
    <section className="surface-raised mx-auto max-w-xl overflow-hidden">
      <header data-screen="certificate" className="atlas-header hero-ledger px-7 py-6 text-paper sm:px-9"><p className="eyebrow text-white">NCKH PORTAL · TRA CỨU CÔNG KHAI</p><h1 className="mt-2 font-display text-3xl font-bold">Xác minh chứng nhận</h1></header>
      <div className="p-7 sm:p-9">
        {!token && <ResultCard valid={false} title="Thiếu mã xác minh" detail="Đường dẫn này chưa có mã xác minh hợp lệ." />}
        {token && result.isLoading && <p className="text-sm text-muted">Đang kiểm tra mã chứng nhận…</p>}
        {token && result.error && <ResultCard valid={false} title="Không thể xác minh" detail="Máy chủ xác minh hiện không phản hồi. Vui lòng thử lại sau." />}
        {token && result.data && (result.data.valid ? <>
          <ResultCard valid title="Chứng nhận hợp lệ" detail="Thông tin này được xác nhận từ sổ cấp chứng nhận của hệ thống." />
          <dl className="mt-6 divide-y divide-line rounded-xl border border-line">
            <Info label="Số chứng nhận" value={result.data.serialNo ?? serialNo} />
            <Info label="Học viên" value={result.data.learnerName ?? '—'} />
            <Info label="Chương trình" value={[result.data.programCode, result.data.programTitle].filter(Boolean).join(' · ')} />
            <Info label="Ngày cấp" value={result.data.issuedAt ? fmtDate(result.data.issuedAt) : '—'} />
          </dl>
        </> : <ResultCard valid={false} title="Chứng nhận không hợp lệ" detail="Không tìm thấy chứng nhận tương ứng hoặc mã xác minh đã bị thay đổi." />)}
        <p className="mt-7 text-xs leading-5 text-muted">Trang này chỉ xác minh trạng thái chứng nhận. Nếu thông tin chưa chính xác, vui lòng liên hệ đơn vị đào tạo ghi trên hồ sơ.</p>
      </div>
    </section>
  </main>;
}

function ResultCard({ valid, title, detail }: { valid: boolean; title: string; detail: string }) {
  return <div className={`rounded-xl border p-4 ${valid ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-rose-200 bg-rose-50 text-rose-900'}`}>
    <p className="font-semibold">{valid ? '✓' : '!' } {title}</p><p className="mt-1 text-sm leading-6 opacity-80">{detail}</p>
  </div>;
}

function Info({ label, value }: { label: string; value: string }) {
  return <div className="grid gap-1 px-4 py-3 sm:grid-cols-[140px_1fr]"><dt className="text-xs text-muted">{label}</dt><dd className="text-sm font-medium">{value}</dd></div>;
}
