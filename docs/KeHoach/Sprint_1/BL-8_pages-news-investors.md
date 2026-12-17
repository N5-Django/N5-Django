# BL-8: Xây dựng app Giới thiệu, Tin tức & Quan hệ cổ đông (`MOD-03/04 Pages & News`)

- **Thẻ Jira:** `BL-8`
- **Sprint:** `Sprint_1`
- **Nhánh chính:** `feature/pages-about` (Pages & About) và `feature/news-investors` (News & Investors)
- **Nhánh con dự kiến:**
  1. `pages-about-BL-8-pages-about` (tách từ `feature/pages-about` sau khi đồng bộ `develop`)
  2. `news-investors-BL-8-news-investors` (tách từ `feature/news-investors` sau khi đồng bộ `develop`)
- **Người thực hiện:** Hiếu

---

## 1. Mục tiêu
Xây dựng hoàn chỉnh 2 phân hệ theo đặc tả:
1. **Pages & About (`apps/pages/`):** Trang tĩnh và các khối nội dung Giới thiệu Bảo Long (`StaticPage`, `CoreValue`, `HistoryMilestone`, `Leader`, `Award`), hỗ trợ song ngữ VN/EN, Django Admin và giao diện chuẩn nhận diện Bảo Long.
2. **News & Investors (`apps/news/`):** Tin tức & Quan hệ cổ đông (`NewsCategory`, `Article` dùng CKEditor 5 + `nh3`, `InvestorDocType`, `InvestorDocument`), hỗ trợ song ngữ VN/EN, Django Admin và giao diện lọc/tìm kiếm/chi tiết.

---

## 2. Phạm vi & File dự kiến thay đổi

### Phần A — `apps/pages/` (trên nhánh `pages-about-BL-8-pages-about`)
- `apps/pages/__init__.py`, `apps.py`, `models.py`, `translation.py`, `admin.py`, `selectors.py`, `services.py`, `views.py`, `urls.py`, `tests.py`
- `apps/pages/migrations/0001_initial.py`
- `templates/pages/`: `about.html`, `history.html`, `leadership.html`, `awards.html`, `static_page.html`
- `static/css/main/pages.css`

### Phần B — `apps/news/` (trên nhánh `news-investors-BL-8-news-investors`)
- `apps/news/__init__.py`, `apps.py`, `models.py`, `translation.py`, `admin.py`, `selectors.py`, `services.py`, `validators.py`, `views.py`, `urls.py`, `tests.py`
- `apps/news/migrations/0001_initial.py`
- `templates/news/`: `article_list.html`, `article_detail.html`, `investor_list.html`
- `static/css/main/news.css`

### Phần cấu hình chung (`config/`) — cần người dùng duyệt trước khi sửa
- `config/settings/base.py`: đăng ký `'apps.pages'` và `'apps.news'` vào `INSTALLED_APPS`
- `config/urls.py`: gắn URL của `apps.pages` và `apps.news` vào `i18n_patterns`

---

## 3. Thiết kế chi tiết các Model & Chức năng

### 3.1. App `apps/pages/`
1. **`StaticPage`**: `title`, `slug` (unique), `page_type` (`about`, `history`, `vision_mission`, `leadership`, `awards`, `custom`), `summary`, `content` (`CKEditor5Field`, làm sạch qua `nh3`), `banner_image` (`validate_image_file`), `seo_title`, `seo_description`, `is_published`, `sort_order`, `created_at`, `updated_at`.
2. **`CoreValue`**: `title`, `description`, `icon`, `sort_order`, `is_active`.
3. **`HistoryMilestone`**: `year`, `title`, `description`, `image` (`validate_image_file`), `sort_order`, `is_active`.
4. **`Leader`**: `full_name`, `position`, `group` (`bod`, `exec`, `supervisory`), `bio` (`CKEditor5Field`, làm sạch qua `nh3`), `photo` (`validate_image_file`), `sort_order`, `is_active`.
5. **`Award`**: `title`, `organization`, `year`, `description`, `image` (`validate_image_file`), `sort_order`, `is_active`.
- **Đa ngôn ngữ:** Đăng ký `django-modeltranslation` (`vi`/`en`) cho các trường hiển thị của cả 5 model.
- **Admin:** Dùng `TranslationAdmin`, `verbose_name` tiếng Việt, `__str__`, `prepopulated_fields` cho `slug`, bộ lọc và tìm kiếm.
- **Giao diện:** Kế thừa `templates/main/base.html`, tái sử dụng `PageBanner`, `CTABlock` từ `apps/core/selectors.py`; dùng biến CSS từ `static/css/tokens.css`, hỗ trợ `prefers-reduced-motion`, dùng `{% trans %}` cho text giao diện.

### 3.2. App `apps/news/`
1. **`NewsCategory`**: `name`, `slug` (unique), `description`, `sort_order`, `is_active`.
2. **`Article`**: `category` (`ForeignKey(NewsCategory, on_delete=models.PROTECT)`), `title`, `slug` (unique), `summary`, `content` (`CKEditor5Field`, làm sạch qua `nh3`), `thumbnail` (`validate_image_file`), `author_name`, `is_featured`, `is_published`, `published_at`, `views_count`, `created_at`, `updated_at`.
3. **`InvestorDocType`**: `name`, `slug` (unique), `description`, `sort_order`, `is_active`.
4. **`InvestorDocument`**: `doc_type` (`ForeignKey(InvestorDocType, on_delete=models.PROTECT)`), `title`, `year`, `published_date`, `file` (kiểm tra định dạng PDF/Office và dung lượng), `summary`, `is_published`, `download_count`, `created_at`, `updated_at`.
- **Đa ngôn ngữ:** Đăng ký `django-modeltranslation` (`vi`/`en`) cho `NewsCategory`, `Article`, `InvestorDocType`, `InvestorDocument`.
- **Admin:** Dùng `TranslationAdmin`, `verbose_name` tiếng Việt, lọc theo chuyên mục/loại tài liệu/năm/trạng thái xuất bản.
- **Giao diện:** Danh sách tin tức (lọc theo chuyên mục, tìm kiếm, phân trang), chi tiết bài viết (hiển thị HTML đã sanitize qua `nh3`, bài viết liên quan), trang Quan hệ cổ đông (lọc theo loại tài liệu và năm, tải file).

---

## 4. Lưu ý kỹ thuật & Bảo mật
- Làm sạch HTML từ CKEditor 5 bằng `nh3.clean(...)` trước khi lưu hoặc render để chống XSS.
- Tái sử dụng `validate_image_file` từ `apps/core/validators.py`; không viết trùng logic.
- Không sửa migration cũ của `apps/core`; chỉ tạo migration mới cho `apps/pages` và `apps/news`.
- Dự án bắt buộc dùng PostgreSQL (`DATABASE_URL` trong `.env`).

---

## 5. Cách kiểm tra (Verification)
- [ ] `python manage.py check`
- [ ] `python manage.py makemigrations --check --dry-run`
- [ ] `python manage.py migrate`
- [ ] `python manage.py test` (unit test cho cả `apps.pages` và `apps.news`: models, `nh3`, `PROTECT`, selectors, views, i18n `vi`/`en`)
- [ ] Kiểm tra thủ công giao diện Admin và các trang `/gioi-thieu/`, `/tin-tuc/`, `/quan-he-co-dong/`

