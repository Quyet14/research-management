# NCKH Platform – MVP

Quản lý đề tài nghiên cứu khoa học: đăng ký → nộp → xét duyệt → nghiệm thu. Xem [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Chạy trên máy dev

Cần Node 22 và MySQL 8+ hoặc MariaDB 10.6+. XAMPP có thể dùng được nếu MariaDB đang chạy và đã tạo database `nckh`.

```bash
# 1) API
cd apps/api
Copy-Item .env.example .env     # chỉnh DATABASE_URL nếu cần
npm ci
npx prisma generate
npx prisma migrate deploy
npm run db:seed                 # tài khoản mẫu, mật khẩu dev: ChangeMe!234
npm run dev                     # http://localhost:4000
npm run dev:worker              # terminal khác: xử lý outbox (thông báo)

# 2) Web
cd apps/web
npm ci
npm run dev                     # http://localhost:3000
```

### Tệp đính kèm khi dùng XAMPP

Từ thư mục gốc, chạy `docker compose -f compose.scanner.yml up -d` để mở riêng máy quét ClamAV. Dịch vụ này không khởi động hoặc thay thế MySQL của XAMPP. API chạy trên Windows dùng `CLAMAV_HOST=127.0.0.1` và `CLAMAV_PORT=3310`. Khởi động lại API sau khi thay đổi biến môi trường. Lần đầu, đợi máy quét nạp cơ sở dữ liệu chữ ký trước khi tải tệp.

### Email OTP và phiên đăng nhập (SRS V11)

API yêu cầu gateway email nội bộ để phát mã OTP. Cấu hình trong `apps/api/.env`:

```dotenv
EMAIL_GATEWAY_URL=https://<gateway-noi-bo>/send
EMAIL_GATEWAY_TOKEN=<secret-do-CNTT-cap>
EMAIL_FROM=no-reply@<ten-mien-benh-vien>
EMAIL_OTP_ENABLED=true
OTP_TTL_SECONDS=300
OTP_RESEND_SECONDS=60
OTP_MAX_RESENDS=3
OTP_MAX_ATTEMPTS=5
OTP_WINDOW_MINUTES=15
# Optional integer seconds; set only after the hospital confirms the initial-password expiry policy.
SESSION_IDLE_MINUTES=30
SESSION_MAX_HOURS=8
```

Gateway adapter nhận `POST` JSON `{from,to,subject,text}`, xác thực Bearer token (nếu cấu hình) và trả mã HTTP 2xx khi đã nhận thư. Chỉ phát triển local có thể đặt `EMAIL_OTP_ENABLED=false` để đăng nhập bằng mật khẩu; **production bắt buộc bật OTP**. API không ghi OTP hoặc mật khẩu khởi tạo vào log/email. Khi OTP bật, tài khoản phải xác minh email một lần và mỗi lần đăng nhập cần OTP. Tài khoản học viên mới ở trạng thái chưa hoạt động sau khi được cấp; liên kết kích hoạt xác minh email, trả mật khẩu ngẫu nhiên đúng một lần qua HTTPS với `Cache-Control: no-store`, và bắt buộc đổi mật khẩu trước khi gọi API nghiệp vụ. `LEARNER_INITIAL_PASSWORD_TTL_SECONDS` đang chờ bệnh viện xác nhận; nếu chưa cấu hình, mật khẩu khởi tạo chưa hết hạn nhưng vẫn bị giới hạn chỉ dùng để đổi mật khẩu. Áp dụng migration mới bằng `npx prisma migrate deploy` tại `apps/api` trước khi chạy API. Các trị số trên là mặc định đề xuất của SRS, cần CNTT/chủ sở hữu nghiệp vụ xác nhận trước PROD.

Tài khoản mẫu: `admin@`, `lanhdao@`, `canbo.nckh@`, `truongkhoa.noi@`, `bacsi.noi@`, `bacsi.ngoai@` + `example.vn`.

Kịch bản kiểm thử nghiệm thu và quy trình backup/restore: [docs/ACCEPTANCE_TEST_PLAN.md](docs/ACCEPTANCE_TEST_PLAN.md). Script thực thi tại [scripts/](scripts/).

### Hội đồng và cổng ký số

Danh mục minh chứng nghiệm thu có thể cấu hình qua `ACCEPTANCE_EVIDENCE_CHECKLIST` (các nhãn phân cách bằng `|`). Mỗi nhãn yêu cầu một tệp của đề tài khi nộp. Hồ sơ lưu danh mục và tệp tại thời điểm nộp, không thay đổi khi cấu hình mới được áp dụng.

Đặt `COUNCIL_SIGNATURE_VERIFY_URL` (URL HTTPS) và `COUNCIL_SIGNATURE_VERIFY_TOKEN` trong cấu hình API. Adapter POST với Bearer token, gửi JSON `{ sessionId, projectId, decisionNo, reference }`. Cổng phải trả về JSON chứa đúng bốn trường này và `verified: true` sau khi xác minh chữ ký của quyết định tương ứng. Đây là hợp đồng adapter của ứng dụng, không phải đặc tả API của nhà cung cấp. API production không phát hành quyết định chưa qua xác minh. Không bật chế độ ký thử cho môi trường thật.

Ngưỡng phiếu có thể cấu hình riêng bằng `COUNCIL_PROPOSAL_MIN_VOTES` và `COUNCIL_ACCEPTANCE_MIN_VOTES`; nếu bỏ trống thì dùng `COUNCIL_MIN_SUBMITTED_VOTES`. Phiên mới lưu ngưỡng tại thời điểm lập để thay đổi cấu hình không đổi điều kiện của phiên đang xử lý. Giá trị chính thức, mẫu phiếu và cách phân loại kết luận vẫn cần đơn vị nghiệp vụ chốt theo SRS.

## Chạy bằng Docker

```bash
Copy-Item .env.example .env     # điền MYSQL_ROOT_PASSWORD, MYSQL_PASSWORD, JWT_SECRET
docker compose up -d --build
docker compose run --rm -e SEED_PASSWORD='mat-khau-manh-12-ky-tu' migrate npm run db:seed
```

Mở web tại `http://localhost`. MySQL trong Compose được expose ở `127.0.0.1:3307` để tránh xung đột với XAMPP ở cổng 3306. Nếu dùng XAMPP thay cho container, tạo database `nckh`, sửa `apps/api/.env` thành `DATABASE_URL=mysql://root@127.0.0.1:3306/nckh`, rồi chạy migrate và seed theo hướng dẫn dev ở trên.

Mở rộng: `docker compose up -d --scale api=3 --scale worker=2`.

## Kiểm thử

```bash
cd apps/api && npm test         # unit test máy trạng thái
```

## Trước khi mở cho người dùng thật

Đổi mật khẩu seed; đặt `COOKIE_SECURE=true` và HTTPS; bật backup MySQL/MariaDB; xem mục 9 của tài liệu kiến trúc.
# research-management
