import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { Public } from '../../common/decorators';
import { PrismaService } from '../../common/prisma.service';
import Redis from 'ioredis';
import { env } from '../../config/env';

@Public()
@SkipThrottle()
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  /** Tiến trình còn sống (liveness). */
  @Get('live')
  live() {
    return { status: 'ok' };
  }

  /** Sẵn sàng nhận traffic (readiness): kiểm tra DB. Load balancer dùng endpoint này. */
  @Get('ready')
  async ready() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      if (env.REDIS_URL) {
        const redis = new Redis(env.REDIS_URL, { lazyConnect: true, maxRetriesPerRequest: 1 });
        await redis.connect();
        const pong = await redis.ping();
        await redis.quit();
        if (pong !== 'PONG') throw new Error('Redis ping failed');
      }
      return { status: 'ok' };
    } catch {
      throw new ServiceUnavailableException({ error_code: 'DB_DOWN', message: 'Database không sẵn sàng' });
    }
  }
}
