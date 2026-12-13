import { Injectable, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleDestroy {
  private client: Redis | null = null;
  private memoryFallback = new Map<string, string>();

  constructor() {
    if (process.env.SKIP_REDIS_CONNECT === 'true') return;
    const url = process.env.REDIS_URL ?? 'redis://localhost:6379';
    this.client = new Redis(url, { lazyConnect: true, maxRetriesPerRequest: 1 });
    this.client.on('error', () => {
      // Fall back gracefully when Redis is unavailable in local unit test runs
    });
  }

  async get(key: string): Promise<string | null> {
    if (!this.client) return this.memoryFallback.get(key) ?? null;
    try {
      return await this.client.get(key);
    } catch {
      return this.memoryFallback.get(key) ?? null;
    }
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    if (!this.client) {
      this.memoryFallback.set(key, value);
      return;
    }
    try {
      if (ttlSeconds) {
        await this.client.set(key, value, 'EX', ttlSeconds);
      } else {
        await this.client.set(key, value);
      }
    } catch {
      this.memoryFallback.set(key, value);
    }
  }

  async del(...keys: string[]): Promise<void> {
    if (keys.length === 0) return;
    for (const k of keys) this.memoryFallback.delete(k);
    if (!this.client) return;
    try {
      await this.client.del(...keys);
    } catch {
      // ignore fallback errors
    }
  }

  async onModuleDestroy() {
    if (this.client) {
      await this.client.quit().catch(() => {});
    }
  }
}
