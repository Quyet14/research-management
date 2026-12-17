import { ForbiddenException } from '@nestjs/common';
import { JwtAuthGuard } from '../src/common/guards';

function createGuard(mustChangePassword: boolean) {
  const now = new Date();
  const request: any = {
    method: 'GET',
    path: '/api/v1/projects',
    cookies: { at: 'access-token' },
  };
  const reflector = { getAllAndOverride: jest.fn().mockReturnValue(false) };
  const jwt = { verifyAsync: jest.fn().mockResolvedValue({ sub: 'user-id', sid: 'session-id' }) };
  const prisma = {
    session: { findFirst: jest.fn().mockResolvedValue({
      id: 'session-id', userId: 'user-id', revokedAt: null, expiresAt: new Date(now.getTime() + 60_000),
      lastSeenAt: now, user: { id: 'user-id', role: 'LEARNER', orgUnitId: null, isActive: true, mustChangePassword },
    }) },
    userPermissionGrant: { findMany: jest.fn().mockResolvedValue([]) },
  };
  const guard = new JwtAuthGuard(reflector as any, jwt as any, prisma as any);
  const context: any = {
    getHandler: jest.fn(),
    getClass: jest.fn(),
    switchToHttp: () => ({ getRequest: () => request }),
  };
  return { guard, request, context, prisma };
}

describe('initial password guard', () => {
  it('blocks business endpoints until the initial password is changed', async () => {
    const { guard, context } = createGuard(true);
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('allows the session identity and initial password change endpoints', async () => {
    const { guard, context, request } = createGuard(true);
    request.method = 'GET';
    request.path = '/api/v1/auth/me';
    await expect(guard.canActivate(context)).resolves.toBe(true);

    request.method = 'POST';
    request.path = '/api/v1/auth/password/change-initial';
    await expect(guard.canActivate(context)).resolves.toBe(true);
  });

  it('does not restrict accounts that do not require an initial password change', async () => {
    const { guard, context } = createGuard(false);
    await expect(guard.canActivate(context)).resolves.toBe(true);
  });
});
