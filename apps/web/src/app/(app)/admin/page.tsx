'use client';
import ResearchTemplates from '@/components/ResearchTemplates';

import { FormEvent, Fragment, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, api, patch, post } from '@/lib/api';
import { Me, OrgUnit, Role } from '@/lib/types';
import { fmtDate, ROLE } from '@/lib/status';

type AdminUser = { id: string; email: string; fullName: string; role: Role; isActive: boolean; orgUnitId: string | null };
type UserInput = { email: string; fullName: string; role: Role; orgUnitId: string; password: string };
const ROLES: Role[] = ['ADMIN_TECH', 'MANAGER', 'OFFICER_NCKH', 'UNIT_HEAD', 'STAFF'];

export default function AdminDashboard() {
  const qc = useQueryClient();
  const me = useQuery({ queryKey: ['me'], queryFn: async () => (await api<{ user: Me }>('/auth/me')).user });
  const users = useQuery({ queryKey: ['admin-users'], queryFn: () => api<AdminUser[]>('/users'), enabled: me.data?.role === 'ADMIN_TECH' });
  const units = useQuery({ queryKey: ['org-units'], queryFn: () => api<OrgUnit[]>('/org-units'), enabled: me.data?.role === 'ADMIN_TECH' });
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState('');
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [grantUser, setGrantUser] = useState<AdminUser | null>(null);
  const [lifecycleUser, setLifecycleUser] = useState<AdminUser | null>(null);
  const [form, setForm] = useState<UserInput>({ email: '', fullName: '', role: 'STAFF', orgUnitId: '', password: '' });

  const saveUser = useMutation({
    mutationFn: (input: UserInput) => editingUser
      ? patch<AdminUser>(`/users/${editingUser.id}`, {
        email: input.email,
          fullName: input.fullName,
          role: input.role,
          orgUnitId: input.orgUnitId || null,
          ...(input.password ? { password: input.password } : {}),
        })
      : post<AdminUser>('/users', {
          email: input.email,
          fullName: input.fullName,
          role: input.role,
          orgUnitId: input.orgUnitId || null,
          password: input.password,
        }),
    onSuccess: async () => {
      const wasEditing = !!editingUser;
      setEditingUser(null);
      setForm({ email: '', fullName: '', role: 'STAFF', orgUnitId: '', password: '' });
      setNotice(wasEditing ? 'Thông tin tài khoản đã được cập nhật.' : 'Tài khoản mới đã được tạo.');
      await qc.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: () => setNotice(''),
  });
  const toggleActive = useMutation({
    mutationFn: (user: AdminUser) => patch<AdminUser>(`/users/${user.id}`, { isActive: !user.isActive }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-users'] }),
  });

  const unitNames = useMemo(() => new Map((units.data ?? []).map((unit) => [unit.id, unit.name])), [units.data]);
  const filtered = (users.data ?? []).filter((user) =>
    `${user.fullName} ${user.email} ${ROLE[user.role]}`.toLocaleLowerCase('vi').includes(search.trim().toLocaleLowerCase('vi')),
  );
  const activeCount = (users.data ?? []).filter((user) => user.isActive).length;
  const roleCount = new Set((users.data ?? []).map((user) => user.role)).size;
  const isLoading = me.isLoading || users.isLoading || units.isLoading;
  const loadError = users.error || units.error;

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setNotice('');
    saveUser.mutate(form);
  }

  function edit(user: AdminUser) {
    setEditingUser(user);
    setNotice('');
    saveUser.reset();
    setForm({ email: user.email, fullName: user.fullName, role: user.role, orgUnitId: user.orgUnitId ?? '', password: '' });
  }

  function cancelEdit() {
    setEditingUser(null);
    setNotice('');
    saveUser.reset();
    setForm({ email: '', fullName: '', role: 'STAFF', orgUnitId: '', password: '' });
  }

  return (
    <div className="space-y-5">
      <header data-screen="admin" className="atlas-header hero-ledger relative overflow-hidden rounded-2xl border border-brand-dark/30 px-6 py-6 text-paper shadow-[0_18px_38px_rgba(35,71,53,.15)] sm:px-8 sm:py-7">
        <div aria-hidden="true" className="signal-field" />
        <div className="relative flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/40 bg-white/15 px-3 py-1 text-xs font-bold tracking-wide text-white">
              <span className="h-1.5 w-1.5 rounded-full bg-[#d9dfb9]" /> KHÔNG GIAN QUẢN TRỊ
            </p>
            <h1 className="font-display text-3xl tracking-tight sm:text-4xl">Quản trị hệ thống</h1>
            <p className="mt-2 max-w-xl text-base font-medium leading-7 text-white">Quản lý tài khoản và đơn vị trên nền tảng nghiên cứu khoa học.</p>
          </div>
          <div className="rounded-xl border border-paper/20 bg-paper/[0.08] px-4 py-3">
            <p className="text-sm font-bold uppercase tracking-[.1em] text-white">Trạng thái hệ thống</p>
            <p className="mt-1.5 flex items-center gap-2 text-base font-semibold text-white"><span className="h-2 w-2 rounded-full bg-[#d9dfb9]" /> Đang hoạt động</p>
          </div>
        </div>
      </header>

      <ResearchTemplates context="admin" />
      <section aria-label="Chỉ số tổng quan" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Tổng tài khoản" value={users.data?.length} caption="Tài khoản đã tạo" icon="users" tone="blue" />
        <Metric label="Đang hoạt động" value={users.data ? activeCount : undefined} caption="Có thể truy cập hệ thống" icon="check" tone="green" />
        <Metric label="Đơn vị" value={units.data?.length} caption="Đơn vị nghiên cứu" icon="building" tone="violet" />
        <Metric label="Nhóm quyền" value={users.data ? roleCount : undefined} caption="Vai trò đang được sử dụng" icon="shield" tone="amber" />
      </section>

      <AccountPolicyPanel />

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <section className="surface-raised overflow-hidden">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
            <div><p className="text-xs font-semibold uppercase tracking-[.15em] text-brand">Danh bạ nội bộ</p><h2 className="mt-1 font-display text-2xl text-ink">Tài khoản người dùng</h2><p className="mt-1 text-sm text-muted">Quản lý quyền truy cập và đơn vị công tác.</p></div>
            <label className="relative block w-full sm:w-64">
              <span className="sr-only">Tìm tài khoản</span>
              <SearchIcon />
              <input className="input pl-10" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm tên, email, vai trò…" />
            </label>
          </div>

          {loadError ? <div className="px-6 py-12 text-center"><p className="font-medium text-rose-700">Không tải được dữ liệu quản trị.</p><p className="mt-1 text-sm text-muted">Tải lại trang hoặc kiểm tra kết nối API.</p></div> : isLoading ? <UserSkeleton /> : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[42rem] text-left text-sm">
                  <thead className="bg-ground/80 text-sm font-bold uppercase tracking-wider text-ink">
                    <tr><th className="px-5 py-3 sm:px-6">Người dùng</th><th className="px-4 py-3">Vai trò</th><th className="px-4 py-3">Đơn vị</th><th className="px-5 py-3">Trạng thái</th><th className="px-5 py-3 text-right sm:px-6">Thao tác</th></tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {filtered.map((user) => <Fragment key={user.id}><tr className="group transition-colors hover:bg-brand-soft/40">
                      <td className="px-5 py-3 sm:px-6"><div className="flex items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-brand/15 bg-ground font-display text-xs font-semibold text-brand">{initials(user.fullName)}</span><span className="min-w-0"><span className="block truncate font-semibold text-ink">{user.fullName}</span><span className="mt-0.5 block truncate text-sm text-muted">{user.email}</span></span></div></td>
                      <td className="px-4 py-3"><span className="inline-flex rounded-lg bg-ground px-2.5 py-1 text-sm font-medium text-ink">{ROLE[user.role]}</span></td>
                      <td className="px-4 py-3 text-muted">{user.orgUnitId ? unitNames.get(user.orgUnitId) ?? '—' : 'Toàn hệ thống'}</td>
                      <td className="px-5 py-3"><span className={`inline-flex items-center gap-1.5 text-sm font-semibold ${user.isActive ? 'text-ok' : 'text-muted'}`}><span className={`h-1.5 w-1.5 shrink-0 rounded-full ${user.isActive ? 'bg-ok' : 'bg-line'}`} />{user.isActive ? 'Hoạt động' : 'Đã khóa'}</span></td>
                      <td className="px-5 py-3 text-right sm:px-6"><div className="flex items-center justify-end gap-1"><button type="button" onClick={() => edit(user)} className="whitespace-nowrap rounded-lg px-2 py-1.5 text-sm font-semibold text-brand transition hover:bg-brand-soft">Sửa</button><button type="button" onClick={() => setGrantUser((current) => current?.id === user.id ? null : user)} className="whitespace-nowrap rounded-lg px-2 py-1.5 text-sm font-semibold text-brand transition hover:bg-brand-soft">Phân quyền</button><button type="button" onClick={() => setLifecycleUser((current) => current?.id === user.id ? null : user)} className="whitespace-nowrap rounded-lg px-2 py-1.5 text-sm font-semibold text-muted transition hover:bg-ground">Lịch sử</button><button type="button" disabled={toggleActive.isPending || me.data?.id === user.id} onClick={() => toggleActive.mutate(user)} title={me.data?.id === user.id ? 'Không thể tự khóa tài khoản đang đăng nhập' : undefined} className={`whitespace-nowrap rounded-lg px-2 py-1.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${user.isActive ? 'text-bad hover:bg-bad-soft' : 'text-ok hover:bg-ok-soft'}`}>{user.isActive ? 'Khóa' : 'Mở khóa'}</button></div></td>
                    </tr>{grantUser?.id === user.id && <tr><td colSpan={5} className="bg-ground/50 p-4 sm:p-6"><UserGrants user={user} units={units.data ?? []} onClose={() => setGrantUser(null)} /></td></tr>}{lifecycleUser?.id === user.id && <tr><td colSpan={5} className="bg-ground/50 p-4 sm:p-6"><UserLifecycle user={user} /></td></tr>}</Fragment>)}
                    {filtered.length === 0 && <tr><td colSpan={5} className="px-6 py-14 text-center"><div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-ground text-muted"><SearchIcon /></div><p className="mt-3 font-medium text-ink">{search ? 'Không tìm thấy tài khoản phù hợp' : 'Chưa có tài khoản nào'}</p><p className="mt-1 text-xs text-muted">Tạo tài khoản đầu tiên bằng biểu mẫu bên cạnh.</p></td></tr>}
                  </tbody>
                </table>
              </div>
              <div className="flex items-center justify-between border-t border-line px-5 py-3.5 text-xs text-muted sm:px-6"><span>Hiển thị {filtered.length} / {users.data?.length ?? 0} tài khoản</span><span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-ok" /> Dữ liệu đồng bộ</span></div>
            </>
          )}
        </section>

        <section className="surface-raised overflow-hidden xl:sticky xl:top-6">
          <div className="border-b border-line bg-ground/70 px-5 py-4">
            <p className="eyebrow">{editingUser ? 'CẬP NHẬT HỒ SƠ' : 'CẤP QUYỀN TRUY CẬP'}</p><h2 className="mt-1 font-display text-2xl text-ink">{editingUser ? 'Chỉnh sửa tài khoản' : 'Thêm tài khoản'}</h2><p className="mt-1 text-sm text-muted">{editingUser ? `Cập nhật quyền và thông tin của ${editingUser.email}.` : 'Thông tin đăng nhập ban đầu cho cán bộ.'}</p>
          </div>
          <form onSubmit={submit} className="space-y-3 p-5">
            <div><label className="label" htmlFor="new-name">Họ và tên</label><input id="new-name" className="input" autoComplete="name" required minLength={2} maxLength={120} value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} placeholder="Nguyễn Văn An" /></div>
            <div><label className="label" htmlFor="new-email">Email công vụ</label><input id="new-email" className="input" type="email" autoComplete="email" required maxLength={254} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="ten@donvi.vn" /></div>
            <div><label className="label" htmlFor="new-role">Vai trò</label><select id="new-role" className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>{ROLES.map((role) => <option key={role} value={role}>{ROLE[role]}</option>)}</select></div>
            <div><label className="label" htmlFor="new-unit">Đơn vị công tác</label><select id="new-unit" className="input" value={form.orgUnitId} onChange={(e) => setForm({ ...form, orgUnitId: e.target.value })}><option value="">Không gán đơn vị</option>{(units.data ?? []).map((unit) => <option key={unit.id} value={unit.id}>{unit.name}</option>)}</select></div>
            <div><label className="label" htmlFor="new-password">{editingUser ? 'Đặt mật khẩu mới (không bắt buộc)' : 'Mật khẩu tạm'}</label><input id="new-password" className="input" type="password" autoComplete="new-password" required={!editingUser} minLength={12} maxLength={200} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder={editingUser ? 'Để trống nếu không đổi' : 'Tối thiểu 12 ký tự'} /><p className="mt-1.5 text-sm leading-5 text-muted">{editingUser ? 'Mật khẩu mới phải có ít nhất 12 ký tự.' : 'Chia sẻ mật khẩu an toàn và hướng dẫn đổi sau lần đăng nhập đầu.'}</p></div>
            {saveUser.error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2.5 text-sm text-rose-700">{saveUser.error instanceof ApiError ? saveUser.error.message : 'Không lưu được tài khoản.'}</p>}
            {toggleActive.error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2.5 text-sm text-rose-700">Không đổi được trạng thái tài khoản.</p>}
            {notice && <p role="status" className="rounded-xl bg-ok-soft px-3 py-2.5 text-sm font-medium text-ok">{notice}</p>}
            <button className="btn-primary w-full" disabled={saveUser.isPending}>{saveUser.isPending ? 'Đang lưu…' : editingUser ? 'Lưu thay đổi' : 'Tạo tài khoản'}</button>
            {editingUser && <button type="button" className="btn-quiet w-full" onClick={cancelEdit}>Hủy chỉnh sửa</button>}
          </form>
        </section>
      </div>
    </div>
  );
}

function UserLifecycle({ user }: { user: AdminUser }) {
  const lifecycle = useQuery({ queryKey: ['account-lifecycle', user.id], queryFn: () => api<{ id: string; action: string; reason: string | null; fromValue: string | null; toValue: string | null; createdAt: string }[]>(`/users/${user.id}/lifecycle`) });
  return <section className="surface-raised p-4"><p className="eyebrow">LỊCH SỬ TÀI KHOẢN</p><h3 className="mt-1 font-display text-lg text-ink">{user.fullName}</h3>
    {lifecycle.isLoading && <p className="mt-3 text-sm text-muted">Đang tải lịch sử…</p>}
    {lifecycle.error && <p className="mt-3 text-sm text-bad">Không tải được lịch sử.</p>}
    <div className="mt-3 max-h-56 space-y-2 overflow-y-auto">{lifecycle.data?.map((event) => <article key={event.id} className="rounded-lg border border-line bg-paper p-3"><p className="text-sm font-bold text-ink">{event.action}</p><p className="mt-1 text-xs text-muted">{fmtDate(event.createdAt)}{event.reason ? ` · ${event.reason}` : ''}</p>{event.fromValue || event.toValue ? <p className="mt-1 break-all text-xs text-muted">{[event.fromValue, event.toValue].filter(Boolean).join(' → ')}</p> : null}</article>)}</div>
  </section>;
}

function AccountPolicyPanel() {
  const qc = useQueryClient();
  const policy = useQuery({ queryKey: ['account-policy'], queryFn: () => api<any>('/system/account-policy') });
  const [draft, setDraft] = useState<Record<string, number | boolean | null>>({});
  const save = useMutation({
    mutationFn: () => patch('/system/account-policy', draft),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['account-policy'] }),
  });
  const value = policy.data ? { ...policy.data, ...draft } : draft;
  return <section className="surface-raised p-5">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="eyebrow">CHÍNH SÁCH TÀI KHOẢN</p><h2 className="mt-1 font-display text-xl text-ink">OTP, mật khẩu và MFA mạnh</h2></div>{policy.isLoading && <span className="text-sm text-muted">Đang tải…</span>}</div>
    {policy.data && <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
      <label className="text-sm font-semibold text-ink">OTP hết hạn (giây)<input className="input mt-1" type="number" min="60" max="3600" value={Number(value.otpTtlSeconds)} onChange={(e) => setDraft({ ...draft, otpTtlSeconds: Number(e.target.value) })} /></label>
      <label className="text-sm font-semibold text-ink">Chờ gửi lại (giây)<input className="input mt-1" type="number" min="15" max="3600" value={Number(value.otpResendSeconds)} onChange={(e) => setDraft({ ...draft, otpResendSeconds: Number(e.target.value) })} /></label>
      <label className="text-sm font-semibold text-ink">Tối thiểu ký tự mật khẩu<input className="input mt-1" type="number" min="8" max="128" value={Number(value.passwordMinLength)} onChange={(e) => setDraft({ ...draft, passwordMinLength: Number(e.target.value) })} /></label>
      <label className="text-sm font-semibold text-ink">Hết hạn mật khẩu khởi tạo (giây)<input className="input mt-1" type="number" min="60" placeholder="Không giới hạn" value={value.initialPasswordTtlSeconds == null ? '' : Number(value.initialPasswordTtlSeconds)} onChange={(e) => setDraft({ ...draft, initialPasswordTtlSeconds: e.target.value ? Number(e.target.value) : null })} /></label>
      <label className="flex items-center gap-2 text-sm font-semibold text-ink"><input type="checkbox" checked={Boolean(value.strongMfaRequired)} onChange={(e) => setDraft({ ...draft, strongMfaRequired: e.target.checked })} />Bắt buộc MFA mạnh cho vai trò đặc quyền</label>
      <label className="flex items-center gap-2 text-sm font-semibold text-ink"><input type="checkbox" checked={Boolean(value.emailNotificationsEnabled)} onChange={(e) => setDraft({ ...draft, emailNotificationsEnabled: e.target.checked })} />Gửi email thông báo nghiệp vụ</label>
    </div>}
    {policy.error && <p className="mt-3 text-sm text-bad">Không tải được chính sách tài khoản.</p>}
    <button className="btn-primary mt-4" disabled={save.isPending || !policy.data} onClick={() => save.mutate()}>{save.isPending ? 'Đang lưu…' : 'Lưu chính sách'}</button>
    {save.error && <p className="mt-2 text-sm text-bad">{save.error instanceof ApiError ? save.error.message : 'Không lưu được chính sách.'}</p>}
  </section>;
}

function Metric({ label, value, caption, icon, tone }: { label: string; value?: number; caption: string; icon: string; tone: 'blue' | 'green' | 'violet' | 'amber' }) {
  const tones = { blue: 'bg-brand-soft text-brand ring-brand/15', green: 'bg-ok-soft text-ok ring-ok/15', violet: 'bg-paper text-brand-dark ring-line', amber: 'bg-warn-soft text-warn ring-warn/15' };
  return <article className="surface-raised group px-4 py-4 transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_15px_36px_rgba(28,48,40,.09)]"><div className="flex items-start justify-between gap-3"><div><p className="text-sm font-medium text-muted">{label}</p><p className={`num mt-2 font-display text-3xl font-bold ${{blue:"text-sky-800",green:"text-emerald-800",violet:"text-violet-800",amber:"text-amber-800"}[tone]}`}>{value ?? <span className="inline-block h-8 w-12 animate-pulse rounded-lg bg-ground align-middle" />}</p></div><span className={`grid h-10 w-10 place-items-center rounded-xl ring-1 ${tones[tone]}`}><MetricIcon name={icon} /></span></div><p className="mt-2 text-sm text-muted">{caption}</p></article>;
}

type UserGrant = { id: string; permission: string; scopeType: string; scopeId: string | null; validFrom: string; validUntil: string | null; revokedAt: string | null };
const SYSTEM_PERMISSIONS = ['user.manage', 'orgunit.read'];
const SCOPE_TYPES = ['HOSPITAL', 'UNIT', 'PROJECT', 'CLASS', 'ORG', 'SELF'] as const;

const PERMISSION_LABELS: Record<string, string> = {
  'project.create': 'Tạo đề tài',
  'project.read_all': 'Xem tất cả đề tài trong phạm vi',
  'project.review': 'Tiếp nhận và thẩm định đề tài',
  'project.approve': 'Phê duyệt đề tài',
  'project.manage': 'Quản lý vòng đời đề tài',
  'research.plan.manage': 'Quản lý kế hoạch NCKH',
  'research.plan.approve': 'Phê duyệt kế hoạch NCKH',
  'research.council.manage': 'Quản lý hội đồng nghiên cứu',
  'research.ethics.manage': 'Quản lý thẩm định đạo đức',
  'research.acceptance.manage': 'Quản lý nghiệm thu',
  'research.application.manage': 'Quản lý báo cáo ứng dụng',
  'research.budget.manage': 'Quản lý kinh phí nghiên cứu',
  'training.program.manage': 'Quản lý chương trình đào tạo',
  'training.class.manage': 'Quản lý lớp đào tạo',
  'training.account_request.review': 'Xét duyệt yêu cầu tài khoản học viên',
  'training.enrollment.review': 'Tiếp nhận đăng ký đào tạo',
  'training.attendance.manage': 'Quản lý điểm danh',
  'training.evaluation.manage': 'Quản lý đánh giá đào tạo',
  'training.certificate.issue': 'Cấp chứng nhận đào tạo',
  'training.outbound.manage': 'Quản lý cán bộ đi học',
  'training.outbound.review': 'Thẩm định cán bộ đi học',
  'outreach.directory.manage': 'Quản lý danh mục địa phương',
  'outreach.demand.submit': 'Gửi nhu cầu chỉ đạo tuyến',
  'outreach.program.manage': 'Quản lý chương trình chỉ đạo tuyến',
  'outreach.registration.manage': 'Quản lý đăng ký tập huấn',
  'outreach.attendance.manage': 'Quản lý điểm danh tập huấn',
  'outreach.evaluation.manage': 'Quản lý đánh giá tập huấn',
  'outreach.certificate.issue': 'Cấp chứng nhận tập huấn',
  'submission.receive': 'Tiếp nhận hồ sơ',
  'decision.manage': 'Quản lý văn bản quyết định',
  'decision.sign': 'Ký văn bản',
  'publication.manage': 'Phát hành văn bản',
  'file.upload': 'Tải tệp lên',
  'file.download': 'Tải tệp xuống',
  'report.view': 'Xem báo cáo',
  'report.export': 'Xuất báo cáo',
};

const permissionLabel = (permission: string) => PERMISSION_LABELS[permission] ?? permission;
const scopeLabel = (scope: string) => ({
  HOSPITAL: 'Toàn viện',
  UNIT: 'Đơn vị',
  PROJECT: 'Đề tài',
  CLASS: 'Lớp',
  ORG: 'Cơ quan',
  SELF: 'Tài khoản cá nhân',
}[scope] ?? scope);

function UserGrants({ user, units, onClose }: { user: AdminUser; units: OrgUnit[]; onClose: () => void }) {
  const qc = useQueryClient();
  const [permission, setPermission] = useState(user.role === 'ADMIN_TECH' ? 'user.manage' : 'project.create');
  const [scopeType, setScopeType] = useState<(typeof SCOPE_TYPES)[number]>('UNIT');
  const [scopeId, setScopeId] = useState(user.orgUnitId ?? '');
  const [validUntil, setValidUntil] = useState('');
  const [message, setMessage] = useState('');
  const grants = useQuery({ queryKey: ['user-grants', user.id], queryFn: () => api<UserGrant[]>(`/users/${user.id}/grants`) });
  const catalog = useQuery({ queryKey: ['permission-catalog'], queryFn: () => api<string[]>('/permission-catalog') });
  const permissions = (catalog.data ?? []).filter((p) => user.role === 'ADMIN_TECH' ? SYSTEM_PERMISSIONS.includes(p) : !SYSTEM_PERMISSIONS.includes(p));
  const needsId = ['UNIT', 'PROJECT', 'CLASS', 'ORG'].includes(scopeType);
  const create = useMutation({
    mutationFn: () => post<UserGrant>(`/users/${user.id}/grants`, {
      permission, scopeType, ...(needsId ? { scopeId } : {}),
      ...(validUntil ? { validUntil: new Date(validUntil).toISOString() } : {}),
    }),
    onSuccess: async () => { setMessage('Đã cấp quyền theo phạm vi.'); setValidUntil(''); setScopeId(user.orgUnitId ?? ''); await qc.invalidateQueries({ queryKey: ['user-grants', user.id] }); },
    onError: (error) => setMessage(error instanceof ApiError ? error.message : 'Không cấp được quyền.'),
  });
  const revoke = useMutation({
    mutationFn: (grantId: string) => post(`/users/${user.id}/grants/${grantId}/revoke`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['user-grants', user.id] }),
  });

  return <div className="surface-raised grid gap-5 p-5 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,.75fr)]">
    <section>
      <div className="flex items-start justify-between gap-3"><div><p className="eyebrow">RBAC / ABAC</p><h3 className="mt-1 font-display text-xl">Quyền của {user.fullName}</h3><p className="mt-1 text-xs text-muted">Quyền có phạm vi và thời hạn; thu hồi có lưu lịch sử.</p></div><button type="button" className="btn-quiet" onClick={onClose}>Đóng</button></div>
      <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); setMessage(''); create.mutate(); }}>
        <label className="label">Quyền nghiệp vụ<select className="input mt-1" value={permission} onChange={(e) => {
          const nextPermission = e.target.value;
          setPermission(nextPermission);
          if (nextPermission === 'research.plan.manage' || nextPermission === 'research.plan.approve') {
            setScopeType('HOSPITAL');
            setScopeId('');
          }
        }}>{permissions.map((p) => <option key={p} value={p}>{permissionLabel(p)}</option>)}</select></label>
        <label className="label">Phạm vi<select className="input mt-1" value={scopeType} onChange={(e) => { setScopeType(e.target.value as (typeof SCOPE_TYPES)[number]); setScopeId(''); }}>{SCOPE_TYPES.map((scope) => <option key={scope} value={scope}>{scope === 'HOSPITAL' ? 'Toàn viện' : scope === 'UNIT' ? 'Đơn vị' : scope === 'PROJECT' ? 'Đề tài' : scope === 'CLASS' ? 'Lớp' : scope === 'ORG' ? 'Cơ quan' : 'Tự thân'}</option>)}</select></label>
        {needsId && <label className="label sm:col-span-2">Đối tượng trong phạm vi{scopeType === 'UNIT' ? <select className="input mt-1" required value={scopeId} onChange={(e) => setScopeId(e.target.value)}><option value="">Chọn đơn vị</option>{units.map((unit) => <option key={unit.id} value={unit.id}>{unit.name}</option>)}</select> : <input className="input mt-1 text-sm" required value={scopeId} onChange={(e) => setScopeId(e.target.value)} placeholder="UUID của đề tài / lớp / cơ quan" />}</label>}
        <label className="label">Có hiệu lực đến (không bắt buộc)<input className="input mt-1" type="datetime-local" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} /></label>
        <div className="flex items-end"><button className="btn-primary" disabled={create.isPending || (needsId && !scopeId)}>{create.isPending ? 'Đang cấp…' : 'Cấp quyền'}</button></div>
      </form>
      {message && <p role="status" className="mt-3 text-sm text-brand-dark">{message}</p>}
      {create.error && <p role="alert" className="mt-2 text-sm text-bad">{(create.error as ApiError).message}</p>}
    </section>
    <section className="border-t border-line pt-4 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
      <h4 className="text-sm font-semibold">Danh sách cấp quyền</h4>
      {grants.isLoading ? <p className="mt-3 text-sm text-muted">Đang tải…</p> : <ul className="mt-3 space-y-2">
        {(grants.data ?? []).map((grant) => <li key={grant.id} className="flex items-start justify-between gap-2 rounded-lg bg-ground p-3">
          <div className="min-w-0"><p className="text-sm font-bold text-ink">{permissionLabel(grant.permission)}</p><p className="mt-1 text-xs font-medium text-muted">{scopeLabel(grant.scopeType)}{grant.scopeId ? ` · ${grant.scopeId}` : ''} · từ {new Date(grant.validFrom).toLocaleDateString('vi-VN')}{grant.validUntil ? ` đến ${new Date(grant.validUntil).toLocaleDateString('vi-VN')}` : ''}</p><p className={`mt-1 text-xs font-semibold ${grant.revokedAt ? 'text-muted' : 'text-ok'}`}>{grant.revokedAt ? 'Đã thu hồi' : 'Đang cấp'}</p></div>
          {!grant.revokedAt && <button type="button" className="shrink-0 rounded-md px-2 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50" disabled={revoke.isPending} onClick={() => revoke.mutate(grant.id)}>Thu hồi</button>}
        </li>)}
        {grants.data?.length === 0 && <li className="text-sm text-muted">Chưa có quyền bổ sung.</li>}
      </ul>}
    </section>
  </div>;
}

function UserSkeleton() { return <div className="space-y-4 p-6">{[1, 2, 3, 4].map((item) => <div key={item} className="flex animate-pulse items-center gap-3"><span className="h-10 w-10 rounded-xl bg-ground" /><span className="space-y-2"><span className="block h-3 w-40 rounded bg-ground" /><span className="block h-2.5 w-28 rounded bg-ground" /></span></div>)}</div>; }
function initials(name: string) { return name.split(/\s+/).filter(Boolean).slice(-2).map((part) => part[0]).join('').toLocaleUpperCase('vi'); }
function SearchIcon() { return <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><circle cx="10.8" cy="10.8" r="6.8"/><path strokeLinecap="round" d="m16 16 4.5 4.5"/></svg>; }
function MetricIcon({ name }: { name: string }) {
  const common = 'h-5 w-5';
  if (name === 'users') return <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden><circle cx="9" cy="8" r="3.5"/><path strokeLinecap="round" strokeLinejoin="round" d="M2.5 20v-1.5A4.5 4.5 0 0 1 7 14h4a4.5 4.5 0 0 1 4.5 4.5V20M16 4.8a3.5 3.5 0 0 1 0 6.6m2 2.8a4.5 4.5 0 0 1 3.5 4.4V20"/></svg>;
  if (name === 'check') return <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><path strokeLinecap="round" strokeLinejoin="round" d="m5 12.5 4.5 4.5L19.5 7"/><circle cx="12" cy="12" r="9.5"/></svg>;
  if (name === 'building') return <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden><path strokeLinecap="round" strokeLinejoin="round" d="M4 21V5l8-2 8 2v16M2 21h20M8 8h.01M12 8h.01M16 8h.01M8 12h.01M12 12h.01M16 12h.01M10 21v-4h4v4"/></svg>;
  return <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden><path strokeLinecap="round" strokeLinejoin="round" d="M12 3 4 6v5c0 5 3.4 8.5 8 10 4.6-1.5 8-5 8-10V6zm-3 9 2 2 4-4"/></svg>;
}
