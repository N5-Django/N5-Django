# AGENTS.md — Quy tắc cho AI Agent (N5-Django)

## 1. Tổng quan
- Dự án: Website Tổng công ty Cổ phần Bảo hiểm Bảo Long (Python / Django).
- Stack: Python 3.12, Django 5.2, DB PostgreSQL 16+ (bắt buộc cho cả local, CI và production), đa ngôn ngữ: `django-modeltranslation` + Django i18n (`vi`/`en`).
- Chạy dự án: `python -m venv .venv`, `.venv\Scripts\activate`, `pip install -r requirements.txt`, `python manage.py migrate`, `python manage.py setup_groups`, `python manage.py runserver`.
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

## 6. Quy ước Code, Giao diện & Bảo mật
1. **CSS & Giao diện:** Dùng biến CSS từ `static/css/tokens.css`, không hardcode mã màu/font rải rác; tách file CSS riêng theo module (`static/css/main/<app>.css`, `static/css/bctn/`), đặt tiền tố class theo module và hỗ trợ `prefers-reduced-motion`.
2. **Đa ngôn ngữ (i18n):** Dùng `django-modeltranslation` (`_vi`/`_en`) và `{% trans %}`; không viết rẽ nhánh thủ công `if lang == 'en'` trong template hay view.
3. **Tách `selectors.py` / `services.py`:** Logic lọc dữ liệu dùng chung đặt ở app sở hữu dữ liệu đó; app khác cần thì gọi lại, không viết trùng lặp câu query ở nhiều nơi.
4. **An toàn Git & Cấu hình chung:** Luôn kiểm tra `git status` trước khi `git add` (không `git add .` bừa bãi); PR tính năng không tự ý sửa `.github/workflows/`, `settings` chung hay `requirements.txt` khi chưa thống nhất; không đặt `ALLOWED_HOSTS = ["*"]` hay tắt test để qua CI.
5. **Báo lỗi (Bug) trên Jira:** Ghi rõ *Tóm tắt → Các bước tái hiện → Ảnh/log minh chứng → Nguyên nhân/Hướng sửa* trực tiếp trên thẻ Jira.
