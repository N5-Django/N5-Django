# Kế hoạch Sprint 2: Hoàn thiện Phân hệ còn lại & Nghiệm thu Production (`N5-Django`)

- **Mục tiêu Sprint 2:** Hoàn thiện các module còn thiếu so với `SRS v2.2` trên nền `develop` (`223a21c`), kiểm thử nghiệm thu toàn hệ thống và phát hành bản ổn định lên nhánh `main` (Production).
- **Trạng thái nền tảng hiện có (Sprint 1 — `BL-1` → `BL-10`):**
  - Đã hoàn thành 7 app: `core`, `products` (giao diện Kim Long + rồng 3D), `pages`, `news`, `careers`, `network`, `contact`.
  - Đã có CI/CD GitHub Actions (`django-check`, `deploy-staging`) và seed tự động dữ liệu + ảnh Cloudinary trên `https://baolong-staging.onrender.com`.

---

## Danh sách Task dự kiến (Sprint 2)

| Mã Jira dự kiến | Phân hệ / App | Nhánh chính | Người phụ trách | File kế hoạch chi tiết |
| :--- | :--- | :--- | :--- | :--- |
| **BL-11** | `MOD-05/06`: `reports` (BCTN 2017–2025 & microsite `bctn2025`) | `feature/annual-report` | Nguyễn Văn Hiếu | [BL-11_reports-bctn2025.md](./BL-11_reports-bctn2025.md) |
| **BL-12** | `MOD-10`: `search`, Dashboard Admin (`FR-054`) & SEO `sitemap.xml` (`FR-055`) | `feature/search-seo` | Nguyễn Anh Đô / Châu Tuấn Kiệt | [BL-12_search-dashboard-seo.md](./BL-12_search-dashboard-seo.md) |
| **BL-13** | Kiểm thử QA 5 tài khoản, chốt `SRS v2.2` & Release `develop` → `main` | `develop` → `main` | Thanh Nhã + Toàn nhóm | [BL-13_qa-signoff-release-main.md](./BL-13_qa-signoff-release-main.md) |
| **BL-14** | Trang Hồ sơ năng lực / Corporate Brochure lật trang 3D (theo mẫu `niyamgroup.com/brochure/`) | `feature/pages-about` | Châu Tuấn Kiệt | [BL-14_corporate-brochure-3d.md](./BL-14_corporate-brochure-3d.md) |

---

## Quy trình thực hiện bắt buộc (theo `docs/GIT_FLOW.md`)
1. Tạo thẻ Jira `BL-11`, `BL-12`, `BL-13` trên bảng `BL` (Sprint 2).
2. Tách nhánh con từ `develop` mới nhất theo đúng tên `<module>-<JIRA-KEY>-<mô-tả>`.
3. Hoàn thành code + test (`manage.py check`, `makemigrations --check --dry-run`, `manage.py test`), mở PR vào `feature/*` → `develop`.
4. Kiểm tra tự động deploy trên Staging (`https://baolong-staging.onrender.com`) trước khi mở PR tổng `develop` → `main`.
