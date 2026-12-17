import { z } from 'zod';

export const ApplicationReportDto = z.object({
  product: z.string().trim().min(1).max(500),
  site: z.string().trim().min(1).max(300),
  appliedOn: z.string().date(),
  impact: z.string().trim().min(1).max(5000),
  fileId: z.string().uuid(),
  expectedVersion: z.number().int().positive(),
});
export type ApplicationReportDto = z.infer<typeof ApplicationReportDto>;

export const ProjectChangeType = z.enum([
  'MEMBERS_ROLES',
  'OBJECTIVES_METHOD_TASKS',
  'TIMELINE_MILESTONES',
  'BUDGET_OUTPUTS',
  'LOCATION_UNIT',
  'ETHICS',
  'RESULT_DECISION_IMPACT',
]);

export const CreateProjectDto = z.object({
  title: z.string().trim().min(5, 'Tên đề tài tối thiểu 5 ký tự').max(300),
  summary: z.string().trim().min(10, 'Tóm tắt tối thiểu 10 ký tự').max(5000),
  field: z.string().trim().max(120).optional(),
  budget: z.coerce.number().nonnegative().max(1e12).optional(),
  orgUnitId: z.string().uuid(),
  researchPlanId: z.string().uuid().optional(),
});
export type CreateProjectDto = z.infer<typeof CreateProjectDto>;

export const ChangeFields = CreateProjectDto.pick({ title: true, summary: true }).extend({
  field: z.string().trim().min(1).max(120).nullable().optional(),
  budget: z.string().regex(/^\d{1,16}(\.\d{1,2})?$/).nullable().optional(),
});
export const ProjectChangeDto = ChangeFields.extend({
  changeTypes: z.array(ProjectChangeType).min(1).max(10),
  memberEmails: z.array(z.object({ email: z.string().trim().email(), role: z.enum(['PI','MEMBER']) })).min(1).max(100).optional(),
  members: z.array(z.object({
    userId: z.string().uuid(), role: z.enum(['PI', 'MEMBER']),
  })).max(100).optional(),
  objectives: z.string().trim().max(10000).optional(),
  methodology: z.string().trim().max(10000).optional(),
  tasks: z.string().trim().max(10000).optional(),
  milestones: z.array(z.object({ name: z.string().trim().min(1).max(300), dueDate: z.string().date() })).max(100).optional(),
  outputs: z.array(z.string().trim().min(1).max(500)).max(100).optional(),
  location: z.string().trim().max(300).nullable().optional(),
  orgUnitId: z.string().uuid().nullable().optional(),
  ethicsDetails: z.string().trim().max(5000).optional(),
  impactDetails: z.string().trim().max(5000).optional(),
  ethicsImpact: z.boolean().default(false),
  reason: z.string().trim().min(3).max(2000),
  fileId: z.string().uuid(),
  expectedVersion: z.number().int().positive(),
});
export type ProjectChangeDto = z.infer<typeof ProjectChangeDto>;
export const ChangeEthicsDto = z.object({
  cleared: z.boolean(), decisionNo: z.string().trim().min(1).max(100),
  decisionDate: z.string().date(), fileId: z.string().uuid(), expectedVersion: z.number().int().positive(),
});
export type ChangeEthicsDto = z.infer<typeof ChangeEthicsDto>;
export const ChangeDecisionDto = z.object({
  approve: z.boolean(), decision: z.string().trim().min(3).max(500),
  expectedVersion: z.number().int().positive(),
});
export type ChangeDecisionDto = z.infer<typeof ChangeDecisionDto>;

export const UpdateProjectDto = CreateProjectDto.partial().omit({ orgUnitId: true, researchPlanId: true }).extend({
  expectedVersion: z.number().int().positive(),
});
export type UpdateProjectDto = z.infer<typeof UpdateProjectDto>;

export const ExpectedVersionDto = z.object({
  expectedVersion: z.number().int().positive(),
});
export type ExpectedVersionDto = z.infer<typeof ExpectedVersionDto>;

export const ActionDto = z.object({
  action: z.enum([
    'submit', 'withdraw', 'return', 'reject', 'approve_list', 'approve', 'start',
    'submit_acceptance', 'review_acceptance', 'accept', 'not_accept',
  ]),
  researchPlanId: z.string().uuid().optional(),
  expectedVersion: z.number().int().positive(),
  reason: z.string().trim().min(3).max(2000).optional(),
  rating: z.enum(['AVERAGE', 'GOOD', 'VERY_GOOD', 'EXCELLENT']).optional(),
  assessment: z.object({
    criteriaVersion: z.string().trim().min(1).max(200),
    score: z.number().finite().min(0).max(10),
    adjustmentReason: z.string().trim().min(3).max(2000).optional(),
  }).optional(),
  returnItems: z.array(z.object({
    fieldPath: z.string().trim().min(1).max(200),
    message: z.string().trim().min(3).max(1000),
  })).min(1).max(50).optional(),
});
export type ActionDto = z.infer<typeof ActionDto>;

const proposalText = z.string().trim().min(3).max(10000);
export const ResearchProposalDto = z.object({
  expectedVersion: z.number().int().positive(),
  objectives: proposalText, background: proposalText, methodology: proposalText,
  tasks: proposalText, schedule: proposalText, outputs: proposalText, estimate: proposalText,
  fileIds: z.array(z.string().uuid()).max(30).default([]),
});
export type ResearchProposalDto = z.infer<typeof ResearchProposalDto>;

export const AcceptanceSubmissionDto = z.object({
  checklist: z.array(z.object({ label: z.string().trim().min(1).max(150), fileId: z.string().uuid() })).max(30).default([]),
  expectedVersion: z.number().int().positive(),
  finalReport: proposalText.optional(),
  outputs: proposalText.optional(),
  fileIds: z.array(z.string().uuid()).min(1).max(30),
});
export type AcceptanceSubmissionDto = z.infer<typeof AcceptanceSubmissionDto>;
export const AcceptanceReviewDto = z.discriminatedUnion('action', [
  z.object({ action: z.literal('receive'), expectedVersion: z.number().int().positive() }),
  z.object({ action: z.literal('return'), expectedVersion: z.number().int().positive(), reason: z.string().trim().min(3).max(2000) }),
]);
export type AcceptanceReviewDto = z.infer<typeof AcceptanceReviewDto>;

export const EthicsDto = z.object({
  expectedVersion: z.number().int().positive(),
  status: z.enum(['REQUIRED', 'CLEARED', 'EXEMPT', 'NOT_CLEARED']),
  dossierCode: z.string().trim().max(100).optional(),
  decisionNo: z.string().trim().max(100).optional(),
  decisionDate: z.string().datetime().optional(),
  notes: z.string().trim().min(3).max(3000),
}).superRefine((row, ctx) => {
  if (['CLEARED', 'NOT_CLEARED'].includes(row.status) && (!row.dossierCode || !row.decisionNo || !row.decisionDate)) {
    ctx.addIssue({ code: 'custom', path: ['decisionNo'], message: 'Cần mã hồ sơ, số và ngày quyết định' });
  }
});
export type EthicsDto = z.infer<typeof EthicsDto>;

export const ListQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(['DRAFT','SUBMITTED','RETURNED','REJECTED','WITHDRAWN','LIST_APPROVED','APPROVED','IN_PROGRESS','ACCEPTED','RECOGNIZED','ARCHIVED','NOT_ACCEPTED']).optional(),
  q: z.string().trim().max(100).optional(),
  year: z.coerce.number().int().min(2000).max(9998).optional(),
  field: z.string().trim().max(120).optional(),
  pi: z.string().trim().max(120).optional(),
  rating: z.enum(['AVERAGE','GOOD','VERY_GOOD','EXCELLENT']).optional(),
});
export type ListQuery = z.infer<typeof ListQuery>;

export const AddMemberDto = z.object({ email: z.string().email().max(254), expectedVersion: z.number().int().positive() });
export type AddMemberDto = z.infer<typeof AddMemberDto>;

export const ProgressReportDto = z.object({
  fileId: z.string().uuid().optional(),
  period: z.string().trim().min(1).max(80),
  percentComplete: z.number().int().min(0).max(100),
  achievements: z.string().trim().min(10).max(10000),
  issues: z.string().trim().max(10000).optional(),
  nextPeriodPlan: z.string().trim().min(10).max(10000),
});
export type ProgressReportDto = z.infer<typeof ProgressReportDto>;
