# Checklist Nghiệm thu Giao diện & Phân quyền 5 Tài khoản (Sprint 1)

- **Người thực hiện:** Huỳnh Vương Thanh Nhã (BA / QA chính)
- **Căn cứ đặc tả:** SRS v2.1 (Mục 2.3, 3.1, 3.2, 4.2, 8.1, 9.2, NFR-001/002/005/008) & SDS v1.1 (Mục 2.3, 4.1–4.3, 10.2)

---

## PHẦN A — CHECKLIST NGHIỆM THU GIAO DIỆN (UI/UX, RESPONSIVE, SONG NGỮ & ACCESSIBILITY)

### A.1. Chuẩn chung toàn hệ thống & Thương hiệu (`SDS 4.1`, `NFR-005`, `NFR-008`)
| Mã | Hạng mục kiểm tra | Tiêu chí đạt | Desktop (`≥1366px`) | Mobile (`360px`–`390px`) | Ghi chú / Kết quả |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **UI-01** | Màu sắc & Font chữ thương hiệu | Đúng màu chủ đạo Bảo Long (xanh `#00529B`, vàng kim/đỏ cam điểm nhấn); font sans-serif đồng bộ, hiển thị đầy đủ tiếng Việt UTF-8 không lỗi dấu | [ ] | [ ] | |
| **UI-02** | Responsive không vỡ khung (`≥ 360px`) | Không xuất hiện thanh cuộn ngang ngoài ý muốn (`overflow-x`), chữ/nút không tràn khung, ảnh giữ đúng tỷ lệ | [ ] | [ ] | |
| **UI-03** | Bố cục Header & Menu đa cấp (`SC-001`) | Hiển thị Logo (từ `SiteSetting`), Hotline (`tel:`), ô Tìm kiếm, nút đổi ngôn ngữ `VN/EN`, nút chuyển `BCTN`/`Admin`; Menu 3 cấp mở mượt trên Desktop và thu gọn (hamburger/accordion) trên Mobile | [ ] | [ ] | |
| **UI-04** | Bố cục Footer (`SC-001`) | Đúng cột menu `FOOTER` từ DB, thông tin trụ sở, hotline, email, liên kết mạng xã hội (`Facebook`, `YouTube`, `Zalo`, `LinkedIn`), dòng bản quyền | [ ] | [ ] | |
| **UI-05** | Song ngữ `VI` ↔ `EN` (`FR-010`) | Chuyển từ VI sang `/en/...` và từ `/en/...` về VI giữ nguyên trang; toàn bộ nhãn cứng dùng `{% trans %}` đã dịch đủ; trường `_en` bỏ trống tự fallback về `_vi` | [ ] | [ ] | |
| **UI-06** | Khả năng truy cập (`WCAG 2.1 AA`, `NFR-005`) | Độ tương phản chữ/nền đọc rõ; mọi thẻ `<img>` có thuộc tính `alt`; tab/accordion điều hướng được bằng bàn phím (`Tab`, `Enter`); tôn trọng `prefers-reduced-motion` | [ ] | [ ] | |
| **UI-07** | Tối ưu hình ảnh & video (`NFR-001`, `OI-05`) | Ảnh có `loading="lazy"` (trừ hero đầu trang); video hero `muted autoplay loop playsinline preload="metadata"` kèm ảnh poster; không vỡ giao diện khi thiếu ảnh/video | [ ] | [ ] | |
| **UI-08** | Trang lỗi tùy biến (`NFR-004`, `SDS 8.1`) | Thử URL sai → ra trang `404` mang giao diện Bảo Long có nút quay lại trang chủ (không hiện màn hình debug Django khi `DEBUG=False`) | [ ] | [ ] | |

### A.2. Giao diện Website chính — Trang chủ & Trang Giới thiệu (`SC-001`, `SC-002`)
| Mã | Hạng mục kiểm tra | Tiêu chí đạt | Kết quả (`Pass/Fail`) | Ghi chú |
| :--- | :--- | :--- | :--- | :--- |
| **UI-09** | Slider Banner Trang chủ (`FR-008`) | Slider (`Swiper` hoặc CSS) chuyển slide mượt, nút CTA dẫn đúng `link_url`, ảnh mobile (`image_mobile`) tự dùng trên màn hình nhỏ (nếu có) | [ ] | |
| **UI-10** | Khối nội dung Trang chủ (`FR-015`) | Các khối (`STATS`, `CARDS`, `LOGOS`, `CTA`, sản phẩm/tin nổi bật nếu đã có) hiển thị đúng thứ tự `sort_order`; số liệu đếm (`CountUp.js` + `IntersectionObserver`) chạy khi cuộn tới | [ ] | |
| **UI-11** | Trang Giới thiệu & Trang con (`FR-016`) | Có breadcrumb, thanh điều hướng trang con bên trái (Desktop) / gập gọn (Mobile), render đúng 100% dữ liệu từ DB (giá trị cốt lõi, lịch sử timeline, giải thưởng, ban lãnh đạo) | [ ] | |
| **UI-12** | Popup Tiểu sử Ban lãnh đạo (`UC-001 6a`) | Bấm vào thẻ lãnh đạo mở popup hiển thị ảnh, chức vụ, tiểu sử sạch (đã sanitize `nh3`); đóng popup bằng nút `×`, phím `Esc` hoặc click nền ngoài | [ ] | |
| **UI-13** | Trang Chính sách / FAQ (`FR-018`) | Bố cục rõ ràng dễ đọc; khối `ACCORDION` mở/đóng từng mục mượt mà | [ ] | |
| **UI-14** | Nút nổi hỗ trợ nhanh (Floating Actions) | Nút Lên đầu trang cuộn mượt; nút Hotline `tel:`, Tư vấn, Zalo hiển thị gọn không che mất nội dung chính trên Mobile `360px` | [ ] | |

### A.3. Giao diện Trang Quản trị Django Admin (`SC-015` → `SC-021`, `NFR-005`)
| Mã | Hạng mục kiểm tra | Tiêu chí đạt | Kết quả (`Pass/Fail`) | Ghi chú |
| :--- | :--- | :--- | :--- | :--- |
| **UI-15** | Thương hiệu & Việt hóa Admin (`SC-015`, `SC-016`) | Trang Login & Header Admin có logo Bảo Long, tiêu đề tiếng Việt (`Quản trị Bảo hiểm Bảo Long`), favicon chuẩn; tên app/model/trường hiển thị tiếng Việt có dấu rõ ràng (`Meta.verbose_name`) | [ ] | |
| **UI-16** | Tab song ngữ `modeltranslation` (`SC-018`) | Trên form sửa của các model đa ngôn ngữ, các trường dịch hiển thị tách bạch rõ hai ngôn ngữ (`Tiếng Việt [vi]` / `English [en]`), trường `_vi` đánh dấu bắt buộc | [ ] | |
| **UI-17** | Trình soạn thảo CKEditor 5 (`OI-03`) | Toolbar rút gọn hiển thị đúng (heading, bold, italic, link, list, blockquote, table, upload ảnh); tải ảnh vào `media/editor/` thành công | [ ] | |
| **UI-18** | Danh sách đối tượng (`changelist`, `SC-017`) | Đủ `list_display`, `list_filter` bên phải, `search_fields`, phân trang `≤ 50` dòng/trang | [ ] | |
| **UI-19** | Sửa trang + khối inline & Xem trước (`SC-018`, `SC-019`) | Sửa `Section` inline có cột `sort_order`, `is_active`, link sửa chi tiết; có `help_text` hướng dẫn kích thước ảnh; có nút "Xem trước" (`?preview=1`) | [ ] | |
| **UI-20** | Hiển thị lỗi form & thông báo (`NFR-005`) | Thông báo thành công (`django.contrib.messages`) rõ ràng; lỗi nhập liệu hiển thị đỏ ngay dưới trường lỗi và giữ nguyên dữ liệu đã nhập | [ ] | |

---

## PHẦN B — CHECKLIST KIỂM THỬ PHÂN QUYỀN 5 TÀI KHOẢN (`SRS 3.2`, `AR-001` → `AR-006`)

### B.1. Thiết lập 5 tài khoản kiểm thử mẫu
> [!IMPORTANT]
> Trước khi chạy bảng kiểm thử dưới đây, đảm bảo `python manage.py setup_groups` tạo đúng **4 Group chuẩn theo SRS v2.1 mục 3.2** (đã ghi nhận bug sai lệch tên Group ở báo cáo đối chiếu).

| STT | Tên tài khoản mẫu | Cấu hình Django (`auth_user`) | Group gán (`auth_group`) | Vai trò nghiệp vụ |
| :--- | :--- | :--- | :--- | :--- |
| **TK-01** | `qa_admin` | `is_superuser=True, is_staff=True, is_active=True` | *(Không cần Group)* | **Quản trị viên (QT)** |
| **TK-02** | `qa_editor` | `is_superuser=False, is_staff=True, is_active=True` | `Biên tập nội dung` **(BT)** | **Biên tập viên nội dung** |
| **TK-03** | `qa_ir` | `is_superuser=False, is_staff=True, is_active=True` | `Quan hệ cổ đông` **(QHCĐ)** | **Nhân viên quan hệ cổ đông** |
| **TK-04** | `qa_hr` | `is_superuser=False, is_staff=True, is_active=True` | `Nhân sự` **(NS)** | **Nhân viên nhân sự** |
| **TK-05** | `qa_cskh` | `is_superuser=False, is_staff=True, is_active=True` | `Chăm sóc khách hàng` **(CSKH)** | **Nhân viên chăm sóc khách hàng** |

*(Tài khoản kiểm tra âm tính bổ sung: `qa_inactive` với `is_active=False` và `qa_nonstaff` với `is_staff=False` → cả 2 phải bị chặn ở `/admin/login/` theo `AR-001`).*

### B.2. Ma trận kiểm thử chi tiết từng Model × 5 Tài khoản
Quy ước ký hiệu theo SRS 3.2:
- **V** = View (xem danh sách + chi tiết chỉ đọc) | **A** = Add | **C** = Change | **D** = Delete | **P** = `news.publish_article`
- **V\*** = Chặn `403` khi mở `/admin/admin/logentry/`, chỉ thấy thao tác của chính mình ở khối "Thao tác gần đây" trên Dashboard `/admin/`.
- **— (Ô trống)** = Không hiển thị trên menu Admin **VÀ** trả về `403 Forbidden` khi gõ URL trực tiếp `/admin/<app>/<model>/`.

> **Cách test mỗi ô:** (1) Kiểm tra menu Admin có hiện/ẩn đúng model không; (2) Kiểm tra nút Thêm/Sửa/Xóa trên UI; (3) Thử truy cập thẳng URL `/admin/<app>/<model>/add/` hoặc `.../change/` hoặc `.../delete/` để chắc chắn backend trả `403` chứ không chỉ ẩn nút trên giao diện!

| STT | Model (`app.Model`) | Phạm vi Sprint | TK-01 (`QT`) | TK-02 (`BT`) | TK-03 (`QHCĐ`) | TK-04 (`NS`) | TK-05 (`CSKH`) | Kết quả (`Pass/Fail`) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `auth.User`, `auth.Group` | **S1** | `VACD` | `—` (`403`) | `—` (`403`) | `—` (`403`) | `—` (`403`) | [ ] |
| 2 | `admin.LogEntry` (`AR-002`) | **S1** | `V` (chỉ đọc) | `V*` (`403` list) | `V*` (`403` list) | `V*` (`403` list) | `V*` (`403` list) | [ ] |
| 3 | `core.SiteSetting` (`BR-001`) | **S1** | `VC` (ẩn A/D) | `V` (chỉ đọc) | `—` (`403`) | `—` (`403`) | `—` (`403`) | [ ] |
| 4 | `core.MenuItem`, `core.Banner` | **S1** | `VACD` | `VACD` | `—` (`403`) | `—` (`403`) | `—` (`403`) | [ ] |
| 5 | `pages.*` (site `MAIN`, `AR-006`) | **S1** | `VACD` | `VACD` | `V` (chỉ đọc) | `—` (`403`) | `—` (`403`) | [ ] |
| 6 | `reports.ReportPage` (proxy `BCTN`) + khối con | **S2** *(khung S1)* | `VACD` | `V` (chỉ đọc) | `VACD` | `—` (`403`) | `—` (`403`) | [ ] |
| 7 | `reports.AnnualReport` | **S2** | `VACD` | `V` (chỉ đọc) | `VACD` | `—` (`403`) | `—` (`403`) | [ ] |
| 8 | `investors.InvestorDocument` | **S2** | `VACD` | `V` (chỉ đọc) | `VACD` | `—` (`403`) | `—` (`403`) | [ ] |
| 9 | `products.*` | **S2** | `VACD` | `VACD` | `—` (`403`) | `—` (`403`) | `V` (chỉ đọc) | [ ] |
| 10 | `news.Category` | **S2** | `VACD` | `VACD` | `—` (`403`) | `—` (`403`) | `—` (`403`) | [ ] |
| 11 | `news.Article` (`AR-003`) | **S2** | `VACDP` | `VACDP` | `VAC` *(chỉ DRAFT)* | `VAC` *(chỉ DRAFT)* | `—` (`403`) | [ ] |
| 12 | `careers.JobPosting` | **S3** | `VACD` | `—` (`403`) | `—` (`403`) | `VACD` | `—` (`403`) | [ ] |
| 13 | `careers.JobApplication` (`AR-004`) | **S3** | `VACD` | `—` (`403`) | `—` (`403`) | `VC` (tải CV OK) | `—` (`403`) | [ ] |
| 14 | `network.Province`, `network.Branch` | **S3** | `VACD` | `VACD` | `V` (chỉ đọc) | `—` (`403`) | `V` (chỉ đọc) | [ ] |
| 15 | `contact.ContactRequest` (`CONTACT/CONSULT/CLAIM/FEEDBACK`) | **S3** | `VCD` (ẩn A) | `—` (`403`) | `—` (`403`) | `—` (`403`) | `VC` (ẩn A/D) | [ ] |
| 16 | `contact.AgentRegistration` (proxy `AGENT`) | **S3** | `VCD` (ẩn A) | `—` (`403`) | `—` (`403`) | `VC` (ẩn A/D) | `V` (chỉ đọc) | [ ] |

### B.3. Các bài kiểm tra phân quyền đặc thù (`AR-001` → `AR-006`)
| Mã kiểm tra | Quy tắc | Kịch bản kiểm tra cụ thể | Kết quả mong đợi | Trạng thái |
| :--- | :--- | :--- | :--- | :--- |
| **RBAC-01** | `AR-001` | Đăng nhập bằng `qa_inactive` (`is_active=False`) và `qa_nonstaff` (`is_staff=False`) tại `/admin/login/` | Cả 2 bị từ chối đăng nhập, không cấp session vào Admin | [ ] |
| **RBAC-02** | `AR-002` | `TK-02..05` truy cập trực tiếp `/admin/auth/user/`, `/admin/auth/group/`, `/admin/admin/logentry/`; `TK-01` thử POST xóa `LogEntry` | `TK-02..05` nhận `403`; `TK-01` cũng bị chặn `403` khi thêm/sửa/xóa `LogEntry` | [ ] |
| **RBAC-03** | `AR-003` | `TK-03` (`QHCĐ`) hoặc `TK-04` (`NS`) sửa `Article`: kiểm tra trường `status`, `published_at` trên UI và thử giả mạo POST `status=PUBLISHED` | Trên UI 2 trường bị `readonly`; nếu giả mạo POST `status=PUBLISHED`, `save_model`/form từ chối giữ nguyên `DRAFT` | [ ] |
| **RBAC-04** | `AR-004` | Truy cập URL `/admin/private/<app>/<model>/<id>/<field>/` bằng: (a) khách chưa đăng nhập, (b) `TK-02` (`BT`) không có quyền xem `JobApplication`, (c) `TK-04` (`NS`) có quyền `view_jobapplication` | (a) `302` về trang login; (b) `403 Forbidden`; (c) `200 OK` tải được file CV | [ ] |
| **RBAC-05** | `AR-005` | Truy cập `/<slug-nhap>/?preview=1` bằng: (a) khách chưa đăng nhập, (b) user đã login nhưng `is_staff=False`, (c) `TK-02` (`is_staff=True`) | (a) & (b) trả `404`; (c) trả `200 OK` hiển thị bản xem trước | [ ] |
| **RBAC-06** | `AR-006` | `TK-02` (`BT`) mở `/admin/pages/page/` và thử gõ URL `/admin/pages/page/<id-trang-BCTN>/change/`; `TK-03` (`QHCĐ`) mở `/admin/reports/reportpage/` và thử gõ URL ID trang `MAIN` | `get_queryset()` lọc đúng `site`: `TK-02` không thấy/không mở được trang `BCTN` (`404`); `TK-03` không mở được trang `MAIN` (`404`) | [ ] |
| **RBAC-07** | `FR-054`, `UC-020` | Kiểm tra Dashboard `/admin/` của cả 5 tài khoản | Mỗi tài khoản chỉ thấy các thẻ đếm việc cần làm của model mình có quyền `view`; bảng "Thao tác gần đây" ở `TK-02..05` chỉ hiện log của chính user đó, `TK-01` thấy log của tất cả mọi người | [ ] |
