'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { post } from '@/lib/api';

type Access = { id: string; accessToken?: string };
type RequestStatus = {
  requestNo: string | null; status: string; version: number; reason: string | null;
  fullName: string; phone: string | null; orgName: string | null; trainingNeed: string | null;
  activationRequired: boolean; activationAvailable: boolean;
};
const storageKey = 'training.learner-request';
const labels: Record<string, string> = {
  SUBMITTED: 'Chờ tiếp nhận', REVIEW: 'Đang xét duyệt', RETURNED: 'Cần bổ sung',
  REJECTED: 'Không được duyệt',   APPROVED: 'Đã duyệt, chờ cấp tài khoản', PROVISIONED: 'Đã cấp tài khoản',
};

export default function LearnerRegistration() {
  const [request, setRequest] = useState<Access>();
  const [status, setStatus] = useState<RequestStatus>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [activationSent, setActivationSent] = useState(false);
  const [verificationResent, setVerificationResent] = useState(false);
  const [initialPassword, setInitialPassword] = useState<{ value: string; expiresAt: string | null }>();

  async function resendVerification() {
    if (!request) return;
    setBusy(true);
    setError('');
    setVerificationResent(false);
    try {
      await post(`/training/account-requests/${request.id}/resend-verification`, {});
      setVerificationResent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không gửi lại được mã xác minh.');
    } finally {
      setBusy(false);
    }
  }

  async function sendActivation() {
    if (!request || busy) return;
    setBusy(true);
    setError('');
    try {
      await post(`/training/account-requests/${request.id}/activation-code`, {});
      setActivationSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Chưa gửi được mã kích hoạt.');
    } finally { setBusy(false); }
  }

  function readStatus(access: Access) {
    return post<RequestStatus>(`/training/account-requests/${access.id}/status`,
      access.accessToken ? { accessToken: access.accessToken } : {});
  }

  useEffect(() => {
    const stored = sessionStorage.getItem(storageKey);
    if (!stored) return;
    try {
      const access = JSON.parse(stored) as Access;
      const safeAccess = { id: access.id };
      setRequest(safeAccess);
      if (access.accessToken) sessionStorage.setItem(storageKey, JSON.stringify(safeAccess));
      void readStatus(access).then(setStatus).catch(() => setError('Không tải được hồ sơ. Hãy thử lại.'));
    } catch {
      sessionStorage.removeItem(storageKey);
    }
  }, []);

  async function refresh() {
    if (!request) return;
    setBusy(true);
    setError('');
    try { setStatus(await readStatus(request)); }
    catch (err) { setError(err instanceof Error ? err.message : 'Không tải được hồ sơ.'); }
    finally { setBusy(false); }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      if (request && status?.status === 'PROVISIONED' && status.activationAvailable) {
        const result = await post<{ initialPassword: string; expiresAt: string | null }>(`/training/account-requests/${request.id}/activate`, {
          otp: data.get('otp'),
        });
        setInitialPassword({ value: result.initialPassword, expiresAt: result.expiresAt });
        setStatus({ ...status, activationAvailable: false });
      } else if (request && status?.status === 'RETURNED') {
        setStatus(await post<RequestStatus>(`/training/account-requests/${request.id}/resubmit`, {
          expectedVersion: status.version,
          fullName: data.get('fullName'), phone: data.get('phone') || undefined,
          orgName: data.get('orgName') || undefined, trainingNeed: data.get('trainingNeed') || undefined,
          privacyAcknowledged: data.get('privacy') === 'on',
        }));
      } else if (request) {
        await post(`/training/account-requests/${request.id}/verify-email`, {
          otp: data.get('otp'),
        });
        setStatus(await readStatus(request));
      } else {
        const access = await post<Access>('/training/account-requests', {
          fullName: data.get('fullName'), email: data.get('email'),
          phone: data.get('phone') || undefined,
          orgName: data.get('orgName') || undefined, trainingNeed: data.get('trainingNeed') || undefined,
          privacyAcknowledged: data.get('privacy') === 'on',
        });
        setRequest(access);
        sessionStorage.setItem(storageKey, JSON.stringify(access));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể gửi hồ sơ.');
    } finally {
      setBusy(false);
    }
  }

  return <main className="mx-auto max-w-xl px-5 py-12">
    <section data-screen="learner-registration" className="atlas-form surface-raised space-y-5 p-6 sm:p-9">
      <Link href="/login" className="text-sm text-brand">← Quay lại đăng nhập</Link>
      <h1 className="font-display text-3xl">Đăng ký tài khoản học viên</h1>
      {status?.requestNo && <div className="space-y-2 rounded-xl border border-line p-4">
        <p role="status">{labels[status.status] ?? status.status} · <strong className="break-all">{status.requestNo}</strong></p>
        {status.reason && <p className="whitespace-pre-wrap break-words text-sm">Lý do: {status.reason}</p>}
      </div>}
      {status?.status === 'APPROVED' && <p className="rounded-xl bg-ground p-4 text-sm text-muted">Hồ sơ đã được duyệt. Đơn vị đào tạo cần hoàn tất cấp hoặc liên kết tài khoản trước khi bạn kích hoạt.</p>}
      {status?.status === 'PROVISIONED' && status.activationRequired && status.activationAvailable && !initialPassword && <form className="space-y-4" onSubmit={submit}>
        <button type="button" className="btn-quiet" disabled={busy} onClick={() => void sendActivation()}>Gửi mã kích hoạt qua email</button>
        {activationSent && <p role="status" className="text-sm text-muted">Đã gửi mã kích hoạt tới email đăng ký.</p>}
        <label className="block">Mã kích hoạt<input className="input mt-1" name="otp" autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" required /></label>
        <button className="btn-primary" disabled={busy}>Xác minh và nhận mật khẩu khởi tạo</button>
      </form>}
      {initialPassword && <div className="space-y-2 rounded-xl border border-brand/20 bg-brand-soft p-4">
        <p className="font-bold text-brand-dark">Mật khẩu khởi tạo — chỉ hiển thị lần này</p>
        <code className="block select-all break-all rounded-lg bg-paper p-3 text-lg font-bold text-ink">{initialPassword.value}</code>
        <p className="text-sm text-ink">Hãy lưu tạm mật khẩu này và đăng nhập; hệ thống sẽ yêu cầu đổi trước khi dùng chức năng nghiệp vụ.{initialPassword.expiresAt ? ` Hết hạn: ${new Date(initialPassword.expiresAt).toLocaleString('vi-VN')}.` : ''}</p>
        <Link href="/login" className="btn-primary inline-flex">Đến trang đăng nhập</Link>
      </div>}
      {status?.status === 'PROVISIONED' && !status.activationRequired && <div className="rounded-xl bg-ground p-4 text-sm text-ink">Email đã được liên kết với tài khoản hiện có. Vui lòng đăng nhập bằng tài khoản đó; hệ thống không tạo tài khoản hoặc mật khẩu trùng.</div>}
      {status?.status === 'PROVISIONED' && status.activationRequired && !status.activationAvailable && !initialPassword && <div className="rounded-xl bg-ground p-4 text-sm text-ink">Tài khoản đã kích hoạt. Hãy đăng nhập bằng mật khẩu khởi tạo và đổi mật khẩu trước khi sử dụng hệ thống.</div>}
      {status?.status === 'RETURNED' && <form key={status.version} className="space-y-4" onSubmit={submit}>
        <label className="block">Họ và tên<input className="input mt-1" name="fullName" defaultValue={status.fullName} minLength={2} maxLength={200} required /></label>
        <label className="block">Số điện thoại<input className="input mt-1" name="phone" type="tel" defaultValue={status.phone ?? ''} minLength={7} maxLength={40} /></label>
        <label className="block">Đơn vị công tác<input className="input mt-1" name="orgName" defaultValue={status.orgName ?? ''} maxLength={250} /></label>
        <label className="block">Nhu cầu đào tạo<textarea className="input mt-1" name="trainingNeed" defaultValue={status.trainingNeed ?? ''} maxLength={5000} /></label>
        <label className="flex items-start gap-2 text-sm"><input className="mt-1" name="privacy" type="checkbox" required />Tôi đồng ý gửi thông tin đã cập nhật để đơn vị đào tạo xét lại hồ sơ.</label>
        <button className="btn-primary" disabled={busy}>Nộp lại hồ sơ</button>
      </form>}
      {!status?.requestNo &&
        <form key={request ? 'verify' : 'register'} className="space-y-4" onSubmit={submit}>
          {request ? <label className="block">Mã xác minh đã gửi qua email
            <input className="input mt-1" name="otp" autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" required />
          </label> : <>
            <label className="block">Họ và tên<input className="input mt-1" name="fullName" minLength={2} maxLength={200} required /></label>
            <label className="block">Email<input className="input mt-1" name="email" type="email" maxLength={254} required /></label>
            <label className="block">Số điện thoại<input className="input mt-1" name="phone" type="tel" minLength={7} maxLength={40} /></label>
            <label className="block">Đơn vị công tác<input className="input mt-1" name="orgName" maxLength={250} /></label>
            <label className="block">Nhu cầu đào tạo<textarea className="input mt-1" name="trainingNeed" maxLength={5000} /></label>
            <label className="flex items-start gap-2 text-sm"><input className="mt-1" name="privacy" type="checkbox" required />Tôi đồng ý cung cấp thông tin trên để đơn vị đào tạo xét hồ sơ đăng ký tài khoản.</label>
          </>}
          <div className="flex flex-wrap items-center gap-3">
            <button className="btn-primary" disabled={busy}>{busy ? 'Đang xử lý…' : request ? 'Xác minh và nộp hồ sơ' : 'Gửi mã xác minh'}</button>
            {request && <button type="button" className="btn-quiet" disabled={busy} onClick={() => void resendVerification()}>Gửi lại mã</button>}
            {request && <button type="button" className="btn-quiet" disabled={busy} onClick={() => { sessionStorage.removeItem(storageKey); setRequest(undefined); setStatus(undefined); setError(''); setVerificationResent(false); }}>Nhập lại thông tin</button>}
          </div>
        </form>}
      {request && !status?.requestNo && verificationResent && <p role="status" className="text-sm text-muted">Đã gửi mã xác minh mới tới email đăng ký.</p>}
      {request && <button type="button" className="btn-quiet" disabled={busy} onClick={() => void refresh()}>Cập nhật trạng thái</button>}
      {error && <p role="alert" className="text-sm text-bad">{error}</p>}
    </section>
  </main>;
}
