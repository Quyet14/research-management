import { ProjectStatus } from '@prisma/client';
import { ActorContext, Action, TRANSITIONS, actorAllowed, allowedActions, canPerform } from '../src/modules/projects/workflow';
import { ActionDto } from '../src/modules/projects/projects.dto';

const pi: ActorContext = { role: 'STAFF', isPI: true };
const officer: ActorContext = { role: 'OFFICER_NCKH', isPI: false };
const manager: ActorContext = { role: 'MANAGER', isPI: false };
const admin: ActorContext = { role: 'ADMIN_TECH', isPI: false };
const stranger: ActorContext = { role: 'STAFF', isPI: false };

describe('workflow', () => {
  it('nhận được các action submit_acceptance và review_acceptance trong DTO API', () => {
    expect(ActionDto.safeParse({ action: 'submit_acceptance', expectedVersion: 13 }).success).toBe(true);
    expect(ActionDto.safeParse({ action: 'review_acceptance', expectedVersion: 13 }).success).toBe(true);
  });
  it('chủ nhiệm nộp được từ DRAFT và RETURNED, không nộp được khi đã SUBMITTED', () => {
    expect(canPerform('submit', 'DRAFT', pi)).toBe(true);
    expect(canPerform('submit', 'RETURNED', pi)).toBe(true);
    expect(canPerform('submit', 'SUBMITTED', pi)).toBe(false);
  });

  it('người không phải chủ nhiệm không nộp/rút được', () => {
    expect(canPerform('submit', 'DRAFT', stranger)).toBe(false);
    expect(canPerform('withdraw', 'DRAFT', officer)).toBe(false);
  });

  it('chỉ MANAGER phê duyệt; cán bộ NCKH không tự phê duyệt', () => {
    expect(canPerform('approve', 'LIST_APPROVED', manager)).toBe(true);
    expect(canPerform('approve', 'LIST_APPROVED', officer)).toBe(false);
  });

  it('ADMIN_TECH không có thao tác nghiệp vụ nào ở bất kỳ trạng thái nào', () => {
    const all = Object.keys(TRANSITIONS) as Action[];
    const statuses: ProjectStatus[] = ['DRAFT', 'SUBMITTED', 'RETURNED', 'LIST_APPROVED', 'APPROVED', 'IN_PROGRESS'];
    for (const s of statuses) for (const a of all) expect(canPerform(a, s, admin)).toBe(false);
  });

  it('trạng thái kết thúc không có hành động nào', () => {
    for (const s of ['REJECTED', 'WITHDRAWN', 'ACCEPTED', 'NOT_ACCEPTED'] as ProjectStatus[]) {
      expect(allowedActions(s, pi)).toEqual([]);
      expect(allowedActions(s, officer)).toEqual([]);
      expect(allowedActions(s, manager)).toEqual([]);
    }
  });

  it('mọi transition đều dẫn tới trạng thái khác trạng thái nguồn', () => {
    for (const t of Object.values(TRANSITIONS)) expect(t.from).not.toContain(t.to);
  });

  it('hành động cần lý do/xếp loại khai báo đúng', () => {
    expect(TRANSITIONS.return.requires).toContain('reason');
    expect(TRANSITIONS.reject.requires).toContain('reason');
    expect(TRANSITIONS.accept.requires).toContain('rating');
  });

  it('actorAllowed độc lập với trạng thái (để trả 403 trước 409)', () => {
    expect(actorAllowed('approve', manager)).toBe(true);
    expect(actorAllowed('approve', pi)).toBe(false);
  });
});
