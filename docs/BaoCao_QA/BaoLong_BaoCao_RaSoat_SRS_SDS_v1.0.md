# Báo cáo Rà soát Đối chiếu SRS v2.1 ↔ SDS v1.1 ↔ Use Case & Code Sprint 1

- **Dự án:** Website & CMS Tổng Công ty Cổ phần Bảo hiểm Bảo Long (`N5-Django`)
- **Người thực hiện:** Huỳnh Vương Thanh Nhã (BA / QA chính)
- **Tài liệu đối chiếu:**
  - `DjangoNangCao_SRS_v2.1.docx` (mã `SDLC-SRS-BAOLONG-CMS-V2.1`, ngày 03/12/2026)
  - `DjangoNangCao_SDS_v1.1.docx` (mã `SDLC-SDS-BAOLONG-CMS-V1.1`, ngày 03/12/2026)
  - Code thực tế trên nhánh `origin/develop` (MOD-01 `core`) và `origin/feature/pages-about` (MOD-02 `pages`)

---

## 1. Kết quả đối chiếu tổng thể (SRS v2.1 ↔ SDS v1.1 ↔ UC-001 → UC-021)

| Hạng mục đối chiếu | SRS v2.1 | SDS v1.1 | Trạng thái khớp |
| :--- | :--- | :--- | :--- |
| Yêu cầu chức năng (FR) | 55 FR (`FR-001` → `FR-055`: 45 Must, 9 Should, 1 Could; S1=18, S2=17, S3=20) | Chương 9 RTM liệt kê đủ 55 FR (`FR-001` → `FR-055`) | **Khớp 100%** |
| Use Case (UC) | 21 UC (`UC-001` → `UC-021`, đã thêm `UC-021` cho `FR-055`) | Chương 9 RTM đã gắn `UC-001` → `UC-021` | **Khớp 100%** |
| Mô hình dữ liệu (DB) | 21 model tự xây (`DB-01` → `DB-21`, 9 app có model + `search`) + bảng Django | Chương 7 đặc tả đủ 21 bảng (`DB-01` → `DB-21`) + bảng Django | **Khớp 100%** |
| Điểm mở kỹ thuật (OI) | Mục 10.2 chốt `OI-01` → `OI-09` | Mục 10.4 chốt `OI-01` → `OI-09` | **Khớp 100%** |
| Ma trận phân quyền (AR) | Mục 3.2 (1 Superuser + 4 Group, dùng `User/Group/Permission/LogEntry`) | Mục 2.3 (mô tả cài đặt `ModelAdmin` cho các quy tắc `AR-001` → `AR-006`) | **Khớp (có 1 điểm cần làm rõ ở mục 2)** |
| Số module / App | 10 app (`core`, `pages`, `products`, `news`, `investors`, `reports`, `careers`, `network`, `contact`, `search`) | 10 module (`MOD-01` → `MOD-10`) khớp 1-1 | **Khớp 100%** |

---

## 2. Rà soát Use Case (UC-001 → UC-021) & Các điểm cần đồng bộ giữa SRS v2.1 và SDS v1.1

### 2.1. Kiểm tra tính đầy đủ của 21 Use Case
- **Khách truy cập (`UC-001` → `UC-009`):** Bao phủ đầy đủ website chính và microsite BCTN (`MAIN` và `BCTN`), gồm trang chủ/giới thiệu, sản phẩm, tin tức, nhà đầu tư/BCTN năm, BCTN trực tuyến, mạng lưới, ứng tuyển, biểu mẫu liên hệ/đại lý/tổn thất, tìm kiếm toàn site.
- **Quản trị & Tác nhân ngoài (`UC-010` → `UC-021`):** Bao phủ đăng nhập/quên mật khẩu, quản lý tài khoản/nhóm, cấu hình/menu/banner, trang/khối nội dung, sản phẩm, tin tức, BCTN/tài liệu NĐT, tuyển dụng/hồ sơ, xử lý biểu mẫu, mạng lưới, Dashboard/nhật ký và SEO/sitemap (`UC-021` có Googlebot).
- Mọi FR (`FR-001` → `FR-055`) đều đã có ít nhất 1 UC tương ứng trong Bảng 6.1 và RTM Chương 9.

### 2.2. Các điểm sai lệch nhỏ / cần làm rõ giữa SRS v2.1 và SDS v1.1

| STT | Điểm đối chiếu | SRS v2.1 | SDS v1.1 / Thực tế tài liệu | Mức độ | Khuyến nghị xử lý cho BA / QA |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | **Quyền xem `LogEntry` (`AR-002` vs Bảng 3.2)** | Bảng 3.2 ghi `admin.LogEntry`: `QT = V`, `4 nhóm còn lại = V*` (*"chỉ thấy thao tác của chính mình ở khối Thao tác gần đây trên Dashboard"*). Nhưng `UC-020` (4a) và `AR-002` ghi *"Chỉ Superuser xem trang Nhật ký thao tác"*. | SDS 2.3 ghi `LogEntryAdmin: has_view_permission = is_superuser`. | Trung bình | QA cần tách 2 test case riêng: (1) 4 Group thường **bị chặn 403** tại `/admin/admin/logentry/`; (2) trên `/admin/` (Dashboard), 4 Group thường **chỉ thấy thao tác của chính mình**. |
| 2 | **Quyền `SiteSetting` trong `UC-012` vs Bảng 3.2** | Bảng 3.2 ghi `core.SiteSetting`: `QT = VC`, `BT (Biên tập nội dung) = V` (chỉ xem). Nhưng `UC-012` liệt kê tác nhân *"Quản trị viên; Biên tập viên (menu, banner)"*. | SDS RTM gắn `UC-012` cho `FR-006`, `FR-007`, `FR-008`. | Thấp | Xác nhận khi test 5 tài khoản: `Biên tập nội dung` **chỉ xem** `SiteSetting` (không sửa được), chỉ sửa được `MenuItem` và `Banner`. |
| 3 | **Giới hạn dung lượng PDF `InvestorDocument` (`VR-010`)** | `FR-029` ghi tệp PDF `≤ 50 MB`, nhưng `VR-010` (mục 8.1) liệt kê thiếu `InvestorDocument` (chỉ ghi CV 5 MB, sản phẩm 20 MB, biểu mẫu 10 MB, BCTN 100 MB). | SDS `DB-16` ghi `pdf ≤ 50 MB`. | Thấp | Bổ sung kiểm tra `PDF ≤ 50 MB` cho `InvestorDocument` vào bộ test `VR-010` của QA dữ liệu. |
| 4 | **`Banner` có video nhưng vẫn bắt buộc `image`?** | `FR-008` / `VR-006` yêu cầu ảnh `jpg/png/webp ≤ 5 MB`, video `mp4 ≤ 30 MB`. | SDS `DB-03` để `image NOT NULL` và ghi *"Video nền (nếu có thì ưu tiên hơn ảnh)"*. | Thấp | Xác nhận `image` bắt buộc nhập (làm poster/fallback ngay cả khi có video). |
| 5 | **`DataTable` `columns_en` vs `DataRow.values`** | `VR-009` kiểm tra `len(DataRow.values) == số cột của DataTable`. | SDS `DB-08` chỉ nhắc `len(values) = len(table.columns_vi)`. | Trung bình | Bổ sung rule ở `DataTable.clean()`: nếu `columns_en` không rỗng thì `len(columns_en) == len(columns_vi)` để tránh lệch cột khi chuyển sang `/en/`. |
| 6 | **Đường dẫn tài liệu Plan & Known Issues** | `NFR-007` ghi `docs/plan-*.md` và `KNOWN_ISSUES.md`. | `AGENTS.md` và `docs/KeHoach/README.md` dùng `docs/KeHoach/Sprint_<x>/<JIRA-KEY>_<mô-tả>.md` và `docs/known-issues/<module>.md`. | Thấp | Thống nhất theo `AGENTS.md` (đã áp dụng trên repo); cập nhật câu chữ ở SRS/SDS khi có dịp chỉnh sửa. |
| 7 | **Phụ thuộc chéo `EPIC-06` và `EPIC-07` ở Sprint 2** | `EPIC-06` (`investors, reports`) đặt ở nhánh `feature/news-investors` (S2), còn `EPIC-07` (`reports, pages`) ở `feature/annual-report` (S2–S3). | SDS `MOD-05` (`investors`) phụ thuộc `reports` (`AnnualReport`). | Trung bình | Nhóm trưởng cần thống nhất vị trí merge model `AnnualReport` trước khi `investors` liên kết sang để tránh xung đột nhánh. |

---

## 3. Đối chiếu SRS/SDS với Code Sprint 1 hiện tại (`origin/develop` & `origin/feature/pages-about`)

> [!WARNING]
> Khi kiểm tra trực tiếp mã nguồn Sprint 1 đã đẩy lên repo (`origin/develop` cho `MOD-01 core` và `origin/feature/pages-about` cho `MOD-02 pages`), phát hiện **nhiều sai lệch kiến trúc và nghiệp vụ nghiêm trọng** so với SRS v2.1 & SDS v1.1. QA/BA cần báo cáo ngay cho Nhóm trưởng (Kiệt) để quyết định **chỉnh code theo SRS/SDS** hoặc **cập nhật ngược SRS/SDS** trước khi nghiệm thu Sprint 1.

### 3.1. Sai lệch ở `MOD-01 core` (`origin/develop`)

| STT | Hạng mục | Yêu cầu SRS v2.1 / SDS v1.1 | Code hiện tại trên `origin/develop` | Mức độ |
| :--- | :--- | :--- | :--- | :--- |
| 1 | **4 Group phân quyền (`setup_groups.py`)** | `Biên tập nội dung`, `Quan hệ cổ đông`, `Nhân sự`, `Chăm sóc khách hàng` (cộng `Superuser` = Quản trị viên) và gán permission đúng Ma trận SRS 3.2. | Tạo 4 tên khác: `Ban Biên Tập`, `Quản Trị Sản Phẩm & Mạng Lưới`, `Bộ Phận Tuyển Dụng & CSKH`, `Quản Trị Hệ Thống` (gán `Permission.objects.all()`), **chưa gán permission cho 3 nhóm đầu**. | **Nghiêm trọng (Blocker test phân quyền)** |
| 2 | **Số lượng & trường Model của `core`** | Đúng **3 model** (`DB-01 SiteSetting`, `DB-02 MenuItem`, `DB-03 Banner`), cả 3 đều có cột `site` (`MAIN`/`BCTN`). `SiteSetting` có `site_name`, `footer_text`, `seo_title`, `seo_description`, `og_image`, `analytics_id`. `MenuItem` có `location` (`TOPBAR`/`HEADER`/`FOOTER`) và FK `page`. | Có **6 model** (`SiteSetting`, `MenuItem`, `Banner` + **3 model phát sinh**: `FAQ`, `PageBanner`, `CTABlock`). **Thiếu cột `site`** trên cả 3 model; `SiteSetting` dùng `company_name`, thiếu nhóm trường SEO và `footer_text`; `MenuItem` thiếu FK `page`. | **Nghiêm trọng** |
| 3 | **`LogEntryAdmin` (`AR-002`)** | Chỉ Superuser mới xem được trang danh sách `LogEntry` (`has_view_permission = is_superuser`), không ai thêm/sửa/xóa được. | `LogEntryAdmin` đã chặn add/change/delete, nhưng **chưa chặn `has_view_permission` cho non-superuser**. | **Cao** |
| 4 | **`Banner.clean()` (`VR-006`) & `validators.py`** | `end_at > start_at` (không được bằng nhau); ảnh Banner `jpg/png/webp ≤ 5 MB`; video Banner chỉ `mp4 ≤ 30 MB` (`OI-05`). | `Banner.clean()` kiểm tra `start_at > end_at` (vẫn cho phép bằng nhau). `validators.py` cho phép ảnh tới `10 MB` (kể cả `.svg`, `.gif`) và video `.webm`. | **Trung bình** |
| 5 | **Hết hạn phiên 30 phút (`FR-001`)** | `SESSION_COOKIE_AGE = 1800`, `SESSION_SAVE_EVERY_REQUEST = True`. | Chưa khai báo 2 biến này trong `config/settings/base.py`. | **Trung bình** |
| 6 | **Endpoint tải file riêng tư (`API-025`, `AR-004`)** | `/admin/private/<app>/<model>/<id>/<field>/` kiểm tra `is_staff` + `user.has_perm('<app>.view_<model>')`. | `/private/<path:file_path>` chỉ kiểm tra `is_staff or is_superuser`, chưa kiểm tra quyền theo từng model. | **Trung bình (ảnh hưởng Sprint 3)** |
| 7 | **Cấu hình Cache (`OI-04`)** | Đọc biến `CACHE_URL` (hỗ trợ `redis://`, `dbcache://`, `locmemcache://`). | `base.py` đọc `REDIS_URL`, chưa hỗ trợ `CACHE_URL` / `dbcache://`, có thêm `CLOUDINARY_URL` ngoài SRS/SDS. | **Thấp** |
| 8 | **Dashboard Admin (`FR-054` / `UC-020`)** | `templates/admin/index.html` có thẻ đếm việc cần làm theo quyền và bảng "Thao tác gần đây" lọc theo user. | Chưa có `templates/admin/index.html` (chỉ mới có `templates/admin/base_site.html`). | **Trung bình (FR-054 ở S3 nhưng UC-020 liên quan S1)** |

### 3.2. Sai lệch ở `MOD-02 pages` (`origin/feature/pages-about`)

| STT | Hạng mục | Yêu cầu SRS v2.1 / SDS v1.1 | Code hiện tại trên `origin/feature/pages-about` | Mức độ |
| :--- | :--- | :--- | :--- | :--- |
| 1 | **Kiến trúc Page Builder 5 model (`DB-04` → `DB-08`)** | Dùng 5 model chung: `Page`, `Section` (13 layout), `SectionItem`, `DataTable`, `DataRow` — dùng chung cho cả website chính (`MAIN`) và microsite BCTN (`BCTN`). | Đang dùng 5 model tách lẻ kiểu cũ: `StaticPage`, `CoreValue`, `HistoryMilestone`, `Leader`, `Award` — không có `Section`, `SectionItem`, `DataTable`, `DataRow`, không có `site`/`report`. | **Nghiêm trọng (Blocker EPIC-03 & EPIC-07)** |
| 2 | **URL định tuyến trang (`API-002`, `FR-011`)** | `/<slug>/` và `/<parent>/<slug>/` (theo cây `Page.parent`), hỗ trợ `?preview=1` chỉ cho `is_staff` (`FR-017`, `AR-005`). | Dùng URL cố định `/gioi-thieu/`, `/gioi-thieu/lich-su/`, `/gioi-thieu/ban-lanh-dao/`, `/gioi-thieu/giai-thuong/`, `/trang/<slug>/`; chưa có `?preview=1` cho `is_staff`. | **Cao** |
| 3 | **Ràng buộc `ON DELETE PROTECT` (`BR-008`)** | Trang có trang con (`parent`) không xóa được; khối/phần tử xóa `CASCADE`. | `StaticPage` không có `parent`, không có `Section` inline. | **Cao** |

---

## 4. Hành động đề xuất ngay trước khi chạy Test Sprint 1
1. **Họp chốt nhanh với Nhóm trưởng (Kiệt) & Dev `pages` (Đô):**
   - Xác nhận hướng xử lý đối với `setup_groups.py`, `core` (thêm `site`, SEO, chốt lại 3 model phát sinh `FAQ/PageBanner/CTABlock` có giữ hay gộp vào `Page/Section`?) và `pages` (chuyển sang `Page/Section/SectionItem/DataTable/DataRow` theo SRS v2.1 hay cập nhật SRS/SDS?).
2. **Cập nhật ngay `setup_groups.py` & `LogEntryAdmin`:** Đây là điều kiện tiên quyết để chạy **Checklist phân quyền 5 tài khoản** ở tài liệu đính kèm.
3. **Chạy bộ Test Plan & Checklist Sprint 1** (hai tài liệu đi kèm) và ghi nhận bug trên GitHub Issues theo nhãn `bug`.
