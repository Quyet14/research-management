import { BudgetDto, budgetRights, summarizeBudget } from '../src/modules/projects/budget';
import { AuthUser } from '../src/common/auth.types';

const item = { item: 'Vật tư', estimate: '5.20', approved: '3.10', incurred: '3.11', voucher: 'CT-1' };
const p = { id: 'p1', orgUnitId: 'k1', isPI: false };
describe('NCKH.10', () => {
  it('cộng chính xác và cảnh báo cả khi khoản vượt bị bù bởi khoản khác', () => {
    expect(summarizeBudget([item, { ...item, approved: '10', incurred: '0.20' }])).toEqual({
      estimate: '10.40', approved: '13.10', incurred: '3.31', overBudget: true,
    });
  });
  it('không chấp nhận số âm, số sai định dạng hoặc thực chi không có chứng từ', () => {
    for (const incurred of ['-1', 'abc', '1.234', '0.01']) {
      expect(BudgetDto.safeParse({ expectedVersion: 1, lines: [{ ...item, incurred, voucher: '' }] }).success).toBe(false);
    }
  });
  it('quyền tài chính không vượt phạm vi đề tài, PI không mặc nhiên có quyền xác nhận', () => {
    const u = { role: 'STAFF', grants: [{ permission: 'research.budget.manage', scopeType: 'PROJECT', scopeId: 'p1' }] } as AuthUser;
    expect(budgetRights(u, p)).toEqual({ manage: true, finance: true });
    expect(budgetRights(u, { ...p, id: 'p2' })).toEqual({ manage: false, finance: false });
    expect(budgetRights({ ...u, grants: [] }, { ...p, isPI: true })).toEqual({ manage: true, finance: false });
  });
});
