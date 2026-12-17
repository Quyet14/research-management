export function containsFileReference(value: unknown, fileId: string): boolean {
  if (value === fileId) return true;
  if (Array.isArray(value)) return value.some((entry) => containsFileReference(entry, fileId));
  if (value && typeof value === 'object') return Object.values(value).some((entry) => containsFileReference(entry, fileId));
  return false;
}
