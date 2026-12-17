import { ConflictException, ServiceUnavailableException } from '@nestjs/common';
import { z } from 'zod';
import { env } from '../../config/env';

const verifiedSignature = z.object({
  verified: z.literal(true), reference: z.string(), sessionId: z.string(), projectId: z.string(), decisionNo: z.string(),
});

export async function verifyCouncilSignature(session: { id: string; projectId: string; decisionNo: string }, reference: string) {
  if (!env.COUNCIL_SIGNATURE_VERIFY_URL || !env.COUNCIL_SIGNATURE_VERIFY_TOKEN) {
    if (env.NODE_ENV === 'production') throw new ServiceUnavailableException('Chưa cấu hình cổng xác minh chữ ký số');
    return null;
  }
  const request = { sessionId: session.id, projectId: session.projectId, decisionNo: session.decisionNo, reference };
  let response: Response;
  try {
    response = await fetch(env.COUNCIL_SIGNATURE_VERIFY_URL, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(8_000),
      headers: { 'content-type': 'application/json', authorization: `Bearer ${env.COUNCIL_SIGNATURE_VERIFY_TOKEN}` },
      body: JSON.stringify(request),
    });
  } catch {
    throw new ServiceUnavailableException('Không kết nối được cổng xác minh chữ ký số');
  }
  if (!response.ok) throw new ServiceUnavailableException('Cổng xác minh chữ ký số không xử lý được yêu cầu');
  const result = verifiedSignature.safeParse(await response.json().catch(() => null));
  if (!result.success || result.data.reference !== request.reference || result.data.sessionId !== request.sessionId ||
    result.data.projectId !== request.projectId || result.data.decisionNo !== request.decisionNo) {
    throw new ConflictException('Chữ ký chưa được xác minh hoặc không khớp quyết định Hội đồng');
  }
  return new Date();
}
