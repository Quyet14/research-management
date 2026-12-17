import { STATUS, fmtDate } from '@/lib/status';
import { HistoryItem } from '@/lib/types';

export default function History({ items }: { items: HistoryItem[] }) {
  if (items.length === 0) return <p className="text-sm text-muted">Chưa có thao tác nào.</p>;
  return (
    <ol className="space-y-4 border-l border-line pl-4">
      {[...items].reverse().map((h) => (
        <li key={h.id} className="relative">
          <span aria-hidden className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-brand" />
          <p className="text-sm"><span className="font-medium">{h.label}</span> <span className="text-muted">→ {STATUS[h.toStatus].label}</span></p>
          {h.reason && <p className="mt-0.5 text-sm text-ink/80">“{h.reason}”</p>}
          <p className="num mt-0.5 text-xs text-muted">{h.actor} · {fmtDate(h.createdAt)}</p>
        </li>
      ))}
    </ol>
  );
}
