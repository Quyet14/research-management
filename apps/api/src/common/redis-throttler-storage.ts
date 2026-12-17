import Redis from 'ioredis';
import { ThrottlerStorage } from '@nestjs/throttler';
import { ThrottlerStorageRecord } from '@nestjs/throttler/dist/throttler-storage-record.interface';

export class RedisThrottlerStorage implements ThrottlerStorage {
  private readonly redis: Redis;

  constructor(url: string) {
    this.redis = new Redis(url, { lazyConnect: false, maxRetriesPerRequest: 3 });
  }

  async increment(key: string, ttl: number, limit: number, blockDuration: number, throttlerName: string): Promise<ThrottlerStorageRecord> {
    const redisKey = `throttle:${throttlerName}:${key}`;
    const totalHits = await this.redis.incr(redisKey);
    if (totalHits === 1) await this.redis.pexpire(redisKey, ttl);
    const ttlMs = await this.redis.pttl(redisKey);
    const timeToExpire = ttlMs > 0 ? ttlMs : ttl;
    const isBlocked = totalHits > limit;
    if (isBlocked && blockDuration > 0) await this.redis.pexpire(redisKey, blockDuration);
    return {
      totalHits,
      timeToExpire,
      isBlocked,
      timeToBlockExpire: isBlocked ? blockDuration : 0,
    };
  }

  async onApplicationShutdown() {
    await this.redis.quit();
  }
}
