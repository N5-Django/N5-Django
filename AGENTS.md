# AGENTS.md — Quy tắc cho AI Agent (N5-Django)

## 1. Tổng quan
- Dự án: Website Tổng công ty Cổ phần Bảo hiểm Bảo Long (Python / Django).
- Stack: Python <điền>, Django <điền>, DB <điền>, đa ngôn ngữ: <điền thư viện đã chốt>.
- Chạy dự án: <điền lệnh tạo venv, cài requirements, migrate, runserver>.
- Đọc trước khi làm: `CONTRIBUTING.md`, `docs/GIT_FLOW.md`, `docs/KeHoach/README.md`, `docs/known-issues/`.

## 2. Git
- Luồng: main ← develop ← feature/<module> ← nhánh con `<module>-<JIRA-KEY>-<mô-tả>` (vd: `products-BL-12-category-model`).
- Nhánh con KHÔNG đặt dưới tiền tố `feature/`.
- PR của nhánh con có base là `feature/<module>`, không phải main/develop.

## 3. Phạm vi sửa code
- Chỉ sửa trong app thuộc module của issue đang làm. Cần đụng app khác thì hỏi người dùng trước.
- Không sửa migration cũ đã merge; đổi model thì tạo migration mới, và phải
  `git pull origin feature/<module>` trước khi `makemigrations`.
- Không hardcode `SECRET_KEY`, mật khẩu DB, API key; đọc qua `.env` và cập nhật `.env.example`
  khi thêm biến mới. Không đọc, in hay dán nội dung `.env`.

## 4. Quy trình bắt buộc
1. Plan: **bắt buộc** mọi task trước khi code đều phải tạo file kế hoạch tại
   `docs/KeHoach/Sprint_<x>/<JIRA-KEY>_<mô-tả>.md` (theo mẫu `docs/KeHoach/README.md`)
   và chờ người dùng duyệt trước khi sửa code (không có ngoại lệ).
2. Code trong phạm vi đã duyệt.
3. Kiểm tra trước khi báo xong:
   `python manage.py check`
   `python manage.py makemigrations --check --dry-run`
   `python manage.py test`
4. Không tự `git commit` / `git push` (ngoại lệ: tác vụ thiết lập repo do trưởng nhóm yêu cầu rõ).
   Người làm tự xem `git diff`, chạy tay luồng chính, rồi commit theo `loại(module): <JIRA-KEY> mô tả ngắn`
   và **bắt buộc commit + push file kế hoạch lên cùng với code trong PR**.

## 5. Ghi chú kỹ thuật
- Lỗi đã gặp ghi vào `docs/known-issues/<module>.md` để lần sau không lặp lại.