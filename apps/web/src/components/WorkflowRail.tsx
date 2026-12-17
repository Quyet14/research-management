import { RAIL, STATUS, railIndex } from '@/lib/status';
import { HistoryItem, Status } from '@/lib/types';

/**
 * Đường đi của hồ sơ. Các mốc đã đi qua lấy từ LỊCH SỬ thật (không suy đoán),
 * nên hồ sơ bị từ chối/rút vẫn cho thấy nó đã đi tới đâu.
 */
export default function WorkflowRail({ status, history }: { status: Status; history: HistoryItem[] }) {
  const visited = new Set<number>([0]);
  history.forEach((h) => { const i = railIndex(h.toStatus); if (i >= 0) visited.add(i); });
  const cur = railIndex(status);
  const off = cur < 0; // đang ở nhánh phụ: RETURNED / REJECTED / WITHDRAWN / NOT_ACCEPTED
  if (!off) visited.add(cur);
  const reached = Math.max(...visited);

  return (
    <ol className="flex w-full min-w-[34rem] items-start" aria-label="Tiến trình hồ sơ">
      {RAIL.map((step, i) => {
        const done = visited.has(i);
        const isCurrent = !off && i === cur;
        const last = i === RAIL.length - 1;
        return (
          <li key={step.key} className="relative flex-1" aria-current={isCurrent ? 'step' : undefined}>
            {!last && (
              <span aria-hidden className={`absolute left-3.5 top-[13px] h-0.5 w-full ${i < reached ? 'bg-brand' : 'bg-line'}`} />
            )}
            <span
              className={`relative z-10 grid h-7 w-7 place-items-center rounded-full text-xs font-bold ring-4 ring-paper ${
                isCurrent ? 'bg-brand text-white' : done ? 'bg-brand-soft text-brand-dark' : 'bg-ground text-muted'
              }`}
            >
              {done && !isCurrent ? '✓' : i + 1}
            </span>
            <span className={`mt-2 block pr-2 text-sm ${isCurrent ? 'font-bold text-ink' : done ? 'font-semibold text-ink' : 'font-medium text-muted'}`}>{step.label}</span>
          </li>
        );
      })}
      {off && <span className="sr-only">Trạng thái hiện tại: {STATUS[status].label}</span>}
    </ol>
  );
}
