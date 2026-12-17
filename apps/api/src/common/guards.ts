import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { AuthedRequest } from './auth.types';
import { IS_PUBLIC, PERMISSION_KEY } from './decorators';
import { ActiveGrant, Permission, can } from './permissions';
import { PrismaService } from './prisma.service';
import { env } from '../config/env';

/** Mặc định từ chối: mọi route đều cần đăng nhập trừ khi gắn @Public(). */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly reflector: Reflector, private readonly jwt: JwtService, private readonly prisma: PrismaService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [ctx.getHandler(), ctx.getClass()])) return true;
    const req = ctx.switchToHttp().getRequest<AuthedRequest>();
    const token = req.cookies?.at as string | undefined;
    if (!token) throw new UnauthorizedException({ error_code: 'UNAUTHENTICATED', message: 'Chưa đăng nhập' });
    let p: { sub: string; sid: string };
    try {
      p = await this.jwt.verifyAsync<{ sub: string; sid: string }>(token);
    } catch {
      throw new UnauthorizedException({ error_code: 'TOKEN_INVALID', message: 'Phiên không hợp lệ hoặc đã hết hạn' });
    }
    const session = await this.prisma.session.findFirst({ where: { id: p.sid, userId: p.sub, revokedAt: null }, include: { user: true } });
    const now = new Date();
    if (!session || session.expiresAt <= now || !session.user.isActive || session.lastSeenAt.getTime() + env.SESSION_IDLE_MINUTES * 60_000 <= now.getTime()) {
      if (session && !session.revokedAt) await this.prisma.session.update({ where: { id: session.id }, data: { revokedAt: now } });
      throw new UnauthorizedException({ error_code: 'TOKEN_INVALID', message: 'Phiên không hợp lệ hoặc đã hết hạn' });
    }
    if (session.user.mustChangePassword) {
      const path = req.path.replace(/\/+$/, '');
      const allowed = (req.method === 'GET' && path.endsWith('/auth/me')) ||
        (req.method === 'POST' && (path.endsWith('/auth/password/change-initial') || path.endsWith('/auth/logout')));
      if (!allowed) {
        throw new ForbiddenException({
          error_code: 'INITIAL_PASSWORD_CHANGE_REQUIRED',
          message: 'Cần đổi mật khẩu khởi tạo trước khi sử dụng các chức năng nghiệp vụ.',
        });
      }
    }
    // Refresh activity at most once every five minutes to bound write load.
    if (session.lastSeenAt.getTime() < now.getTime() - 5 * 60_000) {
      await this.prisma.session.updateMany({ where: { id: session.id, revokedAt: null }, data: { lastSeenAt: now } });
    }
    const grants: ActiveGrant[] = await this.prisma.userPermissionGrant.findMany({
      where: {
        userId: session.user.id,
        revokedAt: null,
        validFrom: { lte: now },
        OR: [{ validUntil: null }, { validUntil: { gt: now } }],
      },
      select: { permission: true, scopeType: true, scopeId: true },
    });
    req.user = { id: session.user.id, role: session.user.role, orgUnitId: session.user.orgUnitId, grants };
    return true;
  }
}

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}
  canActivate(ctx: ExecutionContext): boolean {
    const needed = this.reflector.getAllAndOverride<Permission | undefined>(PERMISSION_KEY, [ctx.getHandler(), ctx.getClass()]);
    if (!needed) return true;
    const { user } = ctx.switchToHttp().getRequest<AuthedRequest>();
    if (user?.role === 'ADMIN_TECH' && !['user.manage', 'orgunit.read'].includes(needed)) {
      throw new ForbiddenException({ error_code: 'BUSINESS_DATA_FORBIDDEN', message: 'Quản trị kỹ thuật không được cấp quyền nghiệp vụ' });
    }
    if (!user || !can(user.role, needed, user.grants)) {
      throw new ForbiddenException({ error_code: 'FORBIDDEN', message: 'Không đủ quyền thực hiện thao tác' });
    }
    return true;
  }
}
