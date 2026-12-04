# Quy ước làm việc — Website Tổng công ty Cổ phần Bảo hiểm Bảo Long

Tài liệu tóm tắt quy tắc Git và phát triển Django cho đồ án. Xem hướng dẫn đầy đủ, ví dụ lệnh và quy trình review tại [docs/GIT_FLOW.md](docs/GIT_FLOW.md).

---

## 1. Luồng nhánh Git (4 tầng)

```text
main  ←  develop  ←  feature/<module>  ←  <module>-<JIRA-KEY>-<mô-tả>
```

- **`main`**: Bản ổn định (demo / nộp bài). Chỉ merge từ `develop` qua PR khi đã test toàn bộ.
- **`develop`**: Nhánh tích hợp các module. Chỉ merge từ `feature/<module>` qua PR.
- **`feature/<module>`** (7 nhánh chính tách từ `develop`):
  1. `feature/core-common` *(làm trước vì các app khác phụ thuộc vào nó)*
  2. `feature/pages-about`
  3. `feature/products`
  4. `feature/news-investors`
  5. `feature/claims-contact`
  6. `feature/careers-network`
  7. `feature/annual-report` *(tách từ `develop` sau khi `feature/pages-about` xong model Page/Section)*
- **Nhánh con theo thẻ Jira**: Tách từ `feature/<module>`, đặt tên `<module>-<JIRA-KEY>-<mô-tả-ngắn-không-dấu>` (ví dụ: `products-BL-12-category-model`). **Không** đặt dưới tiền tố `feature/`.

---

## 2. Quy tắc Git & Pull Request

- **Không commit trực tiếp** vào `main` và `develop`.
- Mở PR từ nhánh con vào **`feature/<module>`** (không mở thẳng vào `main` hay `develop`).
- Dùng **Squash and merge** khi duyệt PR và xóa nhánh con sau khi merge.

---

## 3. Quy ước Commit Message

Dùng dạng `loại(module): <JIRA-KEY> mô tả ngắn`:
- `feat(products): BL-12 thêm model ProductCategory`
- `fix(claims-contact): BL-25 sửa lỗi validation form liên hệ`
- `docs(core-common): BL-03 cập nhật hướng dẫn cấu hình`
- `refactor(careers-network): BL-40 tối ưu truy vấn chi nhánh`
- `chore: cập nhật .gitignore`

---

## 4. Quy tắc Django

- Mỗi nhánh chỉ sửa trong app của mình; cần đụng app khác phải báo nhóm trước.
- **Trước khi chạy `python manage.py makemigrations`**, bắt buộc pull nhánh chính của module về để tránh xung đột migration:
  ```bash
  git pull origin feature/<module>
  ```
- Không sửa migration cũ đã merge; muốn thay đổi hãy tạo migration mới.
- Không commit `.env`, `db.sqlite3`, `venv/`, `__pycache__/`, `media/`, `staticfiles/`.

---

## 5. Quy tắc khi dùng AI hỗ trợ & Kiểm thử trước PR

- **Luật cứng về Kế hoạch (Plan) — không có ngoại lệ**: mọi task trước khi code đều bắt buộc tạo file kế hoạch tại `docs/KeHoach/Sprint_<x>/<JIRA-KEY>_<mô-tả>.md` (theo mẫu [docs/KeHoach/README.md](docs/KeHoach/README.md)), duyệt xong mới code và **bắt buộc commit + push file plan này lên cùng với code trong PR**. Luôn tự review `git diff` trước khi commit.
- **Không** để AI tự ý `git commit` hoặc `git push`.
- **Không** dán mật khẩu, `SECRET_KEY` hoặc API key vào công cụ AI.
- Cập nhật `.env.example` nếu có thêm biến môi trường mới và ghi chú lỗi đã gặp vào `docs/known-issues/<module>.md` (nếu cần).
- Bắt buộc chạy thành công các lệnh sau trước khi mở Pull Request vào `feature/<module>`:
  ```bash
  python manage.py check
  python manage.py makemigrations --check --dry-run
  python manage.py test
  ```
