# BL-9: Chuẩn hóa phân quyền 4 Group, LogEntry & 5 tài khoản kiểm thử (MOD-01 core)

- **Thẻ Jira:** `BL-9` *(tiếp nối sau `BL-8`; có thể đổi tên nhánh nếu mã Jira thực tế khác)*
- **Sprint:** `Sprint_1`
- **Nhánh chính:** `feature/core-common`
- **Nhánh con:** `core-BL-9-rbac-5-accounts`
- **Người thực hiện:** Huỳnh Vương Thanh Nhã (BA / QA chính)

---

## 1. Mục tiêu
Chuẩn hóa cơ chế phân quyền RBAC của `apps/core/` theo **SRS v2.1 (mục 3.1, 3.2, `AR-001` → `AR-006`)** và **SDS v1.1 (mục 2.3)** để phục vụ nghiệm thu **Checklist phân quyền 5 tài khoản**:
1. Cập nhật `setup_groups.py` để tạo đúng **4 Group chuẩn** (`Biên tập nội dung`, `Quan hệ cổ đông`, `Nhân sự`, `Chăm sóc khách hàng`) và gán chính xác tập `Permission` (`view`, `add`, `change`, `delete`, cùng `news.publish_article` khi model tồn tại).
2. Khắc phục `LogEntryAdmin` (`AR-002`): chỉ `is_superuser=True` mới có quyền xem danh sách `admin.LogEntry`; không ai thêm/sửa/xóa được.
3. Khắc phục `SiteSettingAdmin.has_add_permission`: kiểm tra `super().has_add_permission(request)` kết hợp điều kiện singleton (`BR-001`).
4. Cấu hình hết hạn phiên Admin sau 30 phút không thao tác (`SESSION_COOKIE_AGE = 1800`, `SESSION_SAVE_EVERY_REQUEST = True`) theo `FR-001` / SDS `2.3`.
5. Bổ sung management command `seed_test_accounts` để khởi tạo 5 tài khoản kiểm thử mẫu (`qa_admin` Superuser + 4 tài khoản thuộc 4 Group) và 2 tài khoản âm tính (`qa_inactive`, `qa_nonstaff`).
6. Bổ sung test tự động trong `apps/core/tests.py` kiểm thử idempotency của `setup_groups`, `LogEntryAdmin`, `seed_test_accounts` và ma trận quyền 5 tài khoản trên các model `core` + `auth`.

---

## 2. Phạm vi & File dự kiến thay đổi
- **App:** `apps/core/` và `config/settings/base.py`
- **Files tạo mới / chỉnh sửa:**
  - `docs/KeHoach/Sprint_1/BL-9_rbac-5-accounts.md`
  - `docs/BaoCao_QA/README.md`
  - `docs/BaoCao_QA/BaoLong_BaoCao_RaSoat_SRS_SDS_v1.0.md`
  - `docs/BaoCao_QA/BaoLong_Sprint1_TestPlan_TestCases_v1.0.md`
  - `docs/BaoCao_QA/BaoLong_Checklist_GiaoDien_PhanQuyen_5TaiKhoan_v1.0.md`
  - `apps/core/management/commands/setup_groups.py`
  - `apps/core/management/commands/seed_test_accounts.py`
  - `apps/core/admin.py`
  - `config/settings/base.py`
  - `apps/core/tests.py`

---

## 3. Các bước thực hiện
1. Tạo nhánh con `core-BL-9-rbac-5-accounts` từ `develop` và lưu file kế hoạch này.
2. Cập nhật `setup_groups.py` với bảng ánh xạ quyền theo ma trận SRS 3.2 (hỗ trợ cả các model đã có trên `develop` như `core.*` gồm `SiteSetting`, `MenuItem`, `Banner`, `FAQ`, `PageBanner`, `CTABlock`, lẫn các model Sprint 2–3 khi merge vào `develop` như `pages`, `products`, `news`, `investors`, `reports`, `careers`, `network`, `contact`), đồng thời dọn nhóm cũ lệch chuẩn nếu không còn user gắn vào.
3. Cập nhật `LogEntryAdmin.has_view_permission` và `SiteSettingAdmin.has_add_permission` trong `apps/core/admin.py`.
4. Thêm `SESSION_COOKIE_AGE = 1800` và `SESSION_SAVE_EVERY_REQUEST = True` trong `config/settings/base.py`.
5. Tạo `apps/core/management/commands/seed_test_accounts.py` (chỉ chạy ở `DEBUG=True` hoặc có cờ `--force`, đọc mật khẩu qua `--password` hoặc biến môi trường `QA_TEST_PASSWORD`, hoặc sinh ngẫu nhiên khi dev mà không hardcode mật khẩu).
6. Viết unit & integration test trong `apps/core/tests.py` cho toàn bộ ma trận quyền 5 tài khoản.

---

## 4. Lưu ý kỹ thuật (Migration / Env / Phụ thuộc)
- **Migration:** Không cần tạo migration mới (dùng hoàn toàn `auth.Group`, `auth.Permission`, `auth.User` có sẵn của Django).
- **Env:** Không thêm biến bắt buộc vào `.env` / `.env.example`.
- **Phụ thuộc:** Một số model thuộc Sprint 2–3 (`products`, `news`, `investors`, `reports`, `careers`, `network`, `contact`, và `pages` chưa merge vào `develop`). `setup_groups` tra cứu `ContentType`/`Permission` động và bỏ qua kèm cảnh báo cho model chưa cài, nên chạy an toàn ở Sprint 1 và chỉ cần chạy lại `python manage.py setup_groups` sau khi merge các module Sprint 2–3.

---

## 5. Cách kiểm tra (Verification)
- [ ] `python manage.py check`
- [ ] `python manage.py makemigrations --check --dry-run`
- [ ] `python manage.py setup_groups`
- [ ] `python manage.py test`
- [ ] Kiểm tra thủ công `/admin/` bằng 5 tài khoản mẫu (`qa_admin`, `qa_editor`, `qa_ir`, `qa_hr`, `qa_cskh`)
