import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { LoggerModule } from 'nestjs-pino';
import { randomUUID } from 'crypto';
import { CoreModule } from './common/prisma.module';
import { JwtAuthGuard, PermissionsGuard } from './common/guards';
import { OriginCheckMiddleware } from './common/origin.middleware';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { ProjectsModule } from './modules/projects/projects.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { TrainingModule } from './modules/training/training.module';
import { OutreachController } from './modules/outreach/outreach.controller';
import { ReportsController } from './modules/reports/reports.controller';
import { HealthController } from './modules/health/health.controller';
import { env } from './config/env';
import { RedisThrottlerStorage } from './common/redis-throttler-storage';

export const loggerModule = LoggerModule.forRoot({
  pinoHttp: {
    level: env.LOG_LEVEL,
    genReqId: (req, res) => {
      const id = (req.headers['x-request-id'] as string) || randomUUID();
      res.setHeader('x-request-id', id);
      return id;
    },
    redact: ['req.headers.cookie', 'req.headers.authorization', 'res.headers["set-cookie"]'],
    autoLogging: { ignore: (req) => (req.url ?? '').includes('/health/') },
  },
});

@Module({
  imports: [
    loggerModule,
    ThrottlerModule.forRoot({
      storage: env.REDIS_URL ? new RedisThrottlerStorage(env.REDIS_URL) : undefined,
      throttlers: [{ ttl: 60_000, limit: 300 }],
    }),
    CoreModule,
    AuthModule,
    UsersModule,
    ProjectsModule,
    NotificationsModule,
    TrainingModule,
  ],
  controllers: [HealthController, OutreachController, ReportsController],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(OriginCheckMiddleware).forRoutes('*');
  }
}
