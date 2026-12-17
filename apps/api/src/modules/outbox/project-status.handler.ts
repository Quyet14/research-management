import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

export interface ProjectStatusChanged {
  projectId: string; code: string; title: string; action: string;
  from: string; to: string; actorId: string; reason: string | null;
}

const COPY: Record<string, string> = {
  SUBMITTED: 'Có hồ sơ mới cần xem xét',
  RETURNED: 'Hồ sơ được trả để bổ sung',
  REJECTED: 'Hồ sơ bị từ chối',
  WITHDRAWN: 'Hồ sơ đã được rút',
  LIST_APPROVED: 'Hồ sơ đã được duyệt vào danh mục, chờ phê duyệt',
  APPROVED: 'Đề tài đã được phê duyệt',
  IN_PROGRESS: 'Đề tài bắt đầu thực hiện',
  ACCEPTED: 'Đề tài nghiệm thu đạt',
  NOT_ACCEPTED: 'Đề tài nghiệm thu không đạt',
};

@Injectable()
export class ProjectStatusHandler {
  /** Idempotent theo outbox id nhờ transaction ở OutboxProcessor: xử lý lại không tạo thông báo trùng. */
  async handle(e: ProjectStatusChanged, tx: Prisma.TransactionClient) {
    const members = await tx.projectMember.findMany({ where: { projectId: e.projectId }, select: { userId: true } });
    const ids = new Set(members.map((m) => m.userId));

    if (e.to === 'SUBMITTED') {
      (await tx.user.findMany({ where: { role: 'OFFICER_NCKH', isActive: true }, select: { id: true } })).forEach((u) => ids.add(u.id));
      // người nộp không cần tự nhận thông báo
    }
    if (e.to === 'LIST_APPROVED') {
      (await tx.user.findMany({ where: { role: 'MANAGER', isActive: true }, select: { id: true } })).forEach((u) => ids.add(u.id));
    }
    ids.delete(e.actorId);
    if (ids.size === 0) return;

    const body = e.reason ? `${e.title}. Lý do: ${e.reason}` : e.title;
    await tx.notification.createMany({
      data: [...ids].map((userId) => ({
        userId,
        title: `${e.code}: ${COPY[e.to] ?? e.to}`,
        body,
        link: `/projects/${e.projectId}`,
      })),
    });
  }
}
