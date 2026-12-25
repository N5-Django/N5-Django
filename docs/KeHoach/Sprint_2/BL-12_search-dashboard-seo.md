# BL-12: Xây dựng app `search`, Dashboard Admin & SEO (`sitemap.xml`)

- **Thẻ Jira:** BL-12 (Sprint 2)
- **Sprint:** Sprint_2
- **Nhánh chính:** `feature/search-seo`
- **Nhánh con:** `search-BL-12-search-dashboard-seo`
- **Người thực hiện:** Nguyễn Anh Đô / Châu Tuấn Kiệt

## 1. Mục tiêu
Hoàn thiện `EPIC-11` (`FR-053`, `FR-054`, `FR-055`) theo `SRS v2.2`: tìm kiếm toàn site không tạo bảng DB riêng, Dashboard Admin hiển thị việc cần xử lý theo quyền nhân viên, và tối ưu SEO (`sitemap.xml`, `robots.txt`, thẻ meta).

## 2. Phạm vi & File dự kiến thay đổi
- App mới: `apps/search/` (không có model riêng)
- Files tạo mới / chỉnh sửa:
  - `apps/search/selectors.py`, `apps/search/views.py`, `apps/search/urls.py`, `apps/search/tests.py`
  - `templates/main/search/results.html`
  - `templates/admin/index.html` (Dashboard Admin lọc theo quyền & `LogEntry` cá nhân)
  - `apps/core/sitemaps.py`, `config/urls.py` (`sitemap.xml`, `robots.txt`)

## 3. Các bước thực hiện
1. Tạo `apps/search/` truy vấn đồng thời trên `Product`, `Article`, `StaticPage` (hỗ trợ cả tiếng Việt & tiếng Anh theo `LANGUAGE_CODE`).
2. Gắn form tìm kiếm trên Header (`templates/blocks/header.html`) trỏ tới `/tim-kiem/?q=...` (`/en/search/?q=...`).
3. Bổ sung `templates/admin/index.html` hiển thị số việc cần xử lý (`ContactRequest`, `JobApplication`, `Article` nháp) theo đúng nhóm quyền (`AR-002`) và lọc "Thao tác gần đây" theo user thường.
4. Cấu hình `django.contrib.sitemaps` xuất `/sitemap.xml` và `/robots.txt` (`FR-055`).
5. Viết unit tests cho tìm kiếm, phân quyền Dashboard và `sitemap.xml` trả về `200 OK`.

## 4. Lưu ý kỹ thuật (Migration / Env / Phụ thuộc)
- Không tạo migration mới (app `search` không có model riêng).
- `django.contrib.sitemaps` đã có sẵn trong `INSTALLED_APPS`.

## 5. Cách kiểm tra (Verification)
- [ ] `python manage.py check`
- [ ] `python manage.py makemigrations --check --dry-run`
- [ ] `python manage.py test`
- [ ] Kiểm tra thủ công `/tim-kiem/?q=xe`, `/sitemap.xml` và `/admin/` với 5 tài khoản QA
