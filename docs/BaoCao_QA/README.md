# Tài liệu BA / QA — Rà soát SRS/SDS & Kiểm thử (`BL-4`, `BL-9`, `BL-13`)

- **Người phụ trách:** Huỳnh Vương Thanh Nhã (BA / QA chính)
- **Ngày lập / cập nhật:** 09/12/2026 (cập nhật minh chứng & liên kết ngày 28/12/2026)
- **Căn cứ:** `DjangoNangCao_SRS_v2.2`, `DjangoNangCao_SDS_v1.1`

## 1. Danh sách tài liệu QA

| STT | Nội dung | Tài liệu Markdown |
| :-: | :--- | :--- |
| 1 | Báo cáo rà soát đối chiếu SRS ↔ SDS ↔ UC (`UC-001` → `UC-021`) & Code | [BaoLong_BaoCao_RaSoat_SRS_SDS_v1.0.md](./BaoLong_BaoCao_RaSoat_SRS_SDS_v1.0.md) |
| 2 | Test Plan & Bộ Test Case khung Sprint 1 (`MOD-01 core`, `MOD-02 pages`, `FR-001` → `FR-018`) | [BaoLong_Sprint1_TestPlan_TestCases_v1.0.md](./BaoLong_Sprint1_TestPlan_TestCases_v1.0.md) |
| 3 | Checklist nghiệm thu giao diện & Phân quyền 5 tài khoản (`Superuser` + 4 Group) | [BaoLong_Checklist_GiaoDien_PhanQuyen_5TaiKhoan_v1.0.md](./BaoLong_Checklist_GiaoDien_PhanQuyen_5TaiKhoan_v1.0.md) |

## 2. Liên kết Pull Request & Staging phục vụ nghiệm thu (`BL-4`, `BL-9`)

- **BL-4 (QA / SRS / Test Plan & RBAC 4 nhóm + 5 tài khoản test):**
  - PR #13 (`core-BL-9-rbac-5-accounts` → `feature/core-common`): https://github.com/N5-Django/N5-Django/pull/13
  - PR #14 (`feature/core-common` → `develop`): https://github.com/N5-Django/N5-Django/pull/14
  - Lệnh khởi tạo nhóm quyền & 5 tài khoản mẫu (`/admin/`):
    ```bash
    python manage.py setup_groups
    python manage.py seed_test_accounts
    ```
- **BL-9 (Mạng lưới, Tuyển dụng - Đại lý, Bồi thường & Liên hệ — đồng bộ UI/UX Kim Long):**
  - PR #16 (`claims-network-BL-9-modules` → `develop`): https://github.com/N5-Django/N5-Django/pull/16
  - Đường dẫn kiểm thử trên Staging (`https://baolong-staging.onrender.com`):
    - Mạng lưới: https://baolong-staging.onrender.com/mang-luoi/
    - Tuyển dụng & Đại lý: https://baolong-staging.onrender.com/tuyen-dung-dai-ly/ và https://baolong-staging.onrender.com/tuyen-dung/
    - Liên hệ: https://baolong-staging.onrender.com/lien-he/
    - Bồi thường: https://baolong-staging.onrender.com/boi-thuong/
