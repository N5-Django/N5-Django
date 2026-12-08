# BL-7: Xây dựng app products (Danh mục, Sản phẩm, Tab, Tài liệu)

- **Thẻ Jira:** [BL-7](https://n5-django-baolong.atlassian.net/browse/BL-7)
- **Sprint:** Sprint_1
- **Nhánh chính:** `feature/products`
- **Nhánh con:** `products-BL-7-products-app`
- **Người thực hiện:** Nguyễn Anh Đô
- **Căn cứ:** SRS v2.1 (FR-019 → FR-023, UC-002, UC-014, BR-002, BR-008, VR-007, VR-010), SDS v1.1 (MOD-03, DB-10 → DB-13, API-003, API-004, SC-003, SC-004)

## 1. Mục tiêu
Xây app `apps/products` cho website chính:
- **Admin (UC-014):** Biên tập viên quản lý danh mục 2 cấp theo khách hàng Cá nhân / Doanh nghiệp, sản phẩm, và ngay trong trang sửa sản phẩm quản lý tab nội dung + tài liệu tải về (inline).
- **Website (UC-002):** danh sách sản phẩm theo nhóm khách hàng và danh mục (phân trang 12/trang); trang chi tiết có tab nội dung, tài liệu tải về, nút "Mua online" và "Đăng ký tư vấn".

## 2. Phạm vi & File dự kiến thay đổi

### 2.1. Trong app `apps/products/` (tạo mới)
| File | Nội dung |
|---|---|
| `__init__.py`, `apps.py` | `ProductsConfig`, `verbose_name = 'Sản phẩm bảo hiểm'` |
| `models.py` | 4 model theo SDS v1.1: `ProductCategory` (DB-10), `Product` (DB-11), `ProductTab` (DB-12), `ProductDocument` (DB-13) |
| `translation.py` | Song ngữ `_vi/_en`: name, description, summary, seo_title, seo_description, title, content |
| `validators.py` | `validate_https_url` (VR-007), `validate_product_document` – pdf/doc/docx ≤ 20 MB, kiểm tra đuôi + chữ ký tệp (VR-010) |
| `admin.py` | `ProductCategoryAdmin`, `ProductAdmin` (inline Tab + Document), lọc, tìm kiếm, action Xuất bản / Ẩn |
| `selectors.py` | `get_categories(customer_type)`, `get_products(customer_type, category_slug)`, `get_featured_products(limit)`, `get_product_detail(slug)`, `get_related_products(product, limit=4)` – để app khác (trang chủ, tìm kiếm) gọi lại |
| `views.py`, `urls.py` | `ProductListView` (API-003), `ProductDetailView` (API-004) |
| `migrations/0001_initial.py` | Tạo 4 bảng, CHECK, INDEX |
| `tests.py` | Unit test (mục 5) |
| `management/commands/seed_products.py` | Nạp dữ liệu mẫu (danh mục, sản phẩm, tab, tài liệu) giống phần seed trong `baolong_database_v2_hoanchinh.sql` |

### 2.2. Template & CSS (thư mục của module)
- `templates/main/products/product_list.html` (SC-003), `templates/main/products/product_detail.html` (SC-004) – kế thừa `main/base.html`, dùng block `page_banner` của core.
- `static/css/main/products.css` – class tiền tố `pd-`, dùng biến trong `tokens.css`, có `prefers-reduced-motion`.

### 2.3. File dùng chung phải sửa (cần trưởng nhóm đồng ý – AGENTS.md mục 3, 6.4)
- `config/settings/base.py`: thêm `'apps.products'` vào `INSTALLED_APPS` (1 dòng).
- `config/urls.py`: thêm `path('san-pham/', include('apps.products.urls'))` trong `i18n_patterns` (1 dòng).
- **Không** sửa `requirements.txt`, `.github/workflows/`, migration của core.

## 3. Các bước thực hiện
1. Đồng bộ nhánh: `git pull origin feature/products` (sau khi `feature/products` đã có khung dự án – xem mục 4.1).
2. Viết `models.py` + `translation.py` + `validators.py`; chạy `makemigrations products` → `0001_initial.py`.
3. Viết `admin.py`:
   - `ProductCategoryAdmin`: `list_display` (tên, nhóm KH, danh mục cha, thứ tự, bật), lọc `customer_type`, `is_active`; `prepopulated_fields` slug; danh mục cha chỉ chọn danh mục cấp 1 cùng nhóm KH.
   - `ProductAdmin`: inline `ProductTabInline`, `ProductDocumentInline`; `list_display` (tên, mã, danh mục, trạng thái, nổi bật, bán online, thứ tự); `list_filter` (danh mục, trạng thái, nổi bật); `search_fields` (tên vi/en, mã); action "Xuất bản (ACTIVE)", "Ẩn (HIDDEN)".
   - Xóa danh mục còn sản phẩm/danh mục con: bắt `ProtectedError`, báo lỗi tiếng Việt rõ ràng (FR-019, BR-008).
4. Viết `selectors.py`, `views.py`, `urls.py`:
   - `/san-pham/ca-nhan/`, `/san-pham/doanh-nghiep/` (`?danh-muc=<slug>&page=`): chỉ `Product.status = ACTIVE` và danh mục `is_active` (BR-002), sắp `sort_order`, phân trang 12.
   - `/san-pham/<slug>/`: 404 nếu không ACTIVE hoặc danh mục tắt; context `product`, `tabs`, `documents`, `related` (4 sản phẩm cùng danh mục), `consult_url`.
   - Đường dẫn cố định `ca-nhan` / `doanh-nghiep` đặt trước `<slug>` để không trùng.
5. Template + CSS danh sách và chi tiết (tab chuyển bằng JS nhẹ, không cần thư viện mới).
6. `seed_products` + tests; chạy bộ kiểm tra mục 5; ghi lỗi gặp phải vào `docs/known-issues/products.md`.

## 4. Lưu ý kỹ thuật (Migration / Env / Phụ thuộc)

### 4.1. Điểm chặn – cần xử lý trước khi code
> **Cập nhật 07/12/2026:** đã gỡ – core (BL-5, BL-6) đã lên `develop`; nhánh con tách lại từ `develop` mới, đã thêm 2 dòng `INSTALLED_APPS` + `urls` (mục 2.3).

- `feature/products` hiện **trùng `develop`** (commit `e92321c`), **chưa có khung Django** (`manage.py`, `config/`, `apps/core`). Khung dự án nằm ở `feature/core-common` (PR #2 BL-5, PR #3 BL-6) nhưng chưa vào `develop`.
- Đề xuất: Kiệt merge `feature/core-common` → `develop`, rồi đồng bộ `feature/products` theo `develop` (việc này nằm trong BL-2 của Hiếu). Sau đó mới `git pull origin feature/products` và tạo migration.

### 4.2. Model (theo SDS v1.1)
- `ProductCategory`: `parent` FK self `PROTECT` null; `customer_type` (`PERSONAL` / `BUSINESS`); `name`; `slug` unique; `description`; `icon`, `image`; `sort_order` (PositiveSmallInteger); `is_active`. Index `(customer_type, parent, sort_order)`. `clean()`: chỉ 2 cấp, cha cùng `customer_type`.
- `Product`: `category` FK `PROTECT`; `code` unique null; `name`; `slug` unique; `summary`; `thumbnail` (bắt buộc), `banner`; `is_featured`; `is_online_sale`; `buy_url`; `status` (`DRAFT` / `ACTIVE` / `HIDDEN`, mặc định DRAFT); `sort_order`; `seo_title`, `seo_description`; `created_at`, `updated_at`. `CheckConstraint(is_online_sale=False | buy_url not null)`; index `(category, status, sort_order)`, `(is_featured)`. `get_absolute_url()`, `meta_title()` / `meta_description()` fallback về tên.
- `ProductTab`: `product` FK `CASCADE`; `title`; `content` (CKEditor 5, làm sạch bằng `nh3` khi lưu); `sort_order`; `is_active`.
- `ProductDocument`: `product` FK `CASCADE`; `doc_type` (`RULE` / `FORM` / `BROCHURE` / `OTHER`); `title`; `file` (`upload_to='products/documents/%Y/'`, công khai); `sort_order`; `is_active`.
- Ảnh dùng lại `apps.core.validators.validate_image_file` (chỉ import, không sửa core).
- Không thêm biến môi trường, không thêm thư viện mới (`django-ckeditor-5`, `nh3`, `modeltranslation` đã có).

### 4.3. Khác biệt cần trưởng nhóm chốt (báo Zalo trước khi `makemigrations`)
1. **Mô tả thẻ BL-7 có `ProductFAQ`, `ProductAnnouncement`** (theo đặc tả cũ 50 bảng), nhưng **SDS v1.1 chỉ có 4 model**. Đề xuất giữ đúng SDS v1.1:
   - FAQ sản phẩm = 1 `ProductTab` "Câu hỏi thường gặp" (đúng mô tả DB-12) hoặc dùng `core.FAQ` nhóm `product` đã có.
   - "Công bố sản phẩm mới" = bài viết trong app `news` (chuyên mục riêng), không tạo bảng mới.
2. Nút "Đăng ký tư vấn" trỏ tới biểu mẫu CONSULT của app `contact` (chưa có). Tạm dựng `consult_url = /lien-he/?loai=CONSULT&san-pham=<slug>`; khi app `contact` xong chỉ cần đổi 1 chỗ trong `selectors.py`.
3. Gán quyền app products cho nhóm "Quản Trị Sản Phẩm & Mạng Lưới" trong `setup_groups` thuộc app `core` → nhờ Kiệt bổ sung, hoặc cho phép sửa ở PR này.

## 5. Cách kiểm tra (Verification)
- [ ] `python manage.py check`
- [ ] `python manage.py makemigrations --check --dry-run`
- [ ] `python manage.py test` (toàn bộ, gồm `apps.products`)
- Unit test dự kiến trong `apps/products/tests.py`:
  - [ ] VR-007: `is_online_sale=True` mà thiếu `buy_url` hoặc URL `http://` → `ValidationError`; ở mức DB vi phạm CHECK → `IntegrityError`.
  - [ ] VR-010: tài liệu `.exe` hoặc > 20 MB bị từ chối; pdf/doc/docx hợp lệ được nhận.
  - [ ] BR-008: xóa danh mục còn sản phẩm → `ProtectedError`; xóa sản phẩm → tab, tài liệu bị xóa theo (CASCADE).
  - [ ] Danh mục: không tạo được cấp 3; cha khác nhóm khách hàng bị từ chối.
  - [ ] BR-002: danh sách / chi tiết chỉ hiện `ACTIVE` thuộc danh mục bật; DRAFT/HIDDEN → 404.
  - [ ] Phân trang 12/trang; lọc `?danh-muc=`; `related` tối đa 4, không chứa chính nó.
  - [ ] Song ngữ: `/en/san-pham/<slug>/` hiển thị `name_en`.
- Kiểm tra thủ công:
  - [ ] Admin: thêm danh mục, sản phẩm có 3 tab + 2 tài liệu inline; action Xuất bản / Ẩn; xóa danh mục còn sản phẩm báo lỗi rõ.
  - [ ] Website: `/san-pham/ca-nhan/`, `/san-pham/doanh-nghiep/`, trang chi tiết, chuyển tab, tải tài liệu, nút Mua online mở tab mới.
  - [ ] QA dữ liệu: `seed_products` nạp đủ, không trùng slug; chạy lại lệnh không nhân đôi dữ liệu.
