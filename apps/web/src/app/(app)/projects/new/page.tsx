'use client';
import ResearchTemplates from '@/components/ResearchTemplates';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, api, post } from '@/lib/api';
import { Me, OrgUnit, ProjectDetail } from '@/lib/types';
import ProjectForm, { ProjectFormValues } from '@/components/ProjectForm';

export default function NewProjectPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const me = useQuery({ queryKey: ['me'], queryFn: async () => (await api<{ user: Me }>('/auth/me')).user });
  const units = useQuery({ queryKey: ['org-units'], queryFn: () => api<OrgUnit[]>('/org-units'), staleTime: 10 * 60_000 });
  const [researchPlanId, setResearchPlanId] = useState('');
  const plans = useQuery({
    queryKey: ['research-plans'],
    queryFn: () => api<{ id: string; year: number; revision: number; state: string }[]>('/research/plans'),
  });

  const create = useMutation({
    mutationFn: (v: ProjectFormValues) => post<ProjectDetail>('/projects', {
      title: v.title, summary: v.summary, orgUnitId: v.orgUnitId,
      researchPlanId: researchPlanId || undefined,
      field: v.field || undefined, budget: v.budget ? Number(v.budget.replace(/[.,\s]/g, '')) : undefined,
    }),
    onSuccess: (p) => { qc.setQueryData(['project', p.id], p); void qc.invalidateQueries({ queryKey: ['projects'] }); router.replace(`/projects/${p.id}`); },
  });

  if (!me.data || !units.data) return <p className="text-sm text-muted">Đang tải…</p>;
  const canPickAny = me.data.canReadAllProjects;

  return (
    <div className="w-full">
      <ResearchTemplates context="new" />
      <Link href="/projects" className="text-sm font-medium text-brand hover:underline">← Danh mục đề tài</Link>
      <header data-screen="project-new" className="atlas-header mb-7 mt-5 border-b border-line pb-6">
        <p className="eyebrow">HỒ SƠ MỚI · BƯỚC 01</p>
        <h1 className="page-heading mt-1">Đăng ký đề tài</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">Bắt đầu một hồ sơ nghiên cứu. Bản nháp chỉ bạn và đơn vị phụ trách có thể xem; bạn có thể bổ sung trước khi nộp.</p>
      </header>
      <div className="surface-raised p-5 sm:p-8">
      <label className="mb-5 block text-sm">Kế hoạch nghiên cứu
        <select className="input mt-1" value={researchPlanId} onChange={(event) => setResearchPlanId(event.target.value)}>
          <option value="">Chưa chọn — lưu bản nháp</option>
          {plans.data?.filter((plan) => plan.state === 'PUBLISHED').map((plan) =>
            <option key={plan.id} value={plan.id}>Năm {plan.year} · Phiên bản {plan.revision}</option>)}
        </select>
      </label>
      {plans.error && <p role="alert" className="mb-4 text-sm text-bad">Không tải được danh mục kế hoạch.</p>}
      <ProjectForm
        initial={{ title: '', summary: '', field: '', budget: '', orgUnitId: me.data.orgUnitId ?? '' }}
        orgUnits={units.data} lockOrgUnit={!canPickAny && !!me.data.orgUnitId}
        submitLabel="Lưu nháp" pending={create.isPending} error={create.error as ApiError | null}
        onSubmit={(v) => create.mutate(v)} onCancel={() => router.back()}
      />
      </div>
    </div>
  );
}
