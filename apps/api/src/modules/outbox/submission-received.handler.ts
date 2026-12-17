import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

export interface SubmissionReceived {
  submissionId: string;
  projectId: string;
  receiptCode: string;
  actorId: string;
}

@Injectable()
export class SubmissionReceivedHandler {
  async handle(event: SubmissionReceived, tx: Prisma.TransactionClient) {
    const project = await tx.researchProject.findUnique({ where: { id: event.projectId }, select: { code: true, title: true } });
    if (!project) throw new Error(`Project ${event.projectId} for submission ${event.submissionId} no longer exists`);
    const members = await tx.projectMember.findMany({ where: { projectId: event.projectId }, select: { userId: true } });
    const recipients = members.map((member) => member.userId).filter((id) => id !== event.actorId);
    if (recipients.length === 0) return;
    await tx.notification.createMany({
      data: recipients.map((userId) => ({
        userId,
        title: `${project.code}: Đã tiếp nhận hồ sơ`,
        body: `${project.title} · Biên nhận ${event.receiptCode}`,
        link: `/projects/${event.projectId}`,
      })),
    });
  }
}
