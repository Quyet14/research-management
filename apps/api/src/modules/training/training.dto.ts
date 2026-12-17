import { z } from 'zod';
import { TrainingAttendanceState, TrainingRegistrationTarget } from '@prisma/client';

export const CreateProgramDto = z.object({
  code: z.string().trim().min(2).max(40).regex(/^[A-Za-z0-9._-]+$/),
  title: z.string().trim().min(3).max(250),
  description: z.string().trim().min(10).max(10000),
  orgUnitId: z.string().uuid(),
  registrationTarget: z.nativeEnum(TrainingRegistrationTarget),
  registrationOpensAt: z.coerce.date(),
  registrationClosesAt: z.coerce.date(),
  capacity: z.number().int().positive().optional(),
  minimumAttendancePercent: z.number().int().min(0).max(100),
  passingScore: z.number().int().min(0).max(100),
}).refine((v) => v.registrationClosesAt > v.registrationOpensAt, {
  path: ['registrationClosesAt'], message: 'Thời điểm đóng đăng ký phải sau thời điểm mở',
});
export type CreateProgramDto = z.infer<typeof CreateProgramDto>;

export const CreateClassDto = z.object({
  code: z.string().trim().min(2).max(40).regex(/^[A-Za-z0-9._-]+$/),
  title: z.string().trim().min(3).max(250),
  startsAt: z.coerce.date(),
  endsAt: z.coerce.date(),
  venue: z.string().trim().max(255).optional(),
  capacity: z.number().int().positive().optional(),
}).refine((v) => v.endsAt > v.startsAt, { path: ['endsAt'], message: 'Ngày kết thúc phải sau ngày bắt đầu' });
export type CreateClassDto = z.infer<typeof CreateClassDto>;

export const EnrollDto = z.object({ programId: z.string().uuid(), classId: z.string().uuid().optional() });
export type EnrollDto = z.infer<typeof EnrollDto>;

export const EnrollmentActionDto = z.object({
  action: z.enum(['return', 'reject', 'approve', 'enroll', 'withdraw', 'start', 'finish']),
  expectedVersion: z.number().int().positive(),
  reason: z.string().trim().min(3).max(2000).optional(),
}).superRefine((value, ctx) => {
  if (['return', 'reject'].includes(value.action) && !value.reason) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['reason'], message: 'Thao tác này cần lý do' });
  }
});
export type EnrollmentActionDto = z.infer<typeof EnrollmentActionDto>;

export const CreateSessionDto = z.object({
  code: z.string().trim().min(2).max(40).regex(/^[A-Za-z0-9._-]+$/),
  topic: z.string().trim().min(3).max(250),
  startsAt: z.coerce.date(),
  endsAt: z.coerce.date(),
}).refine((v) => v.endsAt > v.startsAt, { path: ['endsAt'], message: 'Giờ kết thúc phải sau giờ bắt đầu' });
export type CreateSessionDto = z.infer<typeof CreateSessionDto>;

export const AttendanceDto = z.object({
  enrollmentId: z.string().uuid(),
  status: z.nativeEnum(TrainingAttendanceState),
});
export type AttendanceDto = z.infer<typeof AttendanceDto>;

export const EvaluationDto = z.object({
  score: z.number().int().min(0).max(100),
  comments: z.string().trim().max(5000).optional(),
});
export type EvaluationDto = z.infer<typeof EvaluationDto>;

export const TrainingCertificateActionDto = z.object({
  action: z.enum(['submit-sign', 'mock-sign', 'sign-failed', 'return', 'issue', 'publish']),
  expectedVersion: z.number().int().positive(),
  reason: z.string().trim().min(3).max(2000).optional(),
}).superRefine((value, ctx) => {
  if (value.action === 'return' && !value.reason) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['reason'], message: 'Cần nêu lý do trả văn bản' });
  }
});
export type TrainingCertificateActionDto = z.infer<typeof TrainingCertificateActionDto>;

export const ClassActionDto = z.object({
  action: z.enum(['start', 'finish', 'close']),
  expectedVersion: z.number().int().positive(),
});
export type ClassActionDto = z.infer<typeof ClassActionDto>;

export const AssignClassDto = z.object({ classId: z.string().uuid(), expectedVersion: z.number().int().positive() });
export type AssignClassDto = z.infer<typeof AssignClassDto>;

export const CreateOutboundPlanDto = z.object({
  code: z.string().trim().min(2).max(40).regex(/^[A-Za-z0-9._-]+$/),
  title: z.string().trim().min(3).max(250),
  provider: z.string().trim().min(2).max(250),
  description: z.string().trim().min(5).max(10000),
  orgUnitId: z.string().uuid(),
  startsAt: z.coerce.date(),
  endsAt: z.coerce.date(),
  budget: z.number().nonnegative().optional(),
}).refine((v) => v.endsAt >= v.startsAt, { path: ['endsAt'], message: 'Ngày kết thúc phải sau ngày bắt đầu' });
export type CreateOutboundPlanDto = z.infer<typeof CreateOutboundPlanDto>;

export const OutboundPlanActionDto = z.object({
  action: z.enum(['submit', 'approve', 'start', 'complete', 'cancel']),
  expectedVersion: z.number().int().positive(),
  reason: z.string().trim().min(3).max(2000).optional(),
});
export type OutboundPlanActionDto = z.infer<typeof OutboundPlanActionDto>;

export const CreateNomineeDto = z.object({
  fullName: z.string().trim().min(2).max(200),
  email: z.string().trim().email().max(254).optional(),
  employeeCode: z.string().trim().min(1).max(60).optional(),
  jobTitle: z.string().trim().max(200).optional(),
});
export type CreateNomineeDto = z.infer<typeof CreateNomineeDto>;

export const UpdateNomineeDto = z.object({
  action: z.enum(['approve', 'reject', 'attended', 'passed', 'failed', 'follow_up']),
  expectedVersion: z.number().int().positive(),
  result: z.string().trim().max(5000).optional(),
  followUp: z.string().trim().max(5000).optional(),
  followUpDueAt: z.coerce.date().optional(),
  reason: z.string().trim().min(3).max(2000).optional(),
});
export type UpdateNomineeDto = z.infer<typeof UpdateNomineeDto>;

export const CreateOutboundRequestDto = z.object({
  title: z.string().trim().min(3).max(250),
  provider: z.string().trim().min(2).max(250),
  description: z.string().trim().min(5).max(10000),
  startsAt: z.coerce.date(),
  endsAt: z.coerce.date(),
  budgetEstimate: z.number().nonnegative().optional(),
  evidence: z.array(z.object({ name: z.string().trim().min(1).max(255), storageKey: z.string().trim().min(1).max(255) })).max(20).optional(),
}).refine((value) => value.endsAt >= value.startsAt, { path: ['endsAt'], message: 'Ngày kết thúc phải sau ngày bắt đầu' });
export type CreateOutboundRequestDto = z.infer<typeof CreateOutboundRequestDto>;

export const OutboundRequestActionDto = z.object({
  action: z.enum(['submit', 'unit-return', 'unit-approve', 'officer-receive', 'officer-reject', 'approve', 'start', 'adjust', 'submit-result', 'complete', 'completed', 'cancel']),
  expectedVersion: z.number().int().positive(),
  reason: z.string().trim().min(3).max(2000).optional(),
  adjustment: z.string().trim().min(3).max(2000).optional(),
  result: z.string().trim().max(5000).optional(),
  followUp: z.string().trim().max(5000).optional(),
  followUpDueAt: z.coerce.date().optional(),
  evidence: z.array(z.object({ name: z.string().trim().min(1).max(255), storageKey: z.string().trim().min(1).max(255) })).max(20).optional(),
}).superRefine((value, ctx) => {
  if (['unit-return', 'officer-reject', 'cancel'].includes(value.action) && !value.reason) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['reason'], message: 'Thao tác này cần lý do' });
  }
  if (value.action === 'adjust' && !value.adjustment) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['adjustment'], message: 'Cần ghi nội dung điều chỉnh' });
  }
  if (value.action === 'submit-result' && (!value.result || !value.evidence?.length)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['result'], message: 'Báo cáo kết quả và ít nhất một minh chứng là bắt buộc' });
  }
});
export type OutboundRequestActionDto = z.infer<typeof OutboundRequestActionDto>;

export const TrainingDocumentCreateDto = z.object({
  documentType: z.enum(['ADMISSION', 'ASSIGNMENT', 'RESULT_CONFIRMATION', 'ADJUSTMENT', 'COMPLETION_CERTIFICATE']),
  title: z.string().trim().min(3).max(250),
  content: z.record(z.unknown()),
  enrollmentId: z.string().uuid().optional(),
  planId: z.string().uuid().optional(),
  requestId: z.string().uuid().optional(),
});
export type TrainingDocumentCreateDto = z.infer<typeof TrainingDocumentCreateDto>;

export const TrainingDocumentActionDto = z.object({
  action: z.enum(['submit-sign', 'sign', 'sign-failed', 'return', 'issue', 'publish']),
  expectedVersion: z.number().int().positive(),
  reason: z.string().trim().min(3).max(2000).optional(),
  recipientUserIds: z.array(z.string().uuid()).min(1).max(100).optional(),
  signedDocumentKey: z.string().trim().min(1).max(100).optional(),
  signedDocumentSha256: z.string().regex(/^[a-f0-9]{64}$/i).optional(),
}).superRefine((value, ctx) => {
  if (['return', 'sign-failed'].includes(value.action) && !value.reason) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['reason'], message: 'Thao tác này cần lý do' });
  }
  if (value.action === 'publish' && (!value.recipientUserIds || value.recipientUserIds.length === 0)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['recipientUserIds'], message: 'Cần chọn người nhận phát hành' });
  }
  if (value.action === 'sign' && (!value.signedDocumentKey || !value.signedDocumentSha256)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['signedDocumentKey'], message: 'Cần bản ký và mã băm' });
  }
});
export type TrainingDocumentActionDto = z.infer<typeof TrainingDocumentActionDto>;
