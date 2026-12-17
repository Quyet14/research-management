import { Rating, Role, Status } from './types';

export type Tone = 'neutral' | 'info' | 'warn' | 'ok' | 'bad';

export const STATUS: Record<Status, { label: string; tone: Tone }> = {
  DRAFT: { label: 'Nháp', tone: 'neutral' },
  SUBMITTED: { label: 'Đã nộp, chờ tiếp nhận', tone: 'warn' },
  RETURNED: { label: 'Trả bổ sung', tone: 'warn' },
  REJECTED: { label: 'Bị từ chối', tone: 'bad' },
  WITHDRAWN: { label: 'Đã rút', tone: 'neutral' },
  LIST_APPROVED: { label: 'Trong danh mục, chờ phê duyệt', tone: 'info' },
  APPROVED: { label: 'Đã phê duyệt', tone: 'info' },
  IN_PROGRESS: { label: 'Đang thực hiện', tone: 'info' },
  ACCEPTANCE_PENDING: { label: 'Chờ nộp hồ sơ nghiệm thu', tone: 'warn' },
  ACCEPTANCE_REVIEW: { label: 'Hồ sơ nghiệm thu đang thẩm định', tone: 'info' },
  ACCEPTED: { label: 'Nghiệm thu đạt', tone: 'ok' },
  RECOGNIZED: { label: 'Đã công nhận', tone: 'ok' },
  ARCHIVED: { label: 'Đã lưu trữ', tone: 'neutral' },
  NOT_ACCEPTED: { label: 'Nghiệm thu không đạt', tone: 'bad' },
  CANCELLED: { label: 'Đã hủy', tone: 'neutral' },
  TERMINATED: { label: 'Đã chấm dứt', tone: 'bad' },
};

// Đường đi chính của một đề tài. Các trạng thái rẽ nhánh (trả, từ chối, rút) hiển thị riêng.
export const RAIL: { key: Status; label: string }[] = [
  { key: 'DRAFT', label: 'Nháp' },
  { key: 'SUBMITTED', label: 'Nộp hồ sơ' },
  { key: 'LIST_APPROVED', label: 'Vào danh mục' },
  { key: 'APPROVED', label: 'Phê duyệt' },
  { key: 'IN_PROGRESS', label: 'Thực hiện' },
  { key: 'ACCEPTED', label: 'Nghiệm thu' },
];
export const railIndex = (s: Status) => RAIL.findIndex((r) => r.key === s);

export const RATING: Record<Rating, string> = { AVERAGE: 'Trung bình', GOOD: 'Khá', VERY_GOOD: 'Tốt', EXCELLENT: 'Xuất sắc' };

export const ROLE: Record<Role, string> = {
  LEARNER: 'Học viên',
  ADMIN_TECH: 'Quản trị hệ thống', MANAGER: 'Lãnh đạo', OFFICER_NCKH: 'Cán bộ phòng NCKH', UNIT_HEAD: 'Trưởng đơn vị', STAFF: 'Cán bộ',
};

export const DANGER_ACTIONS = new Set(['reject', 'withdraw', 'not_accept']);

export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
export const fmtDay = (iso: string) => new Date(iso).toLocaleDateString('vi-VN');
