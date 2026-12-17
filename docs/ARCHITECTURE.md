# Kiến trúc hệ thống – MVP Quản lý NCKH

MVP này là **lát cắt dọc đầu tiên** của SRS V11: đăng nhập → đăng ký đề tài → nộp hồ sơ → xét duyệt nhiều cấp → nghiệm thu, kèm lịch sử, audit và thông báo. Đây là đúng lát cắt mà bản phân tích SRS khuyến nghị làm trước để kiểm chứng nền tảng (workflow, outbox, phân quyền) trước khi nhân ra Đào tạo và Chỉ đạo tuyến.

## 1. Nguyên tắc thiết kế

| Nguyên tắc | Cách thể hiện trong code |
|---|---|
| Đơn giản trước, tách sau | Modular monolith + 1 MySQL/MariaDB. Không Kubernetes, không message broker khi chưa cần |
| Stateless để scale ngang | API không giữ state trong RAM (trừ bộ đếm rate-limit, xem mục 7). Thêm instance là xong |
| Dữ liệu đúng quan trọng hơn nhanh | Ràng buộc ở DB (CHECK, partial unique, trigger), không chỉ ở code |
| Không mất sự kiện | Transactional outbox: đổi trạng thái + sự kiện trong một transaction |
| Mặc định từ chối | Mọi route cần đăng nhập trừ `@Public()`; quyền kiểm ở server |
| Quy tắc là dữ liệu | Máy trạng thái là một bảng (`workflow.ts`), UI nhận `allowedActions` từ server |

## 2. Sơ đồ

```mermaid
flowchart LR
  B[Trình duyệt] -->|HTTPS| C[Caddy<br/>TLS, gzip]
  C -->|/api/*| A[API NestJS ×N<br/>stateless]
  C -->|còn lại| W[Web Next.js ×N]
  A --> P[(MySQL / MariaDB)]
  A -. ghi sự kiện cùng transaction .-> O[(OutboxEvent)]
  O --- P
  K[Worker ×N<br/>cùng image] -->|SKIP LOCKED| O
  K -->|tạo thông báo| P
```

**Luồng một thao tác "Duyệt hồ sơ":** trình duyệt gửi `POST /projects/:id/actions` kèm `expectedVersion` → guard xác thực cookie JWT → service mở **một transaction**: kiểm tra phạm vi đọc, quyền, trạng thái hợp lệ, version → `UPDATE ... WHERE version = ? AND status = ?` (khóa lạc quan) → ghi `WorkflowHistory`, `OutboxEvent`, `AuditEvent` → commit. Worker nhặt sự kiện, tạo `Notification` cho đúng người. Hai người bấm cùng lúc: một người thành công, người kia nhận `409 VERSION_CONFLICT` (đã kiểm thử).

## 3. Cấu trúc thư mục

```
nckh-platform/
├─ docker-compose.yml          # mysql, migrate, api, worker, web, caddy
├─ deploy/Caddyfile            # reverse proxy + HTTPS tự động
├─ .github/workflows/ci.yml    # typecheck, test, build, kiểm tra migration lệch schema
├─ docs/ARCHITECTURE.md
└─ apps/
   ├─ api/                     # NestJS + Prisma
   │  ├─ prisma/  schema.prisma, migrations/0001_init, seed.ts
   │  ├─ src/
   │  │  ├─ main.ts            # API
   │  │  ├─ worker.ts          # tiến trình nền (outbox), cùng image
   │  │  ├─ config/env.ts      # kiểm tra biến môi trường, fail-fast
   │  │  ├─ common/            # prisma, audit, permissions, guards, filter lỗi, CSRF origin
   │  │  └─ modules/
   │  │     ├─ auth/           # login, refresh xoay vòng, logout, me
   │  │     ├─ users/          # org-units, tạo người dùng (ADMIN_TECH)
   │  │     ├─ projects/       # NCKH: workflow.ts (máy trạng thái), service, controller, dto
   │  │     ├─ notifications/
   │  │     ├─ outbox/         # processor + handler
   │  │     └─ health/         # live, ready
   │  └─ test/workflow.spec.ts
   └─ web/                     # Next.js 14 App Router + Tailwind + TanStack Query
      └─ src/
         ├─ app/ login/, (app)/{projects, projects/new, projects/[id], notifications}
         ├─ components/         # StatusPill, WorkflowRail, ActionPanel, History, ProjectForm
         └─ lib/                # api client (refresh dùng chung), types, status
```

**Quy tắc mở rộng:** thêm module mới (vd. `training-inbound`) = thêm thư mục trong `modules/`, dùng chung `common/`. Module chỉ phụ thuộc `common/`, **không import module khác**; muốn phản ứng với việc của module khác thì lắng nghe sự kiện outbox.

## 4. Database

```mermaid
erDiagram
  OrgUnit ||--o{ User : "thuộc"
  OrgUnit ||--o{ ResearchProject : "chủ trì"
  User ||--o{ Session : "có"
  User ||--o{ ProjectMember : "tham gia"
  ResearchProject ||--o{ ProjectMember : "có"
  ResearchProject ||--o{ WorkflowHistory : "ghi"
  User ||--o{ Notification : "nhận"
```
Bảng độc lập: `OutboxEvent`, `AuditEvent`.

Các ràng buộc **ở DB** (migration `0001_init`):

| Ràng buộc | Mục đích |
|---|---|
| `CHECK` xếp loại chỉ tồn tại khi `ACCEPTED` | Đúng SRS 6.3; không code nào ghi sai được |
| Unique nullable `piProjectId` cho mỗi đề tài | Không có đề tài hai chủ nhiệm; tương thích MySQL/MariaDB |
| Bảng auto-increment `ProjectCodeCounter` | Mã `NCKH-2026-000001` không trùng khi nhiều instance cùng ghi |
| Trigger chặn UPDATE/DELETE `AuditEvent` | Audit append-only thật sự (đã kiểm thử) |
| `version` + `UPDATE ... WHERE version` | Khóa lạc quan, không giữ lock dài |
| FK `ON DELETE RESTRICT` cho hồ sơ đã nộp | Không xóa dây chuyền dữ liệu nghiệp vụ |

Chỉ mục chính: `ResearchProject(status, updatedAt)`, `(orgUnitId, status)`, `ProjectMember(userId)`, `Notification(userId, readAt, createdAt)`, `OutboxEvent(status, availableAt)`, `AuditEvent(entityType, entityId, createdAt)`.

## 5. API (`/api/v1`)

Lỗi thống nhất: `{ error_code, message, field_errors[], request_id }`. Người thực hiện luôn lấy từ phiên, không từ body.

| Method | Đường dẫn | Quyền | Ghi chú |
|---|---|---|---|
| POST | `/auth/login` | public | 10 lần/phút/IP; khóa 15 phút sau 5 lần sai |
| POST | `/auth/otp/verify` | public | xác minh email lần đầu hoặc OTP đăng nhập; chỉ bước OTP cuối tạo phiên |
| POST | `/auth/otp/resend` | public | giới hạn gửi lại và thời gian chờ theo cấu hình |
| POST | `/auth/refresh` | cookie `rt` | xoay vòng; dùng lại token cũ ⇒ thu hồi cả chuỗi |
| POST | `/auth/logout` | public | thu hồi refresh token |
| GET | `/auth/me` | đăng nhập | |
| GET | `/org-units` | đăng nhập | |
| GET/POST | `/users` | `user.manage` | ADMIN_TECH |
| GET | `/projects?page&pageSize&status&q` | theo phạm vi | pageSize ≤ 100 |
| POST | `/projects` | `project.create` | |
| GET | `/projects/:id` | theo phạm vi | trả `allowedActions`; ngoài phạm vi ⇒ 404 |
| PATCH | `/projects/:id` | chủ nhiệm | chỉ khi DRAFT/RETURNED; cần `expectedVersion` |
| POST | `/projects/:id/actions` | theo máy trạng thái | `{action, expectedVersion, reason?, rating?}`. **Không có PATCH status trực tiếp** |
| GET | `/projects/:id/history` | theo phạm vi | |
| POST | `/projects/:id/members` | chủ nhiệm | |
| GET | `/notifications` · POST `/notifications/:id/read` · `/read-all` | chủ sở hữu | |
| GET | `/health/live`, `/health/ready` | public | readiness kiểm tra DB |

**Máy trạng thái (rút gọn từ SRS 5.1):** `DRAFT → SUBMITTED → LIST_APPROVED → APPROVED → IN_PROGRESS → ACCEPTED | NOT_ACCEPTED`, nhánh `RETURNED` (quay lại nộp), `REJECTED`, `WITHDRAWN`.

**Phạm vi đọc (SRS V11):** ADMIN_TECH quản trị tài khoản/cấu hình và không mặc định truy cập hồ sơ nghiệp vụ. Thành viên đề tài chỉ thấy hồ sơ được phân công; UNIT_HEAD thấy hồ sơ đã nộp trong đơn vị; MANAGER/OFFICER_NCKH theo phạm vi HOSPITAL hoặc phạm vi được ủy quyền đã cấu hình. Quyền bắt buộc được kiểm tra tại API, không chỉ ẩn nút trên giao diện.

## 6. Kiến trúc UI/UX

- **Next.js 14 App Router**, trang là client component mỏng; dữ liệu qua **TanStack Query** (cache, hủy trùng lặp, làm mới khi quay lại tab).
- **Cùng origin:** trình duyệt gọi `/api/...` nên cookie `HttpOnly` hoạt động, không CORS, không lưu token ở JS. Dev: Next rewrite sang API; prod: Caddy route thẳng.
- **UI không tự suy luận quyền.** Nút "Duyệt", "Trả bổ sung"... chỉ hiện khi server trả trong `allowedActions`. Đổi quy trình chỉ sửa backend.
- **Xử lý xung đột:** mỗi thao tác gửi `expectedVersion`; khi `409` UI tự tải lại hồ sơ để nút phản ánh đúng thực tế.
- **Refresh token dùng chung một promise** (`lib/api.ts`): nhiều request cùng gặp 401 chỉ refresh một lần; nếu không, refresh thứ hai sẽ bị server coi là tái sử dụng và đăng xuất người dùng.
- **Thiết kế:** font Be Vietnam Pro (UI) + Newsreader (tên đề tài, nội dung) tự host qua npm, hỗ trợ đầy đủ dấu tiếng Việt, không gọi ra CDN ngoài (phù hợp hạ tầng nội bộ). Điểm nhấn duy nhất là **thanh tiến trình hồ sơ**, vẽ từ lịch sử thật nên hồ sơ bị từ chối vẫn cho thấy đã đi tới đâu. Màu trạng thái dùng thêm chữ, không chỉ dựa vào màu. Có focus ring, nhãn form, `aria-current`, responsive.

## 7. Lộ trình mở rộng tới hàng triệu người dùng

Con số trung thực: "hàng triệu tài khoản" khác "hàng triệu người đồng thời". Tải của hệ thống kiểu này thiên về đọc, ghi ít. Chỉ mở rộng khi **số đo** cho thấy cần.

| Giai đoạn | Dấu hiệu cần chuyển | Việc làm |
|---|---|---|
| **0 – MVP (hiện tại)** | – | 1 máy chạy compose. Phục vụ hàng nghìn người dùng |
| **1 – Nhiều instance** | CPU API > 60% kéo dài, hoặc cần không downtime khi deploy | API ×N sau load balancer (đã stateless); worker ×N (đã `SKIP LOCKED`); MySQL managed + backup/PITR; **Redis** cho rate-limit (hiện đếm trong RAM mỗi instance) |
| **2 – Dữ liệu lớn** | Bảng > ~50–100 triệu dòng, truy vấn chậm | Read replica cho báo cáo; **partition theo tháng** `AuditEvent`, `WorkflowHistory`, `Notification`, `OutboxEvent`; lưu trữ nguội; tìm kiếm chuyển từ `ILIKE` sang `pg_trgm` rồi OpenSearch; file lên S3 + CDN |
| **3 – Đa tổ chức (SaaS)** | Nhiều bệnh viện/viện dùng chung | Thêm `tenantId` vào mọi bảng + Row-Level Security; shard theo tenant; tách module nặng thành dịch vụ riêng, thay outbox-polling bằng broker (NATS/Kafka) mà không đổi code nghiệp vụ |

**Ranh giới hiệu năng hiện tại:** mỗi request đã xác thực đọc session/tài khoản để áp dụng thu hồi phiên và quyền mới; cập nhật `lastSeenAt` tối đa mỗi 5 phút. Khóa phiên khi bất hoạt quá `SESSION_IDLE_MINUTES` hoặc hết hạn tuyệt đối `SESSION_MAX_HOURS`. Phân trang giới hạn; module chỉ nói chuyện qua `common/` và sự kiện.

## 8. Bảo mật đã có

Argon2id; khóa tài khoản; chống dò email (hash giả khi không tồn tại); OTP email HMAC/lần dùng/giới hạn thử; cookie `HttpOnly` + `SameSite=Lax` + kiểm tra Origin cho request ghi; refresh xoay vòng + phát hiện tái sử dụng; tra session ở mỗi API call để thu hồi tức thời; Helmet; rate-limit; log che cookie; kiểm tra input bằng zod ở mọi biên; hồ sơ ngoài phạm vi trả 404; audit append-only; không tồn tại đường PATCH trạng thái. ADMIN_TECH bị từ chối truy cập hồ sơ nghiệp vụ ở server.

## 9. Những gì CHƯA có (nói thẳng)

| Chưa làm | Ghi chú |
|---|---|
| Tải tệp (MinIO/S3 + quét ClamAV) | Bước kế tiếp. Quy ước: chỉ cho tải khi `scan_status = CLEAN` |
| MFA mạnh, SSO/IdP, khôi phục mật khẩu/đổi email | Cần chọn IdP/phương thức MFA và quy trình phục hồi được duyệt; OTP hiện dùng email gateway adapter |
| Ký số / iOffice, văn bản quyết định | Làm qua interface + mock trước (F12) |
| Hội đồng, phiếu chấm, đạo đức, tiến độ, kinh phí | Phần còn lại của NCKH (R04–R08) |
| Đào tạo đến/đi, Chỉ đạo tuyến | Giai đoạn 3–4; dùng lại workflow + outbox |
| Gửi email thông báo nghiệp vụ | OTP đã có email gateway adapter; email thông báo nghiệp vụ vẫn cần outbox handler/provider |
| Idempotency-Key | Hiện chống trùng bằng `expectedVersion`; thêm khi có tích hợp ngoài |
| Rate-limit phân tán | Cần Redis khi chạy >1 instance |
| Kiểm thử trình duyệt (Playwright), kiểm thử tải | Nên có trước khi mở cho người dùng thật |
| Đa tenant | Giai đoạn 3 ở trên |

**Các điểm SRS còn mơ hồ (P0 trong bản phân tích)** ảnh hưởng tới các module chưa làm, không ảnh hưởng MVP này: `council_conclusion`, vai trò cho người ngoài viện, ánh xạ `submission.status`. Chốt với BA trước khi làm hội đồng và Đào tạo.
