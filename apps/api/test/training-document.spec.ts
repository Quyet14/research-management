import { OutboundRequestActionDto, TrainingDocumentActionDto, TrainingDocumentCreateDto } from '../src/modules/training/training.dto';

describe('training document and outbound request validation', () => {
  it('requires a reason when returning or recording a signing failure', () => {
    expect(TrainingDocumentActionDto.safeParse({ action: 'return', expectedVersion: 1 }).success).toBe(false);
    expect(TrainingDocumentActionDto.safeParse({ action: 'sign-failed', expectedVersion: 1, reason: 'Nhà cung cấp từ chối hồ sơ ký' }).success).toBe(true);
  });

  it('requires recipient users for publication', () => {
    expect(TrainingDocumentActionDto.safeParse({ action: 'publish', expectedVersion: 1 }).success).toBe(false);
  });

  it('validates the outbound request time range and DTO shape', () => {
    expect(OutboundRequestActionDto.safeParse({ action: 'unit-return', expectedVersion: 1 }).success).toBe(false);
    expect(OutboundRequestActionDto.safeParse({ action: 'unit-return', expectedVersion: 1, reason: 'Thiếu minh chứng kinh phí' }).success).toBe(true);
  });

  it('accepts the internal document types', () => {
    for (const documentType of ['ADMISSION', 'ASSIGNMENT', 'RESULT_CONFIRMATION', 'ADJUSTMENT', 'COMPLETION_CERTIFICATE']) {
      expect(TrainingDocumentCreateDto.safeParse({
        documentType,
        title: 'Văn bản đào tạo',
        content: { school: 'Cơ sở đào tạo' },
      }).success).toBe(true);
    }
  });

  it('accepts result submission and final completion transitions', () => {
    expect(OutboundRequestActionDto.safeParse({
      action: 'submit-result',
      expectedVersion: 4,
      result: 'Hoàn thành khóa học, áp dụng quy trình mới',
      evidence: [{ name: 'Chứng chỉ', storageKey: 'training/certificate.pdf' }],
    }).success).toBe(true);
    expect(OutboundRequestActionDto.safeParse({
      action: 'completed',
      expectedVersion: 5,
      result: 'Đạt',
    }).success).toBe(true);
  });

  it('rejects result submission without evidence', () => {
    expect(OutboundRequestActionDto.safeParse({
      action: 'submit-result',
      expectedVersion: 4,
      result: 'Hoàn thành',
    }).success).toBe(false);
  });
});
