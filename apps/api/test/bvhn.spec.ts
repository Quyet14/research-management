import { marks, maxima, result, tally } from '../src/modules/projects/bvhn';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

describe('BVHN 2026', () => {
  it('matches the 15 published criteria and 6/2/2 groups', () => {
    const rows: [string, number][] = JSON.parse(readFileSync(resolve(__dirname, '../../web/src/lib/bvhn.json'), 'utf8'));
    expect(rows.map(r => r[1])).toEqual(maxima);
    expect([maxima.slice(0, 8), maxima.slice(8, 12), maxima.slice(12)].map(g => g.reduce((a, b) => a + b))).toEqual([6, 2, 2]);
  });
  it('requires five complete ballots, respecting individual caps', () => {
    expect(result([])).toBeNull();
    expect(marks.safeParse(maxima.slice(1)).success).toBe(false);
    for (const n of [-1, 0.26, 0.125]) {
      const bad = [...maxima]; bad[10] = n;
      expect(marks.safeParse(bad).success).toBe(false);
    }
  });
  it.each([[10, 'EXCELLENT'], [9, 'EXCELLENT'], [8.99, 'GOOD'], [7, 'GOOD'], [6.99, 'AVERAGE'], [5, 'AVERAGE'], [4.99, null]] as const)('rates %s', (score, rating) => {
    let remaining: number = score;
    const ballot = maxima.map(max => {
      const value = Math.min(remaining, max);
      remaining = Math.round((remaining - value) * 100) / 100;
      return value;
    });
    expect(result(Array(5).fill({ ballot }))).toMatchObject({ score, rating });
  });
  it('averages independently and requires strictly over 3/5', () => {
    const ballots = Array(4).fill({ ballot: maxima });
    expect(result([...ballots, { ballot: maxima.map(() => 0) }])?.score).toBe(8);
    expect(tally(['PASS','PASS','REVISE','FAIL','FAIL'].map(ballot => ({ ballot }))).approved).toBe(false);
    expect(tally(['PASS','PASS','REVISE','PASS','FAIL'].map(ballot => ({ ballot }))).approved).toBe(true);
  });
});
