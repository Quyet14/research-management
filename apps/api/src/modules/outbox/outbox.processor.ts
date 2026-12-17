import { Injectable, Logger, OnApplicationShutdown } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../common/prisma.service';
import { ProjectStatusChanged, ProjectStatusHandler } from './project-status.handler';
import { SubmissionReceived, SubmissionReceivedHandler } from './submission-received.handler';
import { TrainingEnrollmentChanged, TrainingEnrollmentHandler } from './training-enrollment.handler';
import { AccountEmailChanged, AccountEmailHandler } from './account-email.handler';

const BATCH = 20;
const MAX_ATTEMPTS = 8;
const POLL_MS = 1500;
const STUCK_AFTER_MIN = 5;

interface ClaimedRow { id: string; type: string; payload: unknown; attempts: number }

/**
 * Transactional outbox: API ghi sự kiện cùng transaction với dữ liệu; worker này đọc và xử lý.
 * - `FOR UPDATE SKIP LOCKED`: chạy nhiều worker song song không giẫm chân nhau.
 * - Xử lý + đánh dấu DONE trong cùng transaction => giao hàng "ít nhất một lần" nhưng hiệu ứng chỉ xảy ra một lần.
 * - Lỗi: backoff lũy thừa, quá MAX_ATTEMPTS thì FAILED để người vận hành xử lý.
 */
@Injectable()
export class OutboxProcessor implements OnApplicationShutdown {
  private readonly log = new Logger(OutboxProcessor.name);
  private stopped = false;
  private timer?: NodeJS.Timeout;

  constructor(
    private readonly prisma: PrismaService,
    private readonly projectStatus: ProjectStatusHandler,
    private readonly submissionReceived: SubmissionReceivedHandler,
    private readonly trainingEnrollment: TrainingEnrollmentHandler,
    private readonly accountEmail: AccountEmailHandler,
  ) {}

  start() {
    const tick = async () => {
      if (this.stopped) return;
      let busy = false;
      try {
        busy = (await this.drainOnce()) === BATCH;
      } catch (err) {
        this.log.error({ err }, 'Outbox drain failed');
      }
      if (!this.stopped) this.timer = setTimeout(tick, busy ? 0 : POLL_MS);
    };
    void tick();
    this.log.log('Outbox worker started');
  }

  onApplicationShutdown() {
    this.stopped = true;
    if (this.timer) clearTimeout(this.timer);
  }

  /** Trả về số sự kiện đã nhận trong lượt này. */
  async drainOnce(): Promise<number> {
    const rows = await this.prisma.$transaction(async (tx) => {
      const claimed = await tx.$queryRaw<ClaimedRow[]>`
        SELECT id, type, payload, attempts FROM OutboxEvent
        WHERE (status = 'PENDING' AND availableAt <= NOW())
           OR (status = 'PROCESSING' AND lockedAt < DATE_SUB(NOW(), INTERVAL ${STUCK_AFTER_MIN} MINUTE))
        ORDER BY createdAt LIMIT ${BATCH} FOR UPDATE SKIP LOCKED`;
      for (const row of claimed) {
        await tx.outboxEvent.update({
          where: { id: row.id },
          data: { status: 'PROCESSING', lockedAt: new Date(), attempts: { increment: 1 } },
        });
        row.attempts += 1;
      }
      return claimed;
    });

    for (const row of rows) {
      try {
        await this.prisma.$transaction(async (tx) => {
          await this.dispatch(row, tx);
          await tx.outboxEvent.update({ where: { id: row.id }, data: { status: 'DONE', processedAt: new Date(), lastError: null } });
        });
      } catch (err) {
        const dead = row.attempts >= MAX_ATTEMPTS;
        this.log.error({ err, eventId: row.id, attempts: row.attempts }, 'Outbox event failed');
        await this.prisma.outboxEvent.update({
          where: { id: row.id },
          data: {
            status: dead ? 'FAILED' : 'PENDING',
            availableAt: new Date(Date.now() + Math.min(2 ** row.attempts * 1000, 10 * 60_000)),
            lastError: String(err instanceof Error ? err.message : err).slice(0, 500),
          },
        });
      }
    }
    return rows.length;
  }

  private async dispatch(row: ClaimedRow, tx: Prisma.TransactionClient) {
    switch (row.type) {
      case 'project.status_changed':
        return this.projectStatus.handle(row.payload as ProjectStatusChanged, tx);
      case 'submission.received':
        return this.submissionReceived.handle(row.payload as SubmissionReceived, tx);
      case 'training.enrollment.status_changed':
        return this.trainingEnrollment.handle(row.payload as TrainingEnrollmentChanged, tx);
      case 'account.email_notification':
        return this.accountEmail.handle(row.payload as AccountEmailChanged, tx);
      default:
        throw new Error(`Unknown outbox event type: ${row.type}`);
    }
  }
}
