import { z } from 'zod';

export const maxima = [1, .5, 1, 1, 1, .5, .5, .5, 1, .5, .25, .25, .5, .5, 1];
export const marks = z.array(z.number().finite().min(0).multipleOf(.01)).length(maxima.length)
  .refine(values => values.every((v, i) => v <= maxima[i]), 'Điểm vượt mức của tiêu chí');
export const decision = z.enum(['PASS', 'REVISE', 'FAIL']);

export function result(members: { ballot: unknown }[]) {
  const ballots = members.map(m => marks.safeParse(m.ballot));
  if (ballots.length !== 5 || !ballots.every(b => b.success)) return null;
  const averages = maxima.map((_, i) => ballots.reduce((sum, b) => sum + Math.round(b.data![i] * 100), 0) / 500);
  const score = Math.round(averages.reduce((sum, v) => sum + v, 0) * 1000) / 1000;
  const rating = score >= 9 ? 'EXCELLENT' : score >= 7 ? 'GOOD' : score >= 5 ? 'AVERAGE' : null;
  return { averages, score, rating };
}

export function tally(members: { ballot: unknown }[]) {
  const votes = members.map(m => m.ballot).filter(v => decision.safeParse(v).success);
  const passed = votes.filter(v => v !== 'FAIL').length;
  return { passed, total: votes.length, approved: passed * 5 > votes.length * 3 };
}
