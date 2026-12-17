import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

export interface TrainingEnrollmentChanged {
  enrollmentId: string;
  submissionId?: string;
  actorId: string;
  status: string;
  receiptCode?: string;
}

const LABEL: Record<string, string> = {
  SUBMITTED: 'Có đăng ký đào tạo mới cần tiếp nhận',
  RECEIVED: 'Đã tiếp nhận hồ sơ đăng ký',
  RETURNED: 'Hồ sơ đăng ký cần bổ sung',
  REJECTED: 'Hồ sơ đăng ký không được chấp thuận',
  APPROVED: 'Đăng ký đào tạo đã được phê duyệt',
  ENROLLED: 'Bạn đã được ghi danh vào lớp',
  IN_TRAINING: 'Lớp học đã bắt đầu',
  EVALUATION: 'Đang chờ đánh giá kết quả đào tạo',
  COMPLETED: 'Đã có kết quả hoàn thành chương trình',
  NOT_COMPLETED: 'Đã có kết quả đào tạo',
  CERTIFIED: 'Chứng nhận đào tạo đã được cấp',
  WITHDRAWN: 'Đăng ký đào tạo đã được rút',
};

@Injectable()
export class TrainingEnrollmentHandler {
  async handle(event: TrainingEnrollmentChanged, tx: Prisma.TransactionClient) {
    const enrollment = await tx.trainingEnrollment.findUnique({ where: { id: event.enrollmentId }, include: { program: { select: { code: true, title: true, orgUnitId: true } }, class: { select: { code: true } } } });
    if (!enrollment) throw new Error(`Training enrollment ${event.enrollmentId} no longer exists`);
    const recipients = new Set<string>();
    if (event.status === 'SUBMITTED') {
      const grants = await tx.userPermissionGrant.findMany({
        where: {
          permission: 'training.enrollment.review', revokedAt: null, validFrom: { lte: new Date() },
          AND: [{ OR: [{ validUntil: null }, { validUntil: { gt: new Date() } }] }],
          OR: [{ scopeType: 'HOSPITAL' }, { scopeType: 'UNIT', scopeId: enrollment.program.orgUnitId }],
        },
        select: { userId: true },
      });
      grants.forEach((grant) => recipients.add(grant.userId));
    } else {
      recipients.add(enrollment.userId);
    }
    recipients.delete(event.actorId);
    if (!recipients.size) return;
    const receipt = event.receiptCode ? ` · Biên nhận ${event.receiptCode}` : '';
    const className = enrollment.class ? ` · Lớp ${enrollment.class.code}` : '';
    await tx.notification.createMany({ data: [...recipients].map((userId) => ({
      userId,
      title: `${enrollment.program.code}: ${LABEL[event.status] ?? event.status}`,
      body: `${enrollment.program.title}${className}${receipt}`,
      link: event.status === 'SUBMITTED' ? '/training' : '/training/my',
    })) });
  }
}
