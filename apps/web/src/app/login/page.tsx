'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { ApiError, api, post } from '@/lib/api';
import { Me } from '@/lib/types';

export default function LoginPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [challengeId, setChallengeId] = useState('');
  const [maskedEmail, setMaskedEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [nextStep, setNextStep] = useState<'EMAIL_OTP' | 'VERIFY_EMAIL' | 'STRONG_MFA'>('EMAIL_OTP');
  const [resendAt, setResendAt] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoveryChallenge, setRecoveryChallenge] = useState('');
    const [emailGatewayStatus, setEmailGatewayStatus] = useState<{ configured: boolean; message: string }>();
  const [oidcStatus, setOidcStatus] = useState<{ configured: boolean; message: string }>();

  useEffect(() => {
    const timer = window.setInterval(() => setSecondsLeft(Math.max(0, Math.ceil((resendAt - Date.now()) / 1000))), 500);
    return () => window.clearInterval(timer);
  }, [resendAt]);

  useEffect(() => {
    void api<{ configured: boolean; message: string }>('/auth/oidc/status')
      .then(setOidcStatus)
      .catch(() => setOidcStatus({ configured: false, message: 'SSO/IdP chưa được cấu hình. Hãy dùng tài khoản nội bộ.' }));
    void api<{ configured: boolean; message: string }>('/auth/email/status')
      .then(setEmailGatewayStatus)
      .catch(() => setEmailGatewayStatus({ configured: false, message: 'Khôi phục qua email đang tạm khóa vì dịch vụ email chưa cấu hình.' }));
  }, []);

  function saveChallenge(challenge: { id: string; maskedEmail: string; nextStep: 'EMAIL_OTP' | 'VERIFY_EMAIL' | 'STRONG_MFA'; resendAfter: string }) {
    setChallengeId(challenge.id); setMaskedEmail(challenge.maskedEmail); setNextStep(challenge.nextStep);
    setResendAt(new Date(challenge.resendAfter).getTime()); setOtp('');
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true); setError(null);
    try {
      const result = await post<{ user?: Me; challenge?: { id: string; maskedEmail: string; nextStep: 'EMAIL_OTP' | 'VERIFY_EMAIL' | 'STRONG_MFA'; resendAfter: string } }>('/auth/login', { email, password });
      if (result.user) {
        qc.setQueryData(['me'], result.user);
        window.location.assign(landingPage(result.user));
      } else if (result.challenge) saveChallenge(result.challenge);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không kết nối được máy chủ');
      setPending(false);
    }
  }

  async function verifyOtp(e: React.FormEvent) {
    e.preventDefault(); setPending(true); setError(null);
    try {
      const result = nextStep === 'STRONG_MFA'
        ? await post<{ user?: Me; challenge?: { id: string; maskedEmail: string; nextStep: 'EMAIL_OTP' | 'VERIFY_EMAIL' | 'STRONG_MFA'; resendAfter: string } }>('/auth/mfa/verify', { challengeId, code: otp })
        : await post<{ user?: Me; challenge?: { id: string; maskedEmail: string; nextStep: 'EMAIL_OTP' | 'VERIFY_EMAIL' | 'STRONG_MFA'; resendAfter: string } }>('/auth/otp/verify', { challengeId, otp });
      if (result.user) { qc.setQueryData(['me'], result.user); window.location.assign(landingPage(result.user)); }
      else if (result.challenge) { saveChallenge(result.challenge); setError('Email đã xác minh. Nhập mã đăng nhập vừa được gửi để tiếp tục.'); }
    } catch (err) { setError(err instanceof ApiError ? err.message : 'Không xác thực được mã. Vui lòng thử lại.'); }
    finally { setPending(false); }
  }

  async function resendOtp() {
    setPending(true); setError(null);
    try { const result = await post<{ resendAfter: string }>('/auth/otp/resend', { challengeId }); setResendAt(new Date(result.resendAfter).getTime()); setOtp(''); }
    catch (err) { setError(err instanceof ApiError ? err.message : 'Chưa gửi được mã mới.'); }
    finally { setPending(false); }
  }

  async function startOidc() {
    setPending(true);
    setError(null);
    try {
      const result = await api<{ authorizeUrl: string }>('/auth/oidc/start');
      window.location.assign(result.authorizeUrl);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không khởi tạo được đăng nhập SSO.');
      setPending(false);
    }
  }

  async function requestRecovery(e: React.FormEvent) {
    e.preventDefault();
    setPending(true); setError(null);
    try {
      const result = await post<{ challengeId?: string }>('/auth/recovery/request', { email: recoveryEmail });
      if (result.challengeId) setRecoveryChallenge(result.challengeId);
      else setError('Nếu email thuộc tài khoản, mã khôi phục đã được gửi.');
    } catch (err) { setError(err instanceof ApiError ? err.message : 'Không gửi được yêu cầu khôi phục.'); }
    finally { setPending(false); }
  }

  async function confirmRecovery(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setPending(true); setError(null);
    try {
      await post('/auth/recovery/confirm', { challengeId: recoveryChallenge, otp: form.get('otp'), newPassword: form.get('password') });
      setRecoveryMode(false); setRecoveryChallenge(''); setError('Mật khẩu đã được đổi. Vui lòng đăng nhập lại.');
    } catch (err) { setError(err instanceof ApiError ? err.message : 'Không khôi phục được mật khẩu.'); }
    finally { setPending(false); }
  }

  return (
    <main data-screen="login" className="atlas-entry grid min-h-screen place-items-center bg-ground px-4 py-8 sm:px-8">
      <div className="grid w-full max-w-6xl overflow-hidden rounded-2xl border border-line bg-paper shadow-[0_28px_90px_rgba(28,48,40,.12)] lg:min-h-[620px] lg:grid-cols-[1.05fr_.95fr]">
        <section className="hero-ledger relative hidden overflow-hidden p-10 text-paper lg:flex lg:flex-col lg:justify-between xl:p-14">
          <div aria-hidden="true" className="signal-field" />
          <div className="relative flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-xl border border-paper/20 bg-paper/10 text-lg font-bold">N</span><span><span className="block font-semibold tracking-tight">NCKH Portal</span><span className="text-xs font-semibold tracking-[.16em] text-white">SỔ TAY NGHIÊN CỨU</span></span></div>
          <div className="relative max-w-lg py-12">
            <p className="mb-4 text-xs font-semibold uppercase tracking-[.2em] text-[#d9dfb9]">Nền tảng nghiên cứu khoa học</p>
            <h1 className="font-display text-5xl leading-[1.08] tracking-tight xl:text-6xl">Mỗi nghiên cứu <span className="text-[#d9dfb9]">mở một hướng mới.</span></h1>
            <p className="mt-6 max-w-md text-base font-medium leading-7 text-white">Đăng ký đề tài, phối hợp cùng đồng nghiệp và theo dõi từng bước xét duyệt trong một hồ sơ thống nhất.</p>
          </div>
          <div className="relative flex items-center justify-between border-t border-paper/30 pt-5 text-sm font-medium text-white"><span>Bảo mật phiên đăng nhập</span><span>© NCKH Portal</span></div>
        </section>
        <section className="flex items-center justify-center px-6 py-10 sm:px-12 lg:px-14">
          <div className="w-full max-w-sm">
            <div className="mb-9 flex items-center gap-3 lg:hidden"><span className="grid h-10 w-10 place-items-center rounded-xl bg-brand font-bold text-paper">N</span><span className="font-semibold text-ink">NCKH Portal</span></div>
            <p className="text-xs font-semibold uppercase tracking-[.16em] text-brand">{challengeId ? 'XÁC THỰC HAI BƯỚC' : 'CHÀO MỪNG TRỞ LẠI'}</p>
            <h2 className="mt-2 font-display text-4xl tracking-tight text-ink">{challengeId ? 'Kiểm tra email' : 'Đăng nhập'}</h2>
            <p className="mt-2 text-sm leading-6 text-muted">{challengeId ? (nextStep === 'STRONG_MFA' ? 'Nhập mã 6 số từ ứng dụng xác thực mạnh.' : `Mã xác thực đã gửi tới ${maskedEmail}${nextStep === 'VERIFY_EMAIL' ? ' để xác minh địa chỉ.' : '.'}`) : 'Sử dụng tài khoản được cấp bởi đơn vị của bạn.'}</p>
            {recoveryMode ? <form onSubmit={recoveryChallenge ? confirmRecovery : requestRecovery} className="mt-8 space-y-5" noValidate>
              {!recoveryChallenge ? <>
                <div><label className="label" htmlFor="recovery-email">Email tài khoản</label><input id="recovery-email" type="email" className="input" value={recoveryEmail} onChange={(e) => setRecoveryEmail(e.target.value)} required /></div>
                <button className="btn-primary w-full" disabled={pending || !recoveryEmail}>{pending ? 'Đang gửi…' : 'Gửi mã khôi phục'}</button>
              </> : <>
                <div><label className="label" htmlFor="recovery-otp">Mã khôi phục 6 số</label><input id="recovery-otp" name="otp" inputMode="numeric" className="input num text-center text-xl tracking-[.35em]" maxLength={6} pattern="[0-9]{6}" required /></div>
                <div><label className="label" htmlFor="recovery-password">Mật khẩu mới</label><input id="recovery-password" name="password" type="password" className="input" minLength={12} maxLength={128} required /></div>
                <button className="btn-primary w-full" disabled={pending}>Khôi phục mật khẩu</button>
              </>}
              {error && <p role="alert" className="rounded-xl border border-bad/20 bg-bad-soft px-3.5 py-3 text-sm text-bad">{error}</p>}
              <button type="button" className="text-sm text-muted" onClick={() => { setRecoveryMode(false); setRecoveryChallenge(''); setError(null); }}>Quay lại đăng nhập</button>
            </form> : !challengeId ? <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
              <div><label className="label" htmlFor="email">Email</label><input id="email" type="email" autoComplete="username" className="input" placeholder="ten@donvi.vn" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
              <div><div className="flex items-center justify-between"><label className="label" htmlFor="password">Mật khẩu</label><span className="mb-1.5 text-xs text-muted">Tài khoản nội bộ</span></div><input id="password" type="password" autoComplete="current-password" className="input" placeholder="Nhập mật khẩu" value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
              {error && <p role="alert" className="rounded-xl border border-rose-100 bg-rose-50 px-3.5 py-3 text-sm leading-5 text-rose-700">{error}</p>}
              <button type="submit" className="btn-primary w-full !min-h-12 !rounded-xl !text-base" disabled={pending || !email.trim() || !password.trim()}>{pending ? 'Đang xác thực…' : 'Đăng nhập vào hệ thống'}</button>
            </form> : <form onSubmit={verifyOtp} className="mt-8 space-y-5" noValidate>
              <div><label className="label" htmlFor="otp">Mã xác thực 6 chữ số</label><input id="otp" inputMode="numeric" autoComplete="one-time-code" autoFocus className="input num text-center text-xl tracking-[.35em]" value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="000000" required maxLength={6} /></div>
              {error && <p role="alert" className="rounded-xl border border-bad/20 bg-bad-soft px-3.5 py-3 text-sm leading-5 text-bad">{error}</p>}
              <button className="btn-primary w-full !rounded-xl !py-3" disabled={pending || otp.length !== 6}>{pending ? 'Đang xác thực…' : 'Xác nhận mã'}</button>
              <div className="flex items-center justify-between text-sm">{nextStep !== 'STRONG_MFA' ? <button type="button" className="font-medium text-brand hover:underline disabled:opacity-50" onClick={resendOtp} disabled={pending || secondsLeft > 0}>{secondsLeft > 0 ? `Gửi lại sau ${secondsLeft}s` : 'Gửi mã mới'}</button> : <span />}<button type="button" className="text-muted hover:text-ink" onClick={() => { setChallengeId(''); setOtp(''); setError(null); }}>Quay lại</button></div>
            </form>}
            {!challengeId && !recoveryMode && <div className="mt-7 space-y-3 text-sm">
              <button type="button" className="btn-quiet w-full" disabled={pending || !oidcStatus?.configured} onClick={() => void startOidc()}>Đăng nhập bằng tài khoản IdP/SSO</button>
              <p className="flex justify-between"><button type="button" className="text-brand underline" onClick={() => {
                if (!emailGatewayStatus?.configured) {
                  setError('Khôi phục qua email chưa thể sử dụng vì dịch vụ email chưa được cấu hình.');
                  return;
                }
                setRecoveryMode(true);
                setError(null);
              }}>Quên mật khẩu</button><a className="text-brand underline" href="/learner-registration">Đăng ký tài khoản học viên</a></p>
            </div>}
          </div>
        </section>
      </div>
    </main>
  );
}

function landingPage(user: Me) {
  if (user.mustChangePassword) return '/change-initial-password';
  if (user.role === 'LEARNER') return '/training';
  return user.role === 'ADMIN_TECH' ? '/admin' : '/projects';
}
