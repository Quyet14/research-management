import { Module } from '@nestjs/common';
import { OutboxProcessor } from './outbox.processor';
import { ProjectStatusHandler } from './project-status.handler';
import { SubmissionReceivedHandler } from './submission-received.handler';
import { TrainingEnrollmentHandler } from './training-enrollment.handler';
import { AccountEmailHandler } from './account-email.handler';
import { EmailGatewayService } from '../auth/email-gateway.service';

@Module({ providers: [OutboxProcessor, ProjectStatusHandler, SubmissionReceivedHandler, TrainingEnrollmentHandler, AccountEmailHandler, EmailGatewayService], exports: [OutboxProcessor] })
export class OutboxModule {}
