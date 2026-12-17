import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  RECOGNITION_SIGN_URL: z.string().url().startsWith('https://').optional(),
  RECOGNITION_SIGN_TOKEN: z.string().min(1).optional(),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().default(4000),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET phải dài tối thiểu 32 ký tự'),
  CERT_VERIFY_SECRET: z.string().min(32).optional(),
  COUNCIL_SIGNATURE_MOCK_ENABLED: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
  COUNCIL_SIGNATURE_VERIFY_URL: z.string().url().refine((value) => new URL(value).protocol === 'https:', 'Cổng xác minh chữ ký phải dùng HTTPS').optional(),
  COUNCIL_SIGNATURE_VERIFY_TOKEN: z.string().min(1).optional(),
  COUNCIL_MIN_SUBMITTED_VOTES: z.coerce.number().int().min(1).max(30).default(1),
  COUNCIL_PROPOSAL_MIN_VOTES: z.coerce.number().int().min(1).max(30).optional(),
  COUNCIL_ACCEPTANCE_MIN_VOTES: z.coerce.number().int().min(1).max(30).optional(),
  ACCEPTANCE_EVIDENCE_CHECKLIST: z.string().default('').transform((value) =>
    [...new Set(value.split('|').map((label) => label.trim()).filter(Boolean))],
  ).pipe(z.array(z.string().max(150)).max(30)),
  ACCESS_TTL_SECONDS: z.coerce.number().int().default(900),
  REFRESH_TTL_DAYS: z.coerce.number().int().default(14),
  SESSION_IDLE_MINUTES: z.coerce.number().int().min(5).default(30),
  SESSION_MAX_HOURS: z.coerce.number().int().min(1).default(8),
  EMAIL_GATEWAY_URL: z.preprocess((v) => v === '' ? undefined : v, z.string().url().optional()),
  EMAIL_GATEWAY_TOKEN: z.string().optional(),
  EMAIL_FROM: z.string().email().default('no-reply@nckh.local'),
  // Local credential-only sign-in is opt-in; production is validated to require email OTP below.
  EMAIL_OTP_ENABLED: z.enum(['true', 'false']).default('true').transform((v) => v === 'true'),
  OTP_TTL_SECONDS: z.coerce.number().int().min(60).default(300),
  OTP_RESEND_SECONDS: z.coerce.number().int().min(15).default(60),
  OTP_MAX_RESENDS: z.coerce.number().int().min(1).default(3),
  OTP_MAX_ATTEMPTS: z.coerce.number().int().min(1).default(5),
  OTP_WINDOW_MINUTES: z.coerce.number().int().min(1).default(15),
  LEARNER_INITIAL_PASSWORD_TTL_SECONDS: z.preprocess((value) => value === '' ? undefined : value, z.coerce.number().int().min(60).optional()),
  WEB_ORIGIN: z.string().url(),
  COOKIE_SECURE: z.enum(['true', 'false']).default('true').transform((v) => v === 'true'),
  TRUST_PROXY: z.coerce.number().int().default(1),
  FILE_STORAGE_PATH: z.string().default('./private-files'),
  FILE_MAX_BYTES: z.coerce.number().int().min(1024).max(100_000_000).default(20_000_000),
  DEV_FILE_SCANNER: z.enum(['clamav', 'defender']).default('clamav'),
  CLAMAV_HOST: z.preprocess((v) => v === '' ? undefined : v, z.string().optional()),
  CLAMAV_PORT: z.coerce.number().int().min(1).max(65535).default(3310),
  REDIS_URL: z.preprocess((value) => value === '' ? undefined : value, z.string().url().optional()),
  OIDC_ISSUER_URL: z.preprocess((value) => value === '' ? undefined : value, z.string().url().optional()),
  OIDC_CLIENT_ID: z.string().optional(),
  OIDC_CLIENT_SECRET: z.string().optional(),
  OIDC_REDIRECT_URI: z.preprocess((value) => value === '' ? undefined : value, z.string().url().optional()),
  OIDC_SCOPES: z.string().default('openid email profile'),
  FILE_STORAGE_TYPE: z.enum(['filesystem', 'object']).default('filesystem'),
  OBJECT_STORAGE_ENDPOINT: z.preprocess((value) => value === '' ? undefined : value, z.string().url().optional()),
  OBJECT_STORAGE_BUCKET: z.string().optional(),
  OBJECT_STORAGE_ACCESS_KEY: z.string().optional(),
  OBJECT_STORAGE_SECRET_KEY: z.string().optional(),
});

// Fail-fast: sai cấu hình thì process không khởi động.
export const env = schema.parse(process.env);
if (env.NODE_ENV === 'production' && !env.EMAIL_OTP_ENABLED) {
  throw new Error('EMAIL_OTP_ENABLED phải bật trong production theo chính sách xác thực.');
}
if (env.NODE_ENV === 'production') {
  if (!env.COOKIE_SECURE) {
    throw new Error('COOKIE_SECURE phải bật trong production.');
  }
  if (!env.WEB_ORIGIN.startsWith('https://')) {
    throw new Error('WEB_ORIGIN phải dùng HTTPS trong production.');
  }
  if (!env.REDIS_URL) {
    throw new Error('REDIS_URL bắt buộc trong production để rate-limit dùng chung.');
  }
  if (!env.EMAIL_GATEWAY_URL) {
    throw new Error('EMAIL_GATEWAY_URL bắt buộc trong production.');
  }
  if (!env.JWT_SECRET || env.JWT_SECRET.length < 48) {
    throw new Error('JWT_SECRET production phải tối thiểu 48 ký tự.');
  }
  if (env.JWT_SECRET === 'doi-gia-tri-nay-toi-thieu-32-ky-tu-0123456789') {
    throw new Error('Không được sử dụng JWT_SECRET mặc định trong production.');
  }
  if (env.FILE_STORAGE_TYPE === 'filesystem' && env.FILE_STORAGE_PATH === './private-files') {
    throw new Error('FILE_STORAGE_PATH production không được dùng thư mục dự án mặc định.');
  }
  if (env.OIDC_ISSUER_URL && (!env.OIDC_CLIENT_ID || !env.OIDC_REDIRECT_URI)) {
    throw new Error('OIDC_CLIENT_ID và OIDC_REDIRECT_URI bắt buộc khi bật OIDC.');
  }
}
export type Env = z.infer<typeof schema>;
