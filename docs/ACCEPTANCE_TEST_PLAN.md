# Kế hoạch kiểm thử nghiệm thu

## A. Kiểm thử tự động trong workspace

1. Unit test:
   `cd apps/api && npm test -- --runInBand`
2. API typecheck/build:
   `cd apps/api && npm run typecheck && npm run build`
3. Web typecheck/build:
   `cd apps/web && npm run typecheck && npm run build`
4. MySQL integration:
   `cd apps/api`
   Windows PowerShell: `$env:RUN_MYSQL_INTEGRATION='1'; npm test -- --runInBand test/mysql-integration.spec.ts`

Kịch bản MySQL tích hợp kiểm tra Person–User, phát hành đúng người, chống bản ghi phát hành trùng và thu hồi session.
Unit test còn đối chiếu lịch sử quyết định công nhận, lịch báo cáo viên, phân quyền học liệu/kinh phí và các tổng hợp báo cáo Chỉ đạo tuyến.

## B. Ma trận ACC-T01–ACC-T06

| Mã | Kịch bản | Tiêu chí đạt |
|---|---|---|
| ACC-T01 | Email chưa xác minh/chưa duyệt | Không cấp tài khoản hoặc phiên nghiệp vụ; nộp hợp lệ có requestNo |
| ACC-T02 | Trả bổ sung/nộp lại/từ chối | Resubmit chỉ dùng accessToken đúng; lý do bắt buộc; người ngoài không xem được |
| ACC-T03 | Duyệt/cấp đồng thời/email đã có | Không trùng Person/User; lần cấp lặp dùng Idempotency-Key không nhân bản |
| ACC-T04 | OTP/link hết hạn/dùng lại/gửi lại | OTP sai/hết hạn bị chặn; token cũ bị vô hiệu; không gửi/một log bí mật |
| ACC-T05 | Kích hoạt OTP đúng nhưng chưa đổi mật khẩu | Không truy cập API nghiệp vụ; đổi mật khẩu thành công rồi bắt đăng nhập lại |
| ACC-T06 | Email lỗi, khóa tài khoản, đổi email | Không bỏ OTP; khóa tài khoản thu hồi session; recovery phải có audit |

## C. Ma trận liên phân hệ

- Một tài khoản vừa PI và member: scope truy cập không mở rộng theo vai trò.
- Thu hồi quyền: request tiếp theo bị 403.
- Khóa tài khoản: session hiện hành bị thu hồi.
- Phát hành trùng: `delivery` và notification không nhân đôi.
- Tải sai người: API trả 403.
- Chỉ người nhận: tải được, ghi trạng thái DOWNLOADED.
- Kho đề tài: lọc năm, chuyên ngành, chủ nhiệm, xếp loại và trạng thái `RECOGNIZED`/`ARCHIVED`; kiểm tra kết quả không vượt phạm vi quyền.
- Hồ sơ cá nhân: người đã có tên trong snapshot quyết định vẫn thấy vai trò, số quyết định và xếp loại sau khi danh sách thành viên hiện tại thay đổi.
- Lịch Chỉ đạo tuyến: cùng báo cáo viên trong giờ giao nhau bị từ chối, kể cả khi yêu cầu đồng thời; hai buổi chỉ tiếp giáp giờ được phép.
- Học liệu: PDF quét an toàn tải được với tài khoản có trong danh sách chương trình; tài khoản ngoài danh sách không tải được.
- Kinh phí: quyền tổ chức chương trình không tự cấp quyền nhập/đối soát; đối soát lưu người thực hiện, thời gian và số chứng từ.
- Báo cáo tập huấn: tổng lượt tách biệt người không trùng; CSV theo chương trình khớp dữ liệu chi tiết, phạm vi đơn vị không lộ chéo.
- Restore: API vẫn lên, migration status không pending, health ready trả ok.

## D. Backup và restore

Tạo một bộ backup đồng bộ gồm SQL, kho tệp riêng và manifest SHA-256:

```powershell
$env:MYSQL_PWD='<password>'
.\scripts\backup-mysql.ps1 -HostName 127.0.0.1 -Port 3306 -UserName root -Database nckh
```

Script tạo các tệp cùng mốc thời gian: `.sql`, `-files.zip` (nếu kho có tệp) và `.manifest.json`. Manifest được dùng để kiểm tra cặp backup và số lượng tệp trước khi restore. Lưu backup ở vị trí được giới hạn quyền truy cập và mã hóa at-rest theo chính sách CNTT; không đưa backup dữ liệu bệnh viện lên kho công khai.
Mặc định script dùng `apps\api\private-files`; nếu `FILE_STORAGE_PATH` của môi trường khác, truyền cùng một `-FileStorageDirectory` chính xác cho backup và restore. Tạm dừng ghi dữ liệu/tải tệp hoặc dùng snapshot nhất quán của DB và volume trong lúc sao lưu.

Lặp phục hồi trên database thử và một thư mục `FILE_STORAGE_PATH` thử nghiệm riêng:

```powershell
$env:MYSQL_PWD='<password>'
.\scripts\restore-mysql.ps1 -BackupFile 'D:\duong-dan\nckh-20261214-120000.sql' -HostName 127.0.0.1 -Port 3306 -UserName root -Database nckh -FileStorageDirectory 'D:\restore-test\private-files' -Confirmed
```

Khi có manifest, script tự tìm archive tương ứng, xác minh SHA-256, kiểm tra đường dẫn archive và thay thế kho tệp sau khi khôi phục DB. Thư mục tệp cũ được giữ lại với hậu tố `.pre-restore-*`; kiểm tra và xử lý nó theo quy trình lưu trữ an toàn của bệnh viện.
Học liệu tải lên trong cổng chỉ chấp nhận PDF và yêu cầu ClamAV hoạt động; liên kết học liệu cũ trỏ ra ngoài vẫn do hệ thống đích quyết định quyền truy cập.

Ghi bằng chứng cho mỗi lần restore trên môi trường thử:
- thời điểm bắt đầu/kết thúc;
- dữ liệu mất nhất là bao nhiêu;
- thời gian service gián đoạn;
- kết quả migration status;
- kết quả `/api/v1/health/ready`;
- kết quả login và smoke test.

Giá trị RPO/RTO chỉ đóng do CNTT/bệnh viện xác nhận sau ít nhất một lần restore trên hạ tầng thử hoặc production-like.

## E. Hạ tầng production và tải

Khởi tạo Redis, MinIO và private file volume bằng Compose:

```powershell
Copy-Item .env.example .env
# Điền mật khẩu MySQL/Redis/MinIO, JWT_SECRET, tên miền và HTTPS.
docker compose up -d --build
```

Chạy tải readiness:

```powershell
$env:BASE_URL='http://127.0.0.1:3000'
$env:CONCURRENT='20'
$env:REQUESTS='500'
node .\scripts\load-test.mjs
```

Ghi RPS, p95/p99, tỷ lệ lỗi, CPU/RAM, pool DB và Redis. Giá trị tải chính thức chờ CNTT/xét duyệt hạ tầng xác nhận.
