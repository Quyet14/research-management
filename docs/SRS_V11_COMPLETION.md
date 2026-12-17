# Hoàn thiện SRS V11 – phần nội bộ

Tài liệu này khóa các phần có thể triển khai không phụ thuộc nhà cung cấp ký số thật.

## 1. Luồng công nhận

Chuỗi bắt buộc:

```text
DRAFT -> SIGN_PENDING -> SIGNED -> ISSUED -> PUBLISHED -> ARCHIVED
```

- `DRAFT`: thư ký lập dự thảo và snapshot kết quả nghiệm thu, thành viên, xếp loại.
- `SIGN_PENDING`: dự thảo đã được trình Giám đốc ký.
- `SIGNED`: adapter ký đã xác minh; lưu người ký, thời điểm, digest và bản ký.
- `ISSUED`: ban hành độc lập, chuyển đề tài sang `RECOGNIZED`.
- `PUBLISHED`: tạo bản ghi phát hành cho từng thành viên; theo dõi SENT/READ/DOWNLOADED.
- `ARCHIVED`: lưu trữ sau khi phát hành; chuyển đề tài sang `ARCHIVED`.
- `RETURNED`: trả dự thảo cho thư ký và tạo phiên bản mới; không ghi đè bản cũ.
- `SIGN_FAILED`: không chuyển sang ký thành công, không ban hành.

Mọi thay đổi phải dùng `expectedVersion` và transaction; callback ký dùng khóa Idempotency-Key.

## 2. Sau nghiệm thu

```text
APPROVED -> IN_PROGRESS -> ACCEPTANCE_PENDING -> ACCEPTANCE_REVIEW
  -> ACCEPTED -> RECOGNIZED -> ARCHIVED
  -> NOT_ACCEPTED
```

- `ACCEPTANCE_PENDING`: chủ nhiệm đã nộp hồ sơ nghiệm thu.
- `ACCEPTANCE_REVIEW`: văn phòng đã ghi nhận hồ sơ và hội đồng đang thẩm định.
- `ACCEPTED`: hội đồng PASS và có xếp loại hợp lệ.
- `NOT_ACCEPTED`: hồ sơ FAIL, không lưu rating.
- `CANCELLED` và `TERMINATED`: hành động nghiệp vụ đã được duyệt.

## 3. Điều chỉnh đề tài

Enum bắt buộc:

| Enum | Nội dung |
|---|---|
| `MEMBERS_ROLES` | Thành viên và vai trò |
| `OBJECTIVES_METHOD_TASKS` | Mục tiêu, phương pháp, nhiệm vụ |
| `TIMELINE_MILESTONES` | Thời gian và mốc tiến độ |
| `BUDGET_OUTPUTS` | Kinh phí và sản phẩm |
| `LOCATION_UNIT` | Địa điểm hoặc đơn vị |
| `ETHICS` | Nội dung ảnh hưởng đạo đức |
| `RESULT_DECISION_IMPACT` | Nội dung ảnh hưởng kết quả hoặc quyết định |

Đề nghị điều chỉnh lưu snapshot trước/sau, loại điều chỉnh, lý do, minh chứng, kết luận đạo đức và quyết định. Phiên bản đã nộp không ghi đè.

## 4. Ma trận chỉ tiêu báo cáo

| Phân hệ | Chỉ tiêu đúng | Đơn vị đếm |
|---|---|---|
| NCKH | Đề tài công nhận theo kết luận hiệu lực | Một dòng một `project_id` ở trạng thái `RECOGNIZED`/`ARCHIVED` |
| Đào tạo ngoài viện | Học viên và lượt hồ sơ | Learner distinct và enrollment distinct |
| Cán bộ đi học | Cán bộ và lượt đi học | Staff distinct và outbound nomination/plan distinct |
| Chỉ đạo tuyến | Địa phương, lượt tham dự, người tham dự | Province distinct, registration/attendance distinct, person distinct |

Báo cáo tổng hợp và báo cáo chi tiết phải dùng cùng filter năm và cùng phạm vi RBAC/ABAC.

## 5. Ma trận kiểm thử liên phân hệ

| Ca | Kết quả mong đợi |
|---|---|
| Một tài khoản vừa là PI và thành viên | Chỉ truy cập hồ sơ được phân công; không bị tạo tài khoản theo phân hệ |
| OTP đăng nhập | Phiên mới yêu cầu OTP khi cấu hình production bật |
| Quyền giảm bậc/thu hồi ủy quyền | API lập tức từ chối, phiên hiện hành không tự mở rộng quyền |
| Sign callback trùng | Chỉ ghi một kết quả; không tạo bản sao/submission |
| Callback sai hash | `SIGN_FAILED`, không chuyển `SIGNED` |
| Ban hành nhưng chưa phát hành | Trạng thái `ISSUED`, đề tài `RECOGNIZED`, chưa tạo thông báo phát hành |
| Phát hành trùng hai lần | Không nhân đôi recipient hoặc thông báo |
| Thành viên tải bản ký | Chỉ recipient của quyết định; ghi DOWNLOADED |
| User không được phát hành tải | 403 |
| Lưu trữ | Chỉ từ `PUBLISHED`; lưu snapshot và tệp bất biến |
| Report research | Một đề tài chỉ đếm một lần dù nhiều thành viên |
| Report outreach | Province distinct, lượt và person không cộng sai |
| Export | Chỉ khi có report.export, sau khi áp dụng cùng scope |
| Audit toàn luồng | Tạo vết append-only cho action, actor, entity, thời điểm |

## 6. Phần cần xác nhận bên ngoài

Chưa khóa thực thi ký số thật cho tới khi có nhà cung cấp, API, môi trường UAT, certificate/test signer và callback.
Các mục sau vẫn là `[CXN]`: mẫu quyết định, thẩm quyền ký, quy trình cấp số, thang điểm, hạn lưu trữ, RPO/RTO và tải chính thức.
