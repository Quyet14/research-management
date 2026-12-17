'use client';

import { useEffect, useId, useRef, SyntheticEvent } from 'react';

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  pending?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  pending = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const cancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    if (!pending) onCancel();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-description`}
      aria-busy={pending}
      onCancel={cancel}
      className="fixed inset-0 m-auto h-fit max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto border-0 bg-transparent p-0 text-ink shadow-none backdrop:bg-ink/45 backdrop:backdrop-blur-sm"
    >
      <section className="relative overflow-hidden rounded-3xl border border-line/80 bg-paper p-6 shadow-[0_24px_70px_rgba(20,40,30,.24)] sm:p-7">
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-bad via-orange-400 to-amber-300" />
        <div className="flex items-start gap-4">
          <span aria-hidden="true" className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-bad-soft text-lg font-bold text-bad">
            !
          </span>
          <div className="min-w-0">
            <h2 id={`${id}-title`} className="font-display text-xl font-bold tracking-tight text-ink">{title}</h2>
            <p id={`${id}-description`} className="mt-2 text-sm leading-6 text-muted">{description}</p>
          </div>
        </div>
        <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" className="btn-quiet min-w-28" disabled={pending} onClick={onCancel}>
            Hủy
          </button>
          <button type="button" className="btn-danger min-w-28" disabled={pending} onClick={onConfirm}>
            {pending ? 'Đang xử lý…' : confirmLabel}
          </button>
        </div>
      </section>
    </dialog>
  );
}
