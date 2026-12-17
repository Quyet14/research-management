export type Status =
  | 'DRAFT' | 'SUBMITTED' | 'RETURNED' | 'REJECTED' | 'WITHDRAWN'
  | 'LIST_APPROVED' | 'APPROVED' | 'IN_PROGRESS'
  | 'ACCEPTANCE_PENDING' | 'ACCEPTANCE_REVIEW'
  | 'ACCEPTED' | 'RECOGNIZED' | 'ARCHIVED' | 'NOT_ACCEPTED'
  | 'CANCELLED' | 'TERMINATED';
export type Role = 'ADMIN_TECH' | 'MANAGER' | 'OFFICER_NCKH' | 'UNIT_HEAD' | 'STAFF' | 'LEARNER';
export type Rating = 'AVERAGE' | 'GOOD' | 'VERY_GOOD' | 'EXCELLENT';

export interface Me {
  id: string; email: string; fullName: string; role: Role; orgUnitId: string | null;
  mustChangePassword: boolean;
  canCreateProject: boolean; canReadAllProjects: boolean;
  permissions: string[];
}
export interface OrgUnit { id: string; code: string; name: string }

export interface ProjectRow {
  id: string; code: string; title: string; status: Status; updatedAt: string; version: number;
  field: string | null; rating: Rating | null; orgUnit: { name: string }; pi: string | null;
}
export interface Paged<T> { items: T[]; total: number; page: number; pageSize: number }

export interface AllowedAction { action: string; label: string; requires: ('reason' | 'rating')[] }
export interface ProjectDetail {
  councilResult?: { score: number; rating: Rating | null; averages: number[] } | null;
  acceptanceResult: { criteriaVersion: string; score: number; adjustmentReason?: string; submissionVersion: number;
    decisionNo: string; conclusion: string | null; confirmedAt: string } | null;
  ethicsStatus: 'REQUIRED' | 'CLEARED' | 'EXEMPT' | 'NOT_CLEARED' | null;
  ethicsRecord: { dossierCode?: string; decisionNo?: string; decisionDate?: string; notes: string } | null;
  canReviewEthics: boolean;
  canDeclareEthics: boolean;
  id: string; code: string; title: string; summary: string; field: string | null; budget: string | null;
  status: Status; rating: Rating | null; lastReason: string | null; version: number;
  submittedAt: string | null; createdAt: string; updatedAt: string;
  orgUnit: OrgUnit;
  members: { id: string; role: 'PI' | 'MEMBER'; user: { id: string; fullName: string; email: string } }[];
  submissions: { id: string; version: number; submittedById: string; submittedAt: string }[];
  returnRequests: { id: string; workflowHistoryId: string; items: { fieldPath: string; message: string }[]; returnedById: string; createdAt: string }[];
  files: ProjectFile[];
  isPI: boolean; editable: boolean; readOnly: boolean; canViewBudget: boolean; allowedActions: AllowedAction[];
  latestSubmission: { id: string; versionNo: number; state: 'SUBMITTED' | 'RECEIVED' | 'RETURNED' | 'REJECTED' | 'WITHDRAWN'; receiptCode: string | null; submittedAt: string; receivedAt: string | null } | null;
  canReceiveSubmission: boolean;
}
export interface HistoryItem {
  id: string; action: string; label: string; fromStatus: Status; toStatus: Status;
  reason: string | null; createdAt: string; actor: string;
}
export interface ProgressReport {
  fileId?: string | null;
  id: string; period: string; percentComplete: number; achievements: string; issues: string | null;
  nextPeriodPlan: string; submittedById: string; submittedAt: string;
}
export interface SubmissionRecord {
  id: string; versionNo: number; state: 'SUBMITTED' | 'RECEIVED' | 'RETURNED' | 'REJECTED' | 'WITHDRAWN';
  receiptCode: string | null; submittedAt: string; receivedAt: string | null;
  snapshot: { title: string; summary: string; field: string | null; budget: string | null };
  documentIds: string[];
}
export interface ProjectFile {
  id: string; originalName: string; mimeType: string; size: number; sha256: string;
  uploadedById: string; createdAt: string;
}
export interface NotificationItem {
  id: string; title: string; body: string; link: string | null; readAt: string | null; createdAt: string;
}
