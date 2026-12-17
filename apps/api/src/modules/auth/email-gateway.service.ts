import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { env } from '../../config/env';

/** Adapter boundary for the hospital-managed SMTP/API gateway. Never logs message bodies or secrets. */
@Injectable()
export class EmailGatewayService {
  async send(to: string, subject: string, text: string): Promise<void> {
    if (!env.EMAIL_GATEWAY_URL) {
      throw new ServiceUnavailableException({ error_code: 'EMAIL_NOT_CONFIGURED', message: 'Dịch vụ email chưa được cấu hình' });
    }
    try {
      const response = await fetch(env.EMAIL_GATEWAY_URL, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(env.EMAIL_GATEWAY_TOKEN ? { authorization: `Bearer ${env.EMAIL_GATEWAY_TOKEN}` } : {}),
        },
        body: JSON.stringify({ from: env.EMAIL_FROM, to, subject, text }),
        signal: AbortSignal.timeout(8_000),
      });
      if (!response.ok) throw new Error(`Email gateway returned ${response.status}`);
    } catch {
      throw new ServiceUnavailableException({ error_code: 'EMAIL_DELIVERY_FAILED', message: 'Chưa gửi được mã xác thực. Vui lòng thử lại sau.' });
    }
  }
}
