import { recognizedResults } from '../src/modules/users/scientific-portfolio';

describe('recognizedResults', () => {
  const row = {
    ownerId: 'project-1',
    versionNo: 2,
    snapshot: {
      state: 'ARCHIVED',
      issuedAt: '2026-03-04T00:00:00.000Z',
      document: {
        code: 'NCKH-2026-000001',
        title: 'Nghiên cứu lịch sử',
        rating: 'GOOD',
        decisionNo: 'QD-01',
        members: [{ userId: 'former-member', name: 'Thành viên cũ', role: 'MEMBER' }],
      },
    },
  };

  it('uses the frozen decision membership even if current project membership changes', () => {
    expect(recognizedResults([row], 'former-member')).toEqual([{
      projectId: 'project-1',
      versionNo: 2,
      code: 'NCKH-2026-000001',
      title: 'Nghiên cứu lịch sử',
      role: 'MEMBER',
      memberName: 'Thành viên cũ',
      decisionNo: 'QD-01',
      rating: 'GOOD',
      recognizedAt: '2026-03-04T00:00:00.000Z',
      year: 2026,
      archived: true,
    }]);
  });

  it('does not expose drafts, returned decisions, or another member’s results', () => {
    expect(recognizedResults([
      { ...row, snapshot: { ...row.snapshot, state: 'RETURNED' } },
      row,
      { ...row, snapshot: null },
    ], 'outsider')).toEqual([]);
  });
});
