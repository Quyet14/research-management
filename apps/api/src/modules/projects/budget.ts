import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { AuthUser } from '../../common/auth.types';

const amount = z.string().regex(/^\d{1,16}(\.\d{1,2})?$/, 'Số tiền phải không âm, tối đa hai chữ số thập phân');
const line = z.object({
  item: z.string().trim().min(1).max(200), estimate: amount, approved: amount, incurred: amount,
  voucher: z.string().trim().max(200),
}).refine(row => /^0+(\.0+)?$/.test(row.incurred) || !!row.voucher, 'Khoản phát sinh phải có chứng từ tham chiếu');
export const BudgetDto = z.object({ expectedVersion: z.number().int().positive(), lines: z.array(line).min(1).max(100) });
export type BudgetDto = z.infer<typeof BudgetDto>;
export const ReconcileDto = z.object({ expectedVersion: z.number().int().positive(), reference: z.string().trim().min(1).max(200) });
export type ReconcileDto = z.infer<typeof ReconcileDto>;

export function budgetRights(user: AuthUser, project: { id: string; orgUnitId: string; isPI: boolean }) {
  const finance = !['ADMIN_TECH', 'LEARNER'].includes(user.role) && user.grants.some(g => g.permission === 'research.budget.manage' &&
    (g.scopeType === 'HOSPITAL' || (g.scopeType === 'UNIT' && g.scopeId === project.orgUnitId) || (g.scopeType === 'PROJECT' && g.scopeId === project.id)));
  return { manage: finance || user.role === 'OFFICER_NCKH' || (project.isPI && user.role !== 'ADMIN_TECH'), finance };
}

export function summarizeBudget(lines: BudgetDto['lines']) {
  const total = (key: 'estimate' | 'approved' | 'incurred') => lines.reduce((sum, row) => sum.plus(row[key]), new Prisma.Decimal(0));
  const approved = total('approved'), incurred = total('incurred');
  return { estimate: total('estimate').toFixed(2), approved: approved.toFixed(2), incurred: incurred.toFixed(2),
    overBudget: incurred.gt(approved) || lines.some(row => new Prisma.Decimal(row.incurred).gt(row.approved)) };
}
