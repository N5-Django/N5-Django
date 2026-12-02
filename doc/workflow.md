# Quy trình làm việc nhóm (Workflow) — N5-Django

Tài liệu này quy định cách quản lý Git, quy tắc viết code và quy trình phối hợp giữa các thành viên trong dự án **N5-Django**.

---

## 1. Mô hình nhánh Git (GitHub Flow)

Dự án sử dụng mô hình **GitHub Flow** đơn giản:

- **`main`**: Nhánh chính, luôn ở trạng thái chạy ổn định. **Cấm push trực tiếp** lên `main`.
- **Nhánh công việc**: Mọi tính năng mới, sửa lỗi, hoặc cập nhật tài liệu đều phải tách nhánh mới từ `main`.

### Quy ước đặt tên nhánh

| Tiền tố | Mục đích | Ví dụ |
| :--- | :--- | :--- |
| `feat/` | Thêm tính năng mới | `feat/user-auth`, `feat/course-crud` |
| `fix/` | Sửa lỗi | `fix/login-redirect`, `fix/pagination-bug` |
| `refactor/` | Tối ưu, sắp xếp lại code (không đổi tính năng) | `refactor/order-service` |
| `docs/` | Viết hoặc cập nhật tài liệu | `docs/api-guide`, `docs/workflow` |
| `chore/` | Cấu hình dự án, CI/CD, cập nhật thư viện | `chore/setup-ci`, `chore/update-deps` |

---

## 2. Quy trình làm việc từng bước

### Bước 1: Nhận việc trên GitHub
- Chọn hoặc được giao 1 **Issue** trên GitHub Projects (chuyển trạng thái sang `In Progress`).
- Đọc kỹ yêu cầu của Issue trước khi tạo nhánh.

### Bước 2: Cập nhật `main` và tách nhánh mới
```bash
git checkout main
git pull origin main
git checkout -b feat/ten-tinh-nang
```

### Bước 3: Code, kiểm tra và Commit
- Chia nhỏ công việc thành các commit rõ nghĩa.
- Đặt tên commit theo chuẩn **Conventional Commits**:
  - `feat: thêm chức năng đăng ký tài khoản`
  - `fix: sửa lỗi không load được ảnh đại diện`
  - `docs: cập nhật hướng dẫn cài đặt trong README`
  - `chore: thêm django-filter vào requirements.txt`

### Bước 4: Đồng bộ với `main` và đẩy nhánh lên GitHub
Trước khi tạo Pull Request, kéo code mới nhất từ `main` để xử lý conflict (nếu có) ngay tại máy:
```bash
git pull origin main
git push -u origin feat/ten-tinh-nang
```

### Bước 5: Tạo Pull Request (PR) & Review
1. Mở Pull Request từ nhánh của bạn vào `main`, chuyển Issue sang `In Review`.
2. Mô tả ngắn gọn trong PR:
   - Đã làm gì / liên kết tới Issue nào (`Closes #<số-issue>`).
   - Cách kiểm tra / chạy thử.
   - Ảnh chụp màn hình (nếu có thay đổi giao diện).
3. Chờ **CI tự động (GitHub Actions)** chạy xanh toàn bộ.
4. Có ít nhất **1 thành viên khác review và Approve** mới được phép merge (ưu tiên dùng **Squash and merge** và xóa nhánh sau khi merge).

---

## 3. Quy định kỹ thuật riêng cho Django

Để tránh xung đột (conflict) và lỗi môi trường giữa các máy:

1. **Các file/thư mục KHÔNG BAO GIỜ commit**:
   - `.env` (chỉ commit `.env.example`)
   - `db.sqlite3`
   - `venv/` hoặc `.venv/`
   - `__pycache__/`, `*.pyc`
   - `media/` (file upload khi test)
2. **Thư viện (`requirements.txt`)**:
   - Khi cài thêm thư viện mới, cập nhật `requirements.txt` và ghi chú rõ trong PR để các thành viên khác chạy `pip install -r requirements.txt`.
3. **Database & Migrations**:
   - Mỗi người chủ yếu tạo migration cho app mình phụ trách.
   - Khi sửa `models.py`, bắt buộc chạy `python manage.py makemigrations` và commit file migration kèm theo.
   - Trước khi tạo PR, chạy `python manage.py migrate` và kiểm tra xem có bị trùng số thứ tự migration với nhánh `main` hay không.
4. **Templates & Static**:
   - Đặt trong thư mục con theo tên app (ví dụ: `templates/users/login.html`) để tránh trùng tên file giữa các thành viên.
5. **Kiểm tra trước khi push**:
   ```bash
   python manage.py check
   python manage.py makemigrations --check --dry-run
   python manage.py test
   ```

---

## 4. Quy định bảo vệ nhánh `main` trên GitHub

Maintainer / Leader cấu hình trong **Settings → Branches → Branch protection rules** cho `main`:
- Bật **Require a pull request before merging** (tối thiểu **1 approval**).
- Bật **Require status checks to pass before merging** (chọn job CI của GitHub Actions).
- Không cho phép force-push hoặc xóa nhánh `main`.
- Bật tự động xóa nhánh sau khi merge PR.

---

## 5. Quy trình CI/CD (GitHub Actions)

Mỗi khi có `push` hoặc `pull_request` vào nhánh `main`, workflow CI (`.github/workflows/ci.yml`) sẽ tự động chạy:
1. Cài đặt Python và các thư viện trong `requirements.txt`.
2. Kiểm tra code style / lint (`ruff check .`).
3. Kiểm tra cấu hình hệ thống Django (`python manage.py check`).
4. Kiểm tra thiếu file migration (`python manage.py makemigrations --check --dry-run`).
5. Chạy toàn bộ test (`python manage.py test`).

> Nếu bất kỳ bước nào báo đỏ, tác giả PR cần sửa trên nhánh của mình và push lại cho đến khi CI báo xanh.

