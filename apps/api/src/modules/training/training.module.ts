import { Module } from '@nestjs/common';
import { TrainingController } from './training.controller';
import { TrainingService } from './training.service';
import { AuthModule } from '../auth/auth.module';
import { LearnerAccountController } from './learner-account.controller';

@Module({ imports: [AuthModule], controllers: [TrainingController, LearnerAccountController], providers: [TrainingService] })
export class TrainingModule {}
