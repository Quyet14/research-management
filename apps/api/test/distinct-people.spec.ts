import { countDistinctPeople } from '../src/modules/reports/distinct-people';

describe('countDistinctPeople', () => {
  it('counts unique identity values instead of rows', () => {
    expect(countDistinctPeople([
      { id: '1', userId: 'user-a' },
      { id: '2', userId: 'user-a' },
      { id: '3', userId: 'user-b' },
    ])).toEqual({ people: 2, unidentified: 0 });
  });

  it('normalizes staff codes and emails and reports missing identity separately', () => {
    expect(countDistinctPeople([
      { id: '1', employeeCode: ' nv-01 ' },
      { id: '2', employeeCode: 'NV-01' },
      { id: '3', email: 'STAFF@hospital.vn' },
      { id: '4', email: 'staff@hospital.vn' },
      { id: '5' },
    ])).toEqual({ people: 2, unidentified: 1 });
  });
});
