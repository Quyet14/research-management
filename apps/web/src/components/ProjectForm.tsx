'use client';
import { useState } from 'react';
import { ApiError } from '@/lib/api';
import { OrgUnit } from '@/lib/types';

export interface ProjectFormValues { title: string; summary: string; field: string; budget: string; orgUnitId: string }

export default function ProjectForm({
  initial, orgUnits, lockOrgUnit, submitLabel, pending, error, onSubmit, onCancel,
}: {
  initial: ProjectFormValues; orgUnits?: OrgUnit[]; lockOrgUnit?: boolean; submitLabel: string;
  pending: boolean; error: ApiError | null; onSubmit: (v: ProjectFormValues) => void; onCancel?: () => void;
}) {
  const [v, setV] = useState(initial);
  const set = (k: keyof ProjectFormValues) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setV({ ...v, [k]: e.target.value });
  const fe = (f: string) => error?.fieldErrors.find((x) => x.field === f)?.message;

  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(v); }} className="space-y-5" noValidate>
      <div>
        <label className="label" htmlFor="title">Tên đề tài</label>
        <input id="title" className="input" value={v.title} onChange={set('title')} maxLength={300} required aria-invalid={!!fe('title')} />
        {fe('title') && <p className="mt-1 text-sm text-bad">{fe('title')}</p>}
      </div>
      <div>
        <label className="label" htmlFor="summary">Tóm tắt</label>
        <textarea id="summary" className="input min-h-36" value={v.summary} onChange={set('summary')} maxLength={5000} required aria-invalid={!!fe('summary')} />
        {fe('summary') && <p className="mt-1 text-sm text-bad">{fe('summary')}</p>}
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="field">Lĩnh vực</label>
          <input id="field" className="input" value={v.field} onChange={set('field')} maxLength={120} />
        </div>
        <div>
          <label className="label" htmlFor="budget">Kinh phí dự kiến (VND)</label>
          <input id="budget" className="input num" inputMode="numeric" value={v.budget} onChange={set('budget')} />
          {fe('budget') && <p className="mt-1 text-sm text-bad">{fe('budget')}</p>}
        </div>
      </div>
      {orgUnits && (
        <div>
          <label className="label" htmlFor="org">Đơn vị chủ trì</label>
          <select id="org" className="input" value={v.orgUnitId} onChange={set('orgUnitId')} disabled={lockOrgUnit} required>
            <option value="">Chọn đơn vị</option>
            {orgUnits.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        </div>
      )}
      {error && !error.fieldErrors.length && <p role="alert" className="text-sm text-bad">{error.message}</p>}
      <div className="flex gap-2">
        <button className="btn-primary" disabled={pending}>{pending ? 'Đang lưu…' : submitLabel}</button>
        {onCancel && <button type="button" className="btn-quiet" onClick={onCancel}>Hủy</button>}
      </div>
    </form>
  );
}
