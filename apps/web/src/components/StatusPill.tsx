import { STATUS, Tone } from '@/lib/status';
import { Status } from '@/lib/types';

const TONE: Record<Tone, string> = {
  neutral: 'bg-ground text-muted ring-line',
  info: 'bg-brand-soft text-brand-dark ring-brand/20',
  warn: 'bg-warn-soft text-warn ring-warn/20',
  ok: 'bg-ok-soft text-ok ring-ok/20',
  bad: 'bg-bad-soft text-bad ring-bad/20',
};

export default function StatusPill({ status }: { status: Status }) {
  const s = STATUS[status] ?? { label: 'Chưa xác định', tone: 'neutral' as Tone };
  return <span className={`inline-block whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-bold ring-1 ring-inset ${TONE[s.tone]}`}>{s.label}</span>;
}
