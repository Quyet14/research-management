export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public fieldErrors: { field: string; message: string }[] = [], public requestId?: string) {
    super(message);
  }
}

const BASE = '/api/v1';

async function send(path: string, init: RequestInit) {
  const headers = new Headers(init.headers);
  if (typeof init.body === 'string' && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  return fetch(BASE + path, {
    ...init,
    credentials: 'same-origin',
    headers,
  });
}

export async function apiBlob(path: string): Promise<{ blob: Blob; filename: string }> {
  let res = await send(path, {});
  if (res.status === 401 && (await refreshOnce())) res = await send(path, {});
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new ApiError(res.status, body?.error_code ?? 'ERROR', body?.message ?? 'Không tải được tệp', body?.field_errors ?? [], body?.request_id);
  }
  const disposition = res.headers.get('Content-Disposition') ?? '';
  const encoded = disposition.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
  let filename = 'download';
  if (encoded) { try { filename = decodeURIComponent(encoded); } catch { /* use safe fallback */ } }
  return { blob: await res.blob(), filename };
}

// Refresh token xoay vòng: nhiều request cùng gặp 401 phải dùng CHUNG một lần refresh,
// nếu không lần refresh thứ hai sẽ bị server coi là tái sử dụng token và thu hồi phiên.
let refreshing: Promise<boolean> | null = null;
function refreshOnce(): Promise<boolean> {
  refreshing ??= send('/auth/refresh', { method: 'POST' })
    .then((r) => r.ok)
    .catch(() => false)
    .finally(() => { refreshing = null; });
  return refreshing;
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  let res = await send(path, init);
  if (res.status === 401 && !path.startsWith('/auth/') && (await refreshOnce())) res = await send(path, init);
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(res.status, body?.error_code ?? 'ERROR', body?.message ?? 'Có lỗi xảy ra', body?.field_errors ?? [], body?.request_id);
  }
  return body as T;
}

export const post = <T>(path: string, data?: unknown) => api<T>(path, { method: 'POST', body: data === undefined ? undefined : JSON.stringify(data) });
export const postForm = <T>(path: string, data: FormData) => api<T>(path, { method: 'POST', body: data });
export const patch = <T>(path: string, data: unknown) => api<T>(path, { method: 'PATCH', body: JSON.stringify(data) });
