import { z } from 'zod';

export const CreateLearnerAccountRequestDto = z.object({
  fullName: z.string().trim().min(2).max(200),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().min(7).max(40).optional(),
  orgName: z.string().trim().max(250).optional(),
  trainingNeed: z.string().trim().max(5000).optional(),
  privacyAcknowledged: z.literal(true),
});
export type CreateLearnerAccountRequestDto = z.infer<typeof CreateLearnerAccountRequestDto>;

export const LearnerRequestAccessDto = z.object({
  accessToken: z.string().min(32).max(100).optional(),
});
export type LearnerRequestAccessDto = z.infer<typeof LearnerRequestAccessDto>;

export const ResubmitLearnerRequestDto = LearnerRequestAccessDto.merge(
  CreateLearnerAccountRequestDto.omit({ email: true }),
).extend({ expectedVersion: z.number().int().positive() });
export type ResubmitLearnerRequestDto = z.infer<typeof ResubmitLearnerRequestDto>;

export const VerifyLearnerEmailDto = LearnerRequestAccessDto.extend({ otp: z.string().regex(/^\d{6}$/) });
export type VerifyLearnerEmailDto = z.infer<typeof VerifyLearnerEmailDto>;

export const ActivateLearnerDto = VerifyLearnerEmailDto;
export type ActivateLearnerDto = z.infer<typeof ActivateLearnerDto>;

export const ProvisionLearnerAccountDto = z.object({
  expectedVersion: z.number().int().positive(),
});
export type ProvisionLearnerAccountDto = z.infer<typeof ProvisionLearnerAccountDto>;

export const ResendLearnerEmailOtpDto = LearnerRequestAccessDto;
export type ResendLearnerEmailOtpDto = z.infer<typeof ResendLearnerEmailOtpDto>;

export const ReviewLearnerRequestDto = z.object({
  action: z.enum(['receive', 'return', 'reject', 'approve']),
  expectedVersion: z.number().int().positive(),
  reason: z.string().trim().min(3).max(2000).optional(),
}).superRefine((value, ctx) => {
  if (['return', 'reject'].includes(value.action) && !value.reason) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['reason'], message: 'Thao tác này cần có lý do' });
  }
});
export type ReviewLearnerRequestDto = z.infer<typeof ReviewLearnerRequestDto>;
