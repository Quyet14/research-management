import { ProjectStatus, Role } from '@prisma/client';
import { Permission, can } from '../../common/permissions';
import { ActiveGrant } from '../../common/permissions';

/**
 * Máy trạng thái NCKH rút gọn từ SRS 5.1. Là DỮ LIỆU, không phải if/else rải rác:
 * thêm bước = thêm một dòng + một test. UI nhận `allowedActions` từ server, không tự suy luận.
 */
export type Action =
  | 'submit' | 'withdraw' | 'return' | 'reject'
  | 'approve_list' | 'approve' | 'start' | 'submit_acceptance'
  | 'review_acceptance' | 'accept' | 'not_accept';

interface Transition {
  from: readonly ProjectStatus[];
  to: ProjectStatus;
  actor: { permission: Permission } | { member: 'PI' };
  requires?: readonly ('reason' | 'rating')[];
  label: string;
}

export const TRANSITIONS: Record<Action, Transition> = {
  submit:       { from: ['DRAFT', 'RETURNED'], to: 'SUBMITTED', actor: { member: 'PI' }, label: 'Nộp hồ sơ' },
  withdraw:     { from: ['DRAFT', 'SUBMITTED', 'RETURNED'], to: 'WITHDRAWN', actor: { member: 'PI' }, label: 'Rút hồ sơ' },
  return:       { from: ['SUBMITTED', 'LIST_APPROVED'], to: 'RETURNED', actor: { permission: 'project.review' }, requires: ['reason'], label: 'Trả bổ sung' },
  reject:       { from: ['SUBMITTED', 'LIST_APPROVED'], to: 'REJECTED', actor: { permission: 'project.review' }, requires: ['reason'], label: 'Từ chối' },
  approve_list: { from: ['SUBMITTED'], to: 'LIST_APPROVED', actor: { permission: 'project.review' }, label: 'Duyệt vào danh mục' },
  approve:      { from: ['LIST_APPROVED'], to: 'APPROVED', actor: { permission: 'project.approve' }, label: 'Phê duyệt' },
  start:        { from: ['APPROVED'], to: 'IN_PROGRESS', actor: { permission: 'project.manage' }, label: 'Bắt đầu thực hiện' },
  submit_acceptance: { from: ['IN_PROGRESS'], to: 'ACCEPTANCE_PENDING', actor: { member: 'PI' }, label: 'Nộp hồ sơ nghiệm thu' },
  review_acceptance: { from: ['ACCEPTANCE_PENDING'], to: 'ACCEPTANCE_REVIEW', actor: { permission: 'project.manage' }, label: 'Tiếp nhận hồ sơ nghiệm thu' },
  accept:       { from: ['ACCEPTANCE_REVIEW'], to: 'ACCEPTED', actor: { permission: 'project.manage' }, requires: ['rating'], label: 'Nghiệm thu đạt' },
  not_accept:   { from: ['ACCEPTANCE_REVIEW'], to: 'NOT_ACCEPTED', actor: { permission: 'project.manage' }, requires: ['reason'], label: 'Nghiệm thu không đạt' },
};

export const EDITABLE_STATUSES: readonly ProjectStatus[] = ['DRAFT', 'RETURNED'];

export interface ActorContext {
  role: Role;
  isPI: boolean;
  grants?: ActiveGrant[];
}

export function canPerform(action: Action, status: ProjectStatus, actor: ActorContext): boolean {
  const t = TRANSITIONS[action];
  if (!t.from.includes(status)) return false;
  return 'member' in t.actor ? actor.isPI : can(actor.role, t.actor.permission, actor.grants);
}

export function allowedActions(status: ProjectStatus, actor: ActorContext) {
  return (Object.keys(TRANSITIONS) as Action[])
    .filter((a) => canPerform(a, status, actor))
    .map((a) => ({ action: a, label: TRANSITIONS[a].label, requires: TRANSITIONS[a].requires ?? [] }));
}

export function actorAllowed(action: Action, actor: ActorContext): boolean {
  const t = TRANSITIONS[action];
  return 'member' in t.actor ? actor.isPI : can(actor.role, t.actor.permission, actor.grants);
}
