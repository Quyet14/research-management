import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { Logger } from 'nestjs-pino';
import { CoreModule } from './common/prisma.module';
import { OutboxModule } from './modules/outbox/outbox.module';
import { OutboxProcessor } from './modules/outbox/outbox.processor';
import { loggerModule } from './app.module';

@Module({ imports: [loggerModule, CoreModule, OutboxModule] })
class WorkerModule {}

/** Tiến trình nền riêng, cùng image với API. Scale độc lập: docker compose up --scale worker=N */
async function bootstrap() {
  const app = await NestFactory.createApplicationContext(WorkerModule, { bufferLogs: true });
  app.useLogger(app.get(Logger));
  app.enableShutdownHooks();
  app.get(OutboxProcessor).start();
}
void bootstrap();
