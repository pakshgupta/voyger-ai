import {
  ForbiddenException,
  HttpException,
  HttpStatus,
  type CallHandler,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose, { Types, type Connection, type Model } from 'mongoose';
import * as os from 'node:os';
import { lastValueFrom, of, throwError } from 'rxjs';
import { UserRole, UserStatus } from 'src/modules/user/user.enums';
import { UserSchema, type User } from 'src/modules/user/user.model';
import { AiDailyUsageSchema } from './ai-daily-usage.model';
import { AiQuotaInterceptor } from './ai-quota.interceptor';
import {
  AI_DAILY_LIMIT_REACHED,
  AI_QUOTA_EXHAUSTED,
  AiQuotaService,
} from './ai-quota.service';
import { USES_AI } from './uses-ai.decorator';

/** Against a real MongoDB: the limit must hold under concurrent requests. */
jest.setTimeout(120_000);

let mongo: MongoMemoryServer;
let connection: Connection;
let users: Model<User>;
let env: Record<string, string> = {};

const service = () =>
  new AiQuotaService(
    users as never,
    connection.model('AiDailyUsage') as never,
    { get: (key: string) => env[key] } as never,
  );

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  // See group.service.spec: the driver needs `os` handed over under Jest.
  connection = await mongoose
    .createConnection(mongo.getUri(), { runtimeAdapters: { os } } as never)
    .asPromise();
  users = connection.model<User>('User', UserSchema);
  await connection.model('AiDailyUsage', AiDailyUsageSchema).init();
});

afterAll(async () => {
  await connection?.close();
  await mongo?.stop();
});

beforeEach(async () => {
  env = {};
  await users.deleteMany({});
  await connection.model('AiDailyUsage').deleteMany({});
});

async function user(fields: Partial<User> = {}) {
  const created = await users.create({
    email: `${new Types.ObjectId().toString()}@example.com`,
    ...fields,
  });
  return created._id.toString();
}

const codeOf = (error: unknown) =>
  ((error as HttpException).getResponse() as { code?: string }).code;

describe('AiQuotaService', () => {
  it('gives 3 free uses, then refuses with 402', async () => {
    const quota = service();
    const id = await user();

    for (let i = 0; i < 3; i++) await quota.consume(id);
    const refused = await quota.consume(id).catch((e: unknown) => e);

    expect(refused).toBeInstanceOf(HttpException);
    expect((refused as HttpException).getStatus()).toBe(
      HttpStatus.PAYMENT_REQUIRED,
    );
    expect(codeOf(refused)).toBe(AI_QUOTA_EXHAUSTED);
    expect(await quota.usage(id)).toEqual({
      unlimited: false,
      limit: 3,
      used: 3,
      remaining: 0,
    });
  });

  it('holds the limit when many requests arrive at once', async () => {
    const quota = service();
    const id = await user();

    const results = await Promise.allSettled(
      Array.from({ length: 10 }, () => quota.consume(id)),
    );

    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(3);
    expect((await users.findById(id).lean())?.aiUsesConsumed).toBe(3);
  });

  it("doesn't count an admin's uses", async () => {
    const quota = service();
    const id = await user({ role: UserRole.ADMIN });

    for (let i = 0; i < 5; i++) await quota.consume(id);

    expect((await quota.usage(id)).unlimited).toBe(true);
    expect((await users.findById(id).lean())?.aiUsesConsumed).toBe(0);
  });

  it('gives a use back when the AI work failed', async () => {
    const quota = service();
    const id = await user();

    const charge = await quota.consume(id);
    await quota.refund(charge);

    expect((await quota.usage(id)).remaining).toBe(3);
  });

  it("stops everyone (but admins) once the day's budget is spent", async () => {
    env.AI_DAILY_LIMIT = '2';
    const quota = service();
    const [a, b, c] = await Promise.all([user(), user(), user()]);

    await quota.consume(a);
    await quota.consume(b);
    const refused = await quota.consume(c).catch((e: unknown) => e);

    expect((refused as HttpException).getStatus()).toBe(
      HttpStatus.SERVICE_UNAVAILABLE,
    );
    expect(codeOf(refused)).toBe(AI_DAILY_LIMIT_REACHED);
    // The refused account keeps its use.
    expect((await quota.usage(c)).remaining).toBe(3);
  });

  it('refuses suspended accounts', async () => {
    const quota = service();
    const id = await user({ status: UserStatus.SUSPENDED });

    await expect(quota.consume(id)).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('takes the limit from AI_FREE_USES', async () => {
    env.AI_FREE_USES = '1';
    const quota = service();
    const id = await user();

    await quota.consume(id);
    await expect(quota.consume(id)).rejects.toBeInstanceOf(HttpException);
  });
});

describe('AiQuotaInterceptor', () => {
  const context = (userId: string) =>
    ({
      getHandler: () => () => undefined,
      getClass: () => class {},
      switchToHttp: () => ({ getRequest: () => ({ user: { id: userId } }) }),
    }) as unknown as ExecutionContext;
  const marked = {
    getAllAndOverride: (key: string) => key === USES_AI,
  } as unknown as Reflector;

  it('charges a use for an answer', async () => {
    const quota = service();
    const id = await user();
    const interceptor = new AiQuotaInterceptor(marked, quota);
    const handler: CallHandler = { handle: () => of('answer') };

    await lastValueFrom(interceptor.intercept(context(id), handler));

    expect((await quota.usage(id)).remaining).toBe(2);
  });

  it('gives it back when the handler fails', async () => {
    const quota = service();
    const id = await user();
    const interceptor = new AiQuotaInterceptor(marked, quota);
    const handler: CallHandler = {
      handle: () => throwError(() => new Error('model down')),
    };

    await expect(
      lastValueFrom(interceptor.intercept(context(id), handler)),
    ).rejects.toThrow('model down');
    expect((await quota.usage(id)).remaining).toBe(3);
  });
});
