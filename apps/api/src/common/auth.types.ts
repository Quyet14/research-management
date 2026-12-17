import { Role } from '@prisma/client';
import { Request } from 'express';
import { ActiveGrant } from './permissions';

export interface AuthUser {
  id: string;
  role: Role;
  orgUnitId: string | null;
  grants: ActiveGrant[];
}
export type AuthedRequest = Request & { user: AuthUser; id?: string };
