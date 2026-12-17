import { SetMetadata, createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AuthedRequest } from './auth.types';
import { Permission } from './permissions';

export const IS_PUBLIC = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC, true);

export const PERMISSION_KEY = 'permission';
export const RequirePermission = (p: Permission) => SetMetadata(PERMISSION_KEY, p);

export const CurrentUser = createParamDecorator((_: unknown, ctx: ExecutionContext) => {
  return ctx.switchToHttp().getRequest<AuthedRequest>().user;
});
