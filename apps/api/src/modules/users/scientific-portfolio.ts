export interface RecognitionHistoryRow {
  ownerId: string;
  versionNo: number;
  snapshot: unknown;
}

export function recognizedResults(rows: RecognitionHistoryRow[], userId: string) {
  return rows.flatMap(({ ownerId, versionNo, snapshot }) => {
    if (!snapshot || typeof snapshot !== 'object') return [];
    const record = snapshot as {
      state?: string;
      document?: { code?: string; title?: string; rating?: string; decisionNo?: string; members?: { userId: string; name: string; role: string }[] };
      issuedAt?: string;
      publishedAt?: string;
    };
    const member = record.document?.members?.find((item) => item.userId === userId);
    if (!member || !['PUBLISHED', 'ARCHIVED'].includes(record.state ?? '') || !record.document) return [];
    const date = record.issuedAt ?? record.publishedAt ?? null;
    const parsedDate = date ? new Date(date) : null;
    return [{
      projectId: ownerId,
      versionNo,
      code: record.document.code ?? '',
      title: record.document.title ?? '',
      role: member.role,
      memberName: member.name,
      decisionNo: record.document.decisionNo ?? '',
      rating: record.document.rating ?? '',
      recognizedAt: date,
      year: parsedDate && Number.isFinite(parsedDate.getTime()) ? parsedDate.getFullYear() : null,
      archived: record.state === 'ARCHIVED',
    }];
  });
}
