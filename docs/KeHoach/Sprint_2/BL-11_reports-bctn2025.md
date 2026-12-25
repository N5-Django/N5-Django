# BL-11: Xây dựng app `reports` (Báo cáo thường niên & Microsite `bctn2025`)

- **Thẻ Jira:** BL-11 (Sprint 2)
- **Sprint:** Sprint_2
- **Nhánh chính:** `feature/annual-report`
- **Nhánh con:** `reports-BL-11-bctn2025`
- **Người thực hiện:** Nguyễn Văn Hiếu

## 1. Mục tiêu
Hoàn thiện `EPIC-06` (`FR-031`, `FR-032`) và `EPIC-07` (`FR-033 → FR-042`) theo `SRS v2.2`: quản lý danh sách Báo cáo thường niên (2017–2025) và hiển thị microsite `bctn2025` (trang chủ + các trang con song ngữ VI/EN, tải PDF).

## 2. Phạm vi & File dự kiến thay đổi
- App mới: `apps/reports/`
- Files tạo mới / chỉnh sửa:
  - `apps/reports/models.py` (`AnnualReport` — `DB-09`)
  - `apps/reports/admin.py`, `apps/reports/translation.py`, `apps/reports/views.py`, `apps/reports/urls.py`
  - `apps/reports/management/commands/seed_reports.py`
  - `apps/reports/tests.py`
  - `config/settings/base.py`, `config/urls_bctn.py`, `templates/bctn/*`, `build.sh`

## 3. Các bước thực hiện
1. Tạo model `AnnualReport` (năm, tiêu đề VI/EN, slogan, video desktop/mobile, file PDF, trạng thái xuất bản) + migration.
2. Đăng ký `AnnualReportAdmin` (gắn quyền cho nhóm `Quan hệ cổ đông`) và cấu hình `modeltranslation` VI/EN.
3. Xây dựng views & templates cho danh sách BCTN 2017–2025 trên site chính và microsite `bctn2025` (trang chủ + các trang con KQKD, BCTC 3 tab, mạng lưới, thông điệp).
4. Viết `seed_reports` idempotent (gắn ảnh/PDF Cloudinary nếu có) và tích hợp vào `build.sh`.
5. Viết unit tests cho model, routing `SiteRouterMiddleware` (`BCTN_HOST` / `/bctn/`), chuyển ngôn ngữ VI/EN và tải PDF.

## 4. Lưu ý kỹ thuật (Migration / Env / Phụ thuộc)
- Có tạo migration mới `apps/reports/migrations/0001_initial.py`.
- Phụ thuộc `SiteRouterMiddleware` (`apps/core/middleware.py`) và `BCTN_HOST` trong `.env`.

## 5. Cách kiểm tra (Verification)
- [ ] `python manage.py check`
- [ ] `python manage.py makemigrations --check --dry-run`
- [ ] `python manage.py test`
- [ ] Kiểm tra thủ công `/bctn/` và chức năng chuyển VI/EN giữ nguyên trang
