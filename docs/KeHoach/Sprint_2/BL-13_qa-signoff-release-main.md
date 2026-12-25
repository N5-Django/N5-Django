# BL-13: Kiểm thử QA 5 tài khoản, chốt `SRS v2.2` & Phát hành `main` (Production)

- **Thẻ Jira:** BL-13 (Sprint 2)
- **Sprint:** Sprint_2
- **Nhánh chính:** `develop` → `main`
- **Nhánh con:** `qa-BL-13-release-production`
- **Người thực hiện:** Huỳnh Vương Thanh Nhã & Toàn nhóm N5-Django

## 1. Mục tiêu
Chạy toàn bộ bộ kiểm thử nghiệm thu (`docs/BaoCao_QA/`), hoàn thiện 5 điểm rà soát trong `SRS v2.2`, xác nhận mọi trang và ảnh Cloudinary chạy ổn định trên Staging (`https://baolong-staging.onrender.com`), sau đó merge `develop` → `main` để deploy Production.

## 2. Phạm vi & File dự kiến thay đổi
- `docs/BaoCao_QA/` (cập nhật kết quả test thực tế Sprint 1–2)
- `README.md` (cập nhật link Staging/Production & danh sách module hoàn chỉnh)
- Google Docs `SRS v2.2` & Google Sheet `KeHoach_PhanCong_N5-Django.xlsx` (đồng bộ danh sách phân công & RTM)

## 3. Các bước thực hiện
1. Chạy `python manage.py setup_groups` và `python manage.py seed_test_accounts` trên Staging; kiểm tra đủ 5 tài khoản (`qa_admin`, `qa_editor`, `qa_ir`, `qa_hr`, `qa_cskh`) theo `BaoLong_Checklist_GiaoDien_PhanQuyen_5TaiKhoan_v1.0.md`.
2. Kiểm tra hiển thị giao diện, ảnh Cloudinary, chuyển ngôn ngữ VI/EN và form nộp CV/Liên hệ trên `https://baolong-staging.onrender.com`.
3. Cập nhật 5 điểm chỉnh sửa nhỏ trong `SRS v2.2` (bảng phân công `3.2`/`13.1`, `OI-08`, tổng 61 FR ở Chương 4, điền Test Case RTM & ký duyệt Chương 14).
4. Mở Pull Request `develop` → `main`, chờ CI pass `100%` rồi merge để kích hoạt `deploy-production`.
5. Kiểm tra Production URL và chụp ảnh minh chứng nộp bài / đóng Sprint trên Jira.

## 4. Lưu ý kỹ thuật (Migration / Env / Phụ thuộc)
- Không merge sang `main` nếu `Django CI / django-check` chưa xanh hoặc còn migration chưa áp dụng.
- Xác nhận biến môi trường Production trên Render (`SECRET_KEY`, `DEBUG=False`, `DATABASE_URL`, `CLOUDINARY_URL`, `ALLOWED_HOSTS`).

## 5. Cách kiểm tra (Verification)
- [ ] `python manage.py check --deploy --settings=config.settings.prod`
- [ ] `python manage.py makemigrations --check --dry-run`
- [ ] `python manage.py test`
- [ ] Kiểm tra thủ công toàn bộ luồng trên Staging & Production
