# BL-10: Deploy Staging & Production (Render + PostgreSQL Public + Cloudinary + UptimeRobot)

- **Thẻ Jira:** `BL-10`
- **Sprint:** `Sprint_1`
- **Nhánh:** `devops-BL-10-deploy-render` (tách từ `develop`, PR vào `develop`)
- **Người thực hiện:** Hiếu

---

## 1. Mục tiêu
Chuẩn bị sẵn cấu hình triển khai môi trường Staging (`develop`) và Production (`main`) trên Render.com với chi phí 0đ, kết hợp PostgreSQL Public (Neon/Aiven), Cloudinary và UptimeRobot (`/healthz/`).

---

## 2. Phạm vi & File dự kiến tạo
- `docs/KeHoach/Sprint_1/BL-10_deploy-render.md` — file kế hoạch
- `build.sh` — script build chạy trên Render (`pip install -r requirements/prod.txt`, `collectstatic`, `migrate --noinput`, `setup_groups`, `seed_core_data`)
- `render.yaml` — Render Blueprint khai báo 2 Web Service free (`baolong-staging` bám nhánh `develop`, `baolong-prod` bám nhánh `main`)

---

## 3. Các bước thực hiện
1. Tạo `build.sh` với `set -o errexit` và chạy đầy đủ các bước build/migrate/seed cho môi trường `config.settings.prod`.
2. Tạo `render.yaml` khai báo `baolong-staging` (`develop`) và `baolong-prod` (`main`), `healthCheckPath: /healthz/`, `gunicorn config.wsgi:application`, và các biến môi trường (`DJANGO_SETTINGS_MODULE`, `SECRET_KEY`, `DATABASE_URL`, `CLOUDINARY_URL`, `ALLOWED_HOSTS`, `CSRF_TRUSTED_ORIGINS`, `MAIN_HOST`, `BCTN_HOST`).
3. Kiểm tra cấu hình production bằng `python manage.py check --settings=config.settings.prod` và `makemigrations --check --dry-run`.
4. Phần thao tác web (Neon/Aiven, Render, Cloudinary, UptimeRobot) bàn giao cho người phụ trách điền secret trực tiếp trên dashboard Render.

---

## 4. Cách kiểm tra
- [ ] `python manage.py check --settings=config.settings.prod` (không lỗi)
- [ ] `python manage.py makemigrations --check --dry-run`
- [ ] Deploy lên Render thành công và `/healthz/` trả về `200 OK`

