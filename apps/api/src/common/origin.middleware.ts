import { ForbiddenException, Injectable, NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';

const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);

/** Lớp CSRF thứ hai (ngoài SameSite=Lax): request thay đổi dữ liệu phải đến từ origin của web. */
@Injectable()
export class OriginCheckMiddleware implements NestMiddleware {
  use(req: Request, _res: Response, next: NextFunction) {
    _res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    _res.setHeader('Pragma', 'no-cache');
    _res.setHeader('X-Content-Type-Options', 'nosniff');
    _res.setHeader('Referrer-Policy', 'no-referrer');
    _res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
    if (SAFE.has(req.method)) return next();
    const origin = req.headers.origin;
    if (!origin || origin !== env.WEB_ORIGIN) {
      throw new ForbiddenException({ error_code: 'BAD_ORIGIN', message: 'Origin không được phép' });
    }
    const secFetchSite = req.headers['sec-fetch-site'];
    if (typeof secFetchSite === 'string' && !['same-origin', 'same-site', 'none'].includes(secFetchSite)) {
      throw new ForbiddenException({ error_code: 'CROSS_SITE_REQUEST_BLOCKED', message: 'Trình duyệt không được phép gửi yêu cầu thay đổi dữ liệu từ nguồn khác' });
    }
    next();
  }
}
