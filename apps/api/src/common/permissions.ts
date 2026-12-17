import { Role } from '@prisma/client';

// Role defaults are intentionally limited. Additional authority is explicit, scoped and time-bound.
export const PERMISSION_CODES = [
  'project.create', 'project.read_all', 'project.review', 'project.approve', 'project.manage',
  'user.manage', 'orgunit.read',
  'research.plan.manage', 'research.plan.approve', 'research.council.manage', 'research.ethics.manage', 'research.acceptance.manage',
  'research.application.manage', 'research.budget.manage',
  'training.program.manage', 'training.class.manage', 'training.account_request.review',
  'training.enrollment.review', 'training.attendance.manage', 'training.evaluation.manage',
  'training.certificate.issue', 'training.outbound.manage', 'training.outbound.review',
  'outreach.directory.manage', 'outreach.demand.submit', 'outreach.program.manage', 'outreach.registration.manage', 'outreach.attendance.manage',
  'outreach.evaluation.manage', 'outreach.certificate.issue', 'outreach.budget.manage', 'outreach.budget.reconcile',
  'submission.receive', 'decision.manage', 'decision.sign', 'publication.manage',
  'file.upload', 'file.download', 'report.view', 'report.export',
] as const;
export type Permission = typeof PERMISSION_CODES[number];

export interface ActiveGrant { permission: string; scopeType: string; scopeId: string | null }

const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  // ADMIN_TECH is not assigned business-data permissions by default.
  ADMIN_TECH: ['user.manage', 'orgunit.read'],
  MANAGER: ['project.create', 'project.read_all', 'project.approve', 'orgunit.read'],
  OFFICER_NCKH: ['project.create', 'project.read_all', 'project.review', 'project.manage', 'orgunit.read'],
  UNIT_HEAD: ['project.create', 'orgunit.read'],
  STAFF: ['project.create', 'orgunit.read'],
  LEARNER: [],
};

export const can = (role: Role, permission: Permission, grants: readonly ActiveGrant[] = []): boolean =>
  ROLE_PERMISSIONS[role].includes(permission) || grants.some((grant) => grant.permission === permission);
