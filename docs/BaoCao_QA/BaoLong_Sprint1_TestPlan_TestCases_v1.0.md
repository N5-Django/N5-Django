# Test Plan & Bộ Test Case Khung — Sprint 1 (`MOD-01 core`, `MOD-02 pages`)

- **Người lập:** Huỳnh Vương Thanh Nhã (BA / QA chính)
- **Phối hợp QA dữ liệu:** Nguyễn Anh Đô (kiểm thử chi tiết `VR` / `BR`)
- **Phạm vi Sprint 1:** `EPIC-01`, `EPIC-02`, `EPIC-03` (`FR-001` → `FR-018`: 15 Must, 3 Should)
- **Use Case liên quan:** `UC-001`, `UC-010`, `UC-011`, `UC-012`, `UC-013`, `UC-020`
- **Quy ước mã Test Case (theo SRS 9.1 / SDS Ch.9):** `TC-<FR>-<STT>` (ví dụ `TC-001-01`).

---

## 1. Kế hoạch kiểm thử Sprint 1 (Test Plan)

### 1.1. Mục tiêu & Phạm vi
- **Mục tiêu:** Xác nhận toàn bộ tính năng nền tảng (`MOD-01 core`: xác thực, phân quyền 4 Group + Superuser, `LogEntry`, `SiteSetting`, `MenuItem`, `Banner`, đa ngôn ngữ VI/EN, `SiteRouter`, `/healthz`) và trang nội dung (`MOD-02 pages`: `Page`, `Section`, `SectionItem`, `DataTable`, `DataRow`, xem trước, trang chủ & trang giới thiệu website chính) hoạt động đúng SRS v2.1 & SDS v1.1.
- **Không kiểm thử trong Sprint 1 (thuộc Sprint 2–3):** `products`, `news`, `investors`, chi tiết các trang chương `reports/bctn2025` (trừ định tuyến `SiteRouter` cơ bản), `careers`, `network`, `contact`, `search`.

### 1.2. Môi trường & Dữ liệu kiểm thử
- **Môi trường:** Nhánh `develop` trên local/staging (Python 3.12, Django 5.x, PostgreSQL 16, Redis/LocMemCache).
- **Tên miền test:** `http://localhost:8000` (MAIN) và `http://bctn2025.localhost:8000` (BCTN).
- **Dữ liệu mẫu bắt buộc:**
  - Chạy `python manage.py migrate` và `python manage.py setup_groups`.
  - Tạo 5 tài khoản mẫu (`superuser`, `editor_user`, `ir_user`, `hr_user`, `cskh_user`) đúng 4 Group chuẩn.
  - Seed dữ liệu mẫu: `SiteSetting` (MAIN, BCTN), `MenuItem` (Header 3 cấp, Footer, Topbar), `Banner` (còn hạn, hết hạn, tương lai), `Page` (`home`, `gioi-thieu`, trang con, trang nháp chưa xuất bản) kèm `Section`, `SectionItem`, `DataTable`, `DataRow`.

### 1.3. Chiến lược & Phân công thực thi
| Cấp độ test | Người phụ trách | Công cụ / Cách thực hiện | Tiêu chí đạt |
| :--- | :--- | :--- | :--- |
| **Unit & Integration test tự động** | Dev (`Kiệt` / `Đô`) viết; QA review | `python manage.py check`, `python manage.py test` (CI GitHub Actions) | 100% pass, độ phủ model + form `≥ 70%`, không lỗi `ruff` |
| **Kiểm thử quy tắc dữ liệu (`VR`, `BR`)** | QA dữ liệu (`Nguyễn Anh Đô`) | Django Admin + DB PostgreSQL + `TestCase` | Mỗi mã `VR`/`BR` có ít nhất 1 case hợp lệ + 1 case lỗi |
| **Kiểm thử chức năng, UI & Phân quyền 5 tài khoản** | QA chính (`Thanh Nhã`) | Trình duyệt Desktop (`≥ 1366px`) & Mobile (`360px`–`390px`), Postman/cURL cho status HTTP | 100% FR `Must` đạt; 0 lỗi `Critical`/`Blocker` |

### 1.4. Tiêu chí Vào / Ra (Entry & Exit Criteria)
- **Entry Criteria:** PR của `feature/core-common` và `feature/pages-about` đã vượt qua CI (`check` + `test`), đã merge vào `develop`, có dữ liệu mẫu và chốt xong danh sách sai lệch ở báo cáo rà soát SRS/SDS.
- **Exit Criteria:**
  - 100% test case cho `FR` mức `Must` (`15/15` FR) đạt `PASS`.
  - 100% test case phân quyền 5 tài khoản đạt `PASS`.
  - Số lỗi mức nghiêm trọng (`Critical`/`High`) còn mở = `0`; mọi lỗi phát hiện đã log lên GitHub Issues với nhãn `bug`.

---

## 2. Bộ Test Case Khung Sprint 1 (`FR-001` → `FR-018`)

> [!NOTE]
> Bảng dưới thiết kế theo đúng dải mã `TC-<FR>-<STT>` trong SDS Chương 9, bảo đảm mỗi FR có ít nhất 1 kịch bản **Đường chính (Happy Path)** và 1 kịch bản **Lỗi / Ràng buộc (`BR`/`VR`/`AR`)**.

### 2.1. EPIC-01 — Quản trị tài khoản, phân quyền & nhật ký (`MOD-01 core`)

| Mã TC | FR / UC / Quy tắc | Tên kịch bản kiểm thử | Điều kiện & Dữ liệu đầu vào | Các bước thực hiện | Kết quả mong đợi | Trạng thái |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-001-01** | `FR-001` / `UC-010` / `AR-001` | Đăng nhập / đăng xuất Admin hợp lệ | Tài khoản `is_active=True`, `is_staff=True` | 1. Mở `/admin/login/`<br>2. Nhập đúng username/password → Đăng nhập<br>3. Bấm Đăng xuất | Vào được Dashboard `/admin/`; phiên cookie có `HttpOnly`; đăng xuất xong hủy session, truy cập lại `/admin/` bị chuyển về login | [ ] |
| **TC-001-02** | `FR-001` / `UC-010` / `AR-001` | Chặn đăng nhập sai thông tin hoặc tài khoản không đủ điều kiện | User sai mật khẩu; User `is_active=False`; User `is_staff=False` | Thử đăng nhập lần lượt 3 trường hợp | Báo lỗi chung *"Vui lòng nhập đúng tên đăng nhập và mật khẩu..."*, không lộ tài khoản có tồn tại hay không; không vào được Admin | [ ] |
| **TC-001-03** | `FR-001` / `UC-010` / `BR-012` | Khóa tạm 15 phút khi đăng nhập sai 5 lần liên tiếp & hết hạn phiên 30 phút | Tài khoản nhân viên hợp lệ | 1. Nhập sai mật khẩu 5 lần liên tiếp từ cùng IP/tài khoản<br>2. Thử nhập đúng mật khẩu ở lần thứ 6<br>3. (Case phụ) Kiểm tra `SESSION_COOKIE_AGE = 1800` | Lần 6 bị chặn (HTTP 403 / thông báo khóa tạm 15 phút); phiên tự hết hạn sau 30 phút không thao tác | [ ] |
| **TC-002-01** | `FR-002` / `UC-011` / `AR-002` | Superuser tạo, sửa và khóa (`is_active=False`) tài khoản nhân viên | Đã đăng nhập `Superuser` | 1. Vào Người dùng → Thêm User có email, tick `is_staff`, mật khẩu hợp lệ<br>2. Sửa User vừa tạo, bỏ tick `is_active` | Lưu thành công, nhãn Admin tiếng Việt; User bị khóa không đăng nhập được nữa nhưng `LogEntry` cũ vẫn giữ nguyên | [ ] |
| **TC-002-02** | `FR-002` / `UC-011` / `AR-002` | Kiểm tra password validator & chặn non-Superuser vào quản lý User | Mật khẩu yếu (`12345678`, `< 8` ký tự); tài khoản thuộc Group thường | 1. Superuser tạo User với mật khẩu yếu<br>2. Đăng nhập bằng Group thường, truy cập `/admin/auth/user/` | Form báo lỗi validator; Group thường không thấy mục Người dùng và nhận `403` khi truy cập trực tiếp | [ ] |
| **TC-003-01** | `FR-003` / `UC-011` / `AR-001` | Kiểm tra lệnh `setup_groups` tạo đúng 4 Group chuẩn | Chạy `python manage.py setup_groups` (chạy lại 2 lần kiểm tra idempotent) | 1. Mở Admin → Nhóm (`auth.Group`)<br>2. Kiểm tra danh sách Group và quyền từng Group | Có đúng 4 Group: `Biên tập nội dung`, `Quan hệ cổ đông`, `Nhân sự`, `Chăm sóc khách hàng`; quyền khớp Ma trận SRS 3.2; chạy lại không trùng/lỗi | [ ] |
| **TC-003-02** | `FR-003` / `UC-011` / `AR-001` | Gán nhiều Group cho 1 User & menu Admin hiển thị theo quyền | User A được gán vào `Nhân sự` + `Chăm sóc khách hàng` | 1. Gán 2 Group cho User A<br>2. Đăng nhập bằng User A | Menu Admin chỉ hiện các model của `Nhân sự` + `CSKH` (cộng quyền chung); model không có quyền `view` bị ẩn hoàn toàn | [ ] |
| **TC-003-03** | `FR-003` / `UC-011` / `AR-006` | Tách quyền xem/sửa theo site (`MAIN` vs `BCTN`) | Có `Page` site `MAIN` và `ReportPage` site `BCTN` | Kiểm tra bằng tài khoản `Biên tập nội dung` và `Quan hệ cổ đông` | Biên tập sửa được `Page` site `MAIN`, chỉ xem `ReportPage`; QHCĐ sửa được `ReportPage` (`BCTN`), chỉ xem `Page` (`MAIN`) | [ ] |
| **TC-004-01** | `FR-004` / `UC-020` / `AR-002` | Superuser xem, lọc, tìm kiếm Nhật ký thao tác (`LogEntry`) | Có các thao tác Thêm/Sửa/Xóa vừa thực hiện | 1. Đăng nhập Superuser → mở `/admin/admin/logentry/`<br>2. Lọc theo người dùng, loại thao tác, model, ngày; tìm theo tên đối tượng | Hiển thị đủ thời điểm, người, thao tác, đối tượng, nội dung thay đổi; lọc/tìm chính xác | [ ] |
| **TC-004-02** | `FR-004` / `UC-020` / `AR-002` | Chặn Thêm/Sửa/Xóa `LogEntry` (kể cả Superuser) & chặn non-Superuser xem | Tài khoản `Superuser` và tài khoản thuộc 4 Group | 1. Superuser kiểm tra trang `LogEntry` xem có nút Thêm/Xóa/Sửa không (thử POST trực tiếp)<br>2. Nhân viên thường mở `/admin/admin/logentry/` | Superuser không thêm/sửa/xóa được (`403`); nhân viên thường bị `403` khi mở trang danh sách `LogEntry` | [ ] |
| **TC-005-01** | `FR-005` / `UC-010` / `AR-001` *(Should)* | Nhân viên tự đổi mật khẩu trong Admin | Tài khoản nhân viên đang đăng nhập | Bấm "Đổi mật khẩu" trên header Admin, nhập mật khẩu cũ & mới hợp lệ | Đổi thành công, thông báo rõ ràng, đăng nhập lại bằng mật khẩu mới OK | [ ] |
| **TC-005-02** | `FR-005` / `UC-010` / `AR-001` *(Should)* | Quên mật khẩu & dùng lại liên kết reset lần 2 | Tài khoản có email hợp lệ; SMTP/console email backend hoạt động | 1. Bấm "Quên mật khẩu" ở `/admin/login/`, nhập email<br>2. Mở link trong email đặt mật khẩu mới<br>3. Mở lại cùng link đó lần 2 | Lần 1 đặt lại thành công; lần 2 báo liên kết không hợp lệ / đã hết hạn | [ ] |

---

### 2.2. EPIC-02 — Cấu hình website & thành phần dùng chung (`MOD-01 core`)

| Mã TC | FR / UC / Quy tắc | Tên kịch bản kiểm thử | Điều kiện & Dữ liệu đầu vào | Các bước thực hiện | Kết quả mong đợi | Trạng thái |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-006-01** | `FR-006` / `UC-012` / `BR-001` | Sửa `SiteSetting` & kiểm tra cập nhật ngay ngoài website | Đã có 1 bản ghi `SiteSetting` cho `MAIN` và 1 cho `BCTN` | 1. Superuser sửa hotline/logo/footer/SEO trong Admin và Lưu<br>2. Tải lại trang chủ website chính | Nội dung mới hiển thị ngay (cache `site_settings` được xóa tự động) | [ ] |
| **TC-006-02** | `FR-006` / `UC-012` / `BR-001` | Ràng buộc Singleton mỗi site 1 bản ghi & không cho xóa `SiteSetting` | Đã tồn tại đủ bản ghi `MAIN` và `BCTN` | Kiểm tra nút Thêm/Xóa trên Admin và thử tạo trùng `site='MAIN'` ở DB/ORM | Admin ẩn nút Xóa (và ẩn Thêm khi đã đủ 2 site); ORM ném `IntegrityError` nếu trùng `site` | [ ] |
| **TC-007-01** | `FR-007` / `UC-012` / `VR-004` | Tạo và hiển thị `MenuItem` 3 cấp theo `site` và `location` | Có `Page` đã xuất bản | Tạo menu cấp 1 → cấp 2 → cấp 3 ở `HEADER` site `MAIN`, gán `sort_order` | Lưu thành công, hiển thị đúng thứ tự và cấu trúc menu đa cấp ngoài Header | [ ] |
| **TC-007-02** | `FR-007` / `UC-012` / `VR-004` | Chặn `MenuItem` quá 3 cấp, tự làm cha, hoặc khác `site`/`location` | Menu cấp 3 đã tồn tại | 1. Thử tạo menu cấp 4<br>2. Thử chọn `parent = chính nó`<br>3. Thử chọn `parent` khác `site` hoặc khác `location` | Cả 3 trường hợp đều báo `ValidationError` tại trường `parent`, không lưu | [ ] |
| **TC-007-03** | `FR-007` / `UC-012` / `VR-005` | Kiểm tra mục menu lá phải có `page` hoặc `url` | Không chọn `page`, để trống `url` | Tạo `MenuItem` mới (chưa có mục con), để trống cả `page` và `url` rồi Lưu | Báo lỗi `ValidationError` yêu cầu chọn `Page` hoặc nhập `URL` | [ ] |
| **TC-008-01** | `FR-008` / `UC-012` / `BR-004` | Tạo `Banner` hợp lệ và kiểm tra hiển thị theo khoảng `[start_at, end_at]` | Ảnh `jpg/png/webp ≤ 5 MB`; tạo 3 banner: (A) trong hạn, (B) quá `end_at`, (C) chưa tới `start_at` | Lưu 3 banner ở `HOME_SLIDER` và mở trang chủ | Chỉ Banner (A) hiển thị; (B) và (C) không hiển thị | [ ] |
| **TC-008-02** | `FR-008` / `UC-012` / `VR-006` | Chặn `Banner` có `end_at <= start_at` | `start_at = 2026-12-10 10:00`, `end_at = 2026-12-10 09:00` (hoặc bằng nhau) | Nhập và bấm Lưu trong Admin | Báo lỗi tại trường `end_at`, không lưu được (cả form và constraint DB) | [ ] |
| **TC-008-03** | `FR-008` / `UC-012` / `VR-006` | Chặn upload ảnh/video `Banner` sai định dạng hoặc vượt dung lượng | Ảnh `> 5 MB` hoặc `.gif`/`.exe`; Video `> 30 MB` hoặc `.avi`/`.webm` | Upload từng file không hợp lệ và bấm Lưu | Form báo lỗi kích thước/định dạng ngay tại trường tương ứng | [ ] |
| **TC-009-01** | `FR-009` / `UC-001` / `BR-002` | Header, Menu, Footer nạp đúng theo site và tự xóa cache khi Admin sửa | Có menu cho `MAIN` và `BCTN` | 1. Mở trang chủ → đổi 1 tên menu trong Admin → Lưu<br>2. F5 trang chủ ngay lập tức (không đợi 10 phút) | Menu hiển thị tên mới ngay lập tức; `MAIN` không lẫn menu của `BCTN` | [ ] |
| **TC-009-02** | `FR-009` / `UC-001` / `BR-002` | Mục menu trỏ tới `Page` chưa xuất bản (`is_published=False`) tự ẩn | Menu A trỏ tới Page X (`is_published=False`) | Mở trang chủ website chính (khách chưa đăng nhập) | Menu A không hiển thị trên Header/Footer | [ ] |
| **TC-010-01** | `FR-010` / `UC-001` / `VR-003` | Chuyển đổi ngôn ngữ `VN` ↔ `EN` giữ nguyên trang đang xem | Trang `/gioi-thieu/` đã có bản dịch `_vi` và `_en` | 1. Mở `/gioi-thieu/` → bấm nút `EN`<br>2. Từ `/en/gioi-thieu/` → bấm nút `VN` | Chuyển sang `/en/gioi-thieu/` hiển thị cột `_en`; bấm `VN` quay lại `/gioi-thieu/` hiển thị cột `_vi`, không bị kẹt ở `/en/` | [ ] |
| **TC-010-02** | `FR-010` / `UC-001` / `VR-003` | Fallback về `_vi` khi trường `_en` rỗng & bắt buộc nhập `_vi` | Bản ghi có `title_vi` đầy đủ, `title_en` để trống; thử tạo bản ghi bỏ trống `title_vi` | 1. Xem bản `/en/` của bản ghi thiếu `_en`<br>2. Thử lưu bản ghi mới để trống `_vi` | Bước 1 hiển thị nội dung `_vi` (không trắng trơn); bước 2 báo lỗi bắt buộc nhập trường `_vi` | [ ] |

---

### 2.3. EPIC-03 — Trang & khối nội dung Page Builder (`MOD-02 pages`)

| Mã TC | FR / UC / Quy tắc | Tên kịch bản kiểm thử | Điều kiện & Dữ liệu đầu vào | Các bước thực hiện | Kết quả mong đợi | Trạng thái |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-011-01** | `FR-011` / `UC-013` / `BR-002` | Tạo mới, xuất bản `Page` và truy cập đúng URL phân cấp | Đã đăng nhập `Biên tập nội dung` | 1. Tạo Page cha `gioi-thieu` (`is_published=True`)<br>2. Tạo Page con `lich-su` (`parent=gioi-thieu`, `is_published=True`)<br>3. Truy cập `/gioi-thieu/` và `/gioi-thieu/lich-su/` | Slug tự sinh tiếng Việt không dấu; cả 2 URL trả `200 OK`; trang `is_published=False` trả `404` với khách | [ ] |
| **TC-011-02** | `FR-011` / `UC-013` / `VR-002` | Kiểm tra duy nhất `slug` theo `(site, report)` & ký tự hợp lệ | Đã có Page slug `gioi-thieu` ở site `MAIN` | 1. Tạo Page khác ở site `MAIN` trùng slug `gioi-thieu`<br>2. Tạo Page ở site `BCTN` dùng slug `gioi-thieu`<br>3. Nhập slug có dấu/khoảng trắng | Bước 1 báo lỗi trùng slug; Bước 2 cho phép lưu (khác site/report); Bước 3 báo lỗi định dạng slug | [ ] |
| **TC-011-03** | `FR-011` / `UC-013` / `BR-008` | Chặn xóa `Page` còn trang con hoặc đang được `MenuItem` trỏ tới (`PROTECT`) | Page A có Page con B; Page C được MenuItem trỏ tới | Thử xóa Page A và Page C trong Admin | Hệ thống chặn xóa (`ProtectedError`) và thông báo rõ đối tượng đang tham chiếu | [ ] |
| **TC-011-04** | `FR-011` / `UC-013` / `BR-002` | Bảo toàn nguyên tử (`transaction.atomic`) khi lưu `Page` + inline `Section` | Page đang sửa có 1 `Section` hợp lệ và 1 `Section` lỗi dữ liệu | Nhập lỗi ở 1 inline `Section` và bấm Lưu | Toàn bộ thay đổi trên `Page` và các `Section` không bị lưu dở dang | [ ] |
| **TC-012-01** | `FR-012` / `UC-013` / `BR-002` | Thêm, đổi thứ tự (`sort_order`) và ẩn (`is_active=False`) `Section` | Page đã xuất bản có 2 khối `TEXT` (order=1) và `STATS` (order=2) | 1. Đổi `STATS` thành order=1, `TEXT` thành order=2<br>2. Bỏ tick `is_active` ở `TEXT` → Lưu → Mở trang công khai | Khối `STATS` lên đầu; khối `TEXT` ẩn ngoài website nhưng vẫn còn dữ liệu trong Admin | [ ] |
| **TC-012-02** | `FR-012` / `UC-013` / `BR-008` | Kiểm tra danh sách 13 `layout` cố định & xóa `Section` theo `Page` (`CASCADE`) | Tạo Page tạm có 2 `Section` | 1. Kiểm tra dropdown `layout` của `Section`<br>2. Xóa Page tạm (không có trang con/menu) | Dropdown có đủ 13 layout chuẩn (`TEXT`, `TEXT_IMAGE`, `STATS`, `CARDS`, `GALLERY`, `LOGOS`, `TIMELINE`, `PEOPLE`, `TABS`, `ACCORDION`, `TABLE`, `VIDEO`, `CTA`); xóa Page thì các `Section` bị xóa kèm | [ ] |
| **TC-012-03** | `FR-012` / `UC-013` / `NFR-002` | Kiểm tra lọc XSS (`nh3`) trong rich text CKEditor 5 của `Page` / `Section` | Nhập `<p>Hợp lệ</p><script>alert(1)</script><img src=x onerror=alert(2)>` vào `body`/`content` | Lưu trong Admin và xem HTML trả về ngoài website | Thẻ `<script>` và thuộc tính `onerror` bị loại bỏ hoàn toàn; thẻ `<p>` hợp lệ giữ nguyên | [ ] |
| **TC-013-01** | `FR-013` / `UC-013` / `VR-008` | Thêm `SectionItem` inline trong `Section` (`STATS`, `PEOPLE`, `LOGOS`, `TIMELINE`) | Section `STATS` và `PEOPLE` | Thêm `SectionItem` đầy đủ (`value` cho `STATS`, `image` cho `PEOPLE`/`LOGOS`) và Lưu | Lưu thành công, hiển thị đúng layout ngoài website (số đếm `STATS`, popup tiểu sử `PEOPLE`) | [ ] |
| **TC-013-02** | `FR-013` / `UC-013` / `VR-008` | Chặn `SectionItem` thiếu `value` ở khối `STATS` hoặc thiếu `image` ở `PEOPLE`/`LOGOS` | Section `STATS` và `PEOPLE` | Tạo `SectionItem` trong `STATS` để trống `value`; tạo `SectionItem` trong `PEOPLE` để trống `image` | Báo `ValidationError` tại trường tương ứng, không lưu | [ ] |
| **TC-014-01** | `FR-014` / `UC-013` / `VR-009` | Tạo `DataTable` và `DataRow` phân cấp cha–con hợp lệ | `Section` layout `TABLE` | Tạo `DataTable` có 3 cột `["KH", "TH", "%"]`; thêm dòng cha (`is_bold=True`, `values=["100","110","110%"]`) và dòng con (`parent=dòng cha`) | Hiển thị đúng bảng nhiều cấp, dòng cha in đậm, giá trị đúng thứ tự cột | [ ] |
| **TC-014-02** | `FR-014` / `UC-013` / `VR-009` | Chặn `DataRow` sai số phần tử `values`, `parent` khác bảng, hoặc tạo vòng cha–con | `DataTable` 3 cột và 1 `DataTable` khác | 1. Nhập `values` chỉ có 2 phần tử<br>2. Chọn `parent` thuộc bảng khác<br>3. Chọn `parent` tạo vòng lặp A → B → A | Cả 3 trường hợp đều báo `ValidationError`, không lưu được | [ ] |
| **TC-015-01** | `FR-015` / `UC-001` / `BR-002` | Hiển thị Trang chủ website chính (`slug="home"`, site `MAIN`) | Page `home` đã xuất bản + Banner + Section nổi bật | Truy cập `/` (và `/en/`) trên `localhost:8000` | Hiển thị đầy đủ Banner slider, các khối `Section` active theo `sort_order`, khối động (nếu có dữ liệu), Footer | [ ] |
| **TC-015-02** | `FR-015` / `UC-001` / `BR-002` | Kiểm tra không lộ nội dung ẩn/chưa xuất bản & hiệu năng SQL trang chủ | Có `Banner` inactive và `Section` inactive | Mở `/` và kiểm tra bằng `django-debug-toolbar` | Không hiển thị Banner/Section inactive; tổng số truy vấn SQL `≤ 15` (`NFR-001`) | [ ] |
| **TC-016-01** | `FR-016` / `UC-001` / `BR-002` | Xem trang Giới thiệu & các khối (tầm nhìn, lịch sử, giải thưởng, ban lãnh đạo, sơ đồ) | Các Page con của `gioi-thieu` đầy đủ dữ liệu VI/EN | Mở `/gioi-thieu/` và điều hướng qua các trang con; bấm thẻ lãnh đạo | Nội dung lấy 100% từ DB (thử sửa 1 chữ trong Admin và thấy đổi ngay); popup tiểu sử lãnh đạo mở/đóng mượt | [ ] |
| **TC-016-02** | `FR-016` / `UC-001` / `NFR-005` | Kiểm tra không hardcode chữ nghiệp vụ trong template trang Giới thiệu | Chuyển ngôn ngữ sang `/en/gioi-thieu/` | Đổi dữ liệu ở Admin hoặc chuyển `/en/` | Toàn bộ tiêu đề, mô tả, timeline, giải thưởng, chức vụ lãnh đạo thay đổi theo DB `_en`/`_vi` | [ ] |
| **TC-017-01** | `FR-017` / `UC-013` / `AR-005` *(Should)* | Nhân viên `is_staff` bấm "Xem trước" trang chưa xuất bản (`?preview=1`) | Page `is_published=False`; đang đăng nhập Admin | Bấm nút "Xem trước" trên form sửa Page (mở `/?preview=1` hoặc `/<slug>/?preview=1`) | Hiển thị đầy đủ nội dung trang nháp kèm nhãn cảnh báo chế độ xem trước (nếu có) | [ ] |
| **TC-017-02** | `FR-017` / `UC-013` / `AR-005` *(Should)* | Khách truy cập (ẩn danh) hoặc user không phải `is_staff` truy cập `?preview=1` | Trình duyệt ẩn danh (chưa đăng nhập) hoặc user `is_staff=False` | Mở trực tiếp `/<slug-nhap>/?preview=1` | Trả về `404 Not Found` (tuyệt đối không lộ nội dung nháp) | [ ] |
| **TC-018-01** | `FR-018` / `UC-001` / `BR-002` *(Should)* | Xem trang Chính sách / Điều khoản (`template=POLICY`) & FAQ (`ACCORDION`) | Page `POLICY` và `MenuItem` ở `FOOTER` trỏ tới trang | Bấm liên kết ở Footer → mở trang chính sách / FAQ | Hiển thị đúng bố cục `POLICY`; các câu hỏi `ACCORDION` bấm mở/thu gọn được bằng chuột và bàn phím | [ ] |
| **TC-018-02** | `FR-018` / `UC-001` / `BR-002` *(Should)* | Kiểm tra trang Chính sách khi bị hủy xuất bản (`is_published=False`) | Bỏ tick `is_published` trên trang Chính sách | Tải lại Footer và thử mở URL trang Chính sách | Liên kết ở Footer tự ẩn (`FR-009`), truy cập trực tiếp URL trả `404` | [ ] |
