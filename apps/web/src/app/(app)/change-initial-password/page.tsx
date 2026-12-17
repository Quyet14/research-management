'use client';

import { FormEvent, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { ApiError, api, post } from '@/lib/api';

export default function ChangeInitialPasswordPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const mfa = useQuery({ queryKey: ['mfa-status'], queryFn: () => api<{ enrolled: boolean; required: boolean; enrollment: { verifiedAt: string } | null }>('/auth/mfa/status') });
  const [mfaEnrollment, setMfaEnrollment] = useState<{ enrollmentId: string; secret: string; otpauthUri: string }>();
  const [mfaCode, setMfaCode] = useState('');
  const mfaEnroll = useMutation({
    mutationFn: () => post<{ enrollmentId: string; secret: string; otpauthUri: string }>('/auth/mfa/enroll'),
    onSuccess: (value) => setMfaEnrollment(value),
  });
  const mfaVerify = useMutation({
    mutationFn: () => post('/auth/mfa/enroll/verify', { challengeId: mfaEnrollment?.enrollmentId, code: mfaCode }),
    onSuccess: () => { setMfaEnrollment(undefined); setMfaCode(''); mfa.refetch(); },
  });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const currentPassword = String(form.get('currentPassword') ?? '');
    const newPassword = String(form.get('newPassword') ?? '');
    const confirmation = String(form.get('confirmation') ?? '');
    if (newPassword !== confirmation) {
      setError('Mật khẩu mới nhập lại chưa khớp.');
      return;
    }

    setBusy(true);
    setError('');
    try {
      await post('/auth/password/change-initial', { currentPassword, newPassword });
      await post('/auth/logout');
      queryClient.clear();
      router.replace('/login');
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Chưa đổi được mật khẩu. Vui lòng thử lại.');
    } finally {
      setBusy(false);
    }
  }

  return <main className="mx-auto max-w-xl">
    <section data-screen="change-initial-password" className="atlas-form surface-raised space-y-5 p-6 sm:p-9">
      <p className="eyebrow">BẢO MẬT TÀI KHOẢN</p>
      <h1 className="font-display text-3xl font-bold text-ink">Đổi mật khẩu khởi tạo</h1>
      <p className="text-sm leading-6 text-muted">Để bảo vệ tài khoản, hãy đổi mật khẩu được cấp một lần. Sau khi đổi, bạn cần đăng nhập lại bằng mật khẩu mới.</p>
      <form className="space-y-4" onSubmit={submit}>
        <label className="block text-sm font-semibold text-ink">Mật khẩu khởi tạo
          <input className="input mt-1" name="currentPassword" type="password" autoComplete="current-password" minLength={12} required />
        </label>
        <label className="block text-sm font-semibold text-ink">Mật khẩu mới
          <input className="input mt-1" name="newPassword" type="password" autoComplete="new-password" minLength={12} maxLength={128} required />
        </label>
        <label className="block text-sm font-semibold text-ink">Nhập lại mật khẩu mới
          <input className="input mt-1" name="confirmation" type="password" autoComplete="new-password" minLength={12} maxLength={128} required />
        </label>
        {error && <p role="alert" className="rounded-xl bg-bad-soft p-3 text-sm font-semibold text-bad">{error}</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Đang cập nhật…' : 'Đổi mật khẩu và đăng nhập lại'}</button>
      </form>
      {mfa.data?.required && <section className="space-y-3 border-t border-line pt-5">
        <p className="eyebrow">MFA MẠNH CHO VAI TRÒ ĐẶC QUYỀN</p>
        {mfa.data.enrolled ? <p className="rounded-xl bg-ok-soft p-3 text-sm font-semibold text-ok">Đã đăng ký xác thực mạnh TOTP.</p> : <>
          <p className="text-sm leading-6 text-muted">Vai trò của tài khoản yêu cầu xác thực mạnh. Đăng ký ứng dụng xác thực (Google/Microsoft Authenticator hoặc ứng dụng tương thích TOTP).</p>
          {!mfaEnrollment && <button className="btn-primary" disabled={mfaEnroll.isPending} onClick={() => mfaEnroll.mutate()}>{mfaEnroll.isPending ? 'Đang tạo…' : 'Tạo khóa MFA mạnh'}</button>}
          {mfaEnrollment && <div className="space-y-3 rounded-xl border border-line bg-ground p-4">
            <p className="text-sm font-semibold text-ink">Thêm khóa này vào ứng dụng xác thực:</p>
            <code className="block select-all break-all rounded-lg bg-paper p-3 text-sm font-bold text-ink">{mfaEnrollment.secret}</code>
            <label className="block text-sm font-semibold text-ink">Mã 6 số từ ứng dụng
              <input className="input mt-1 text-center num" inputMode="numeric" maxLength={6} pattern="[0-9]{6}" value={mfaCode} onChange={(event) => setMfaCode(event.target.value.replace(/\D/g, '').slice(0, 6))} />
            </label>
            <button className="btn-primary" disabled={mfaVerify.isPending || mfaCode.length !== 6} onClick={() => mfaVerify.mutate()}>{mfaVerify.isPending ? 'Đang xác nhận…' : 'Xác nhận MFA mạnh'}</button>
          </div>}
        </>}
      </section>}
    </section>
  </main>;
}
