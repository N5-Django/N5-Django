# BL-10 (Bổ sung): Chuẩn hóa CI/CD chuyên nghiệp & Zero-Downtime

- **Thẻ Jira liên quan:** `BL-10` (bổ sung chuẩn hóa CI/CD)
- **Sprint:** `Sprint_1`
- **Nhánh:** `devops-BL-10-cicd-hardening` (tách từ `develop`, PR vào `develop`)
- **Người thực hiện:** Hiếu

---

## 1. Mục tiêu
1. Nâng cấp CI (`.github/workflows/ci.yml`) để kiểm tra đầy đủ cả cấu hình `dev` và `prod`, `collectstatic`, `migrate`, lệnh `seed_*` và toàn bộ `test` trên PostgreSQL 16.
2. Thêm workflow CD (`.github/workflows/cd.yml`) chỉ kích hoạt deploy lên Render (qua Deploy Hook trong GitHub Secrets) **sau khi `Django CI` xanh hoàn toàn**, kèm bước smoke test `/healthz/` để phát hiện sớm lỗi và giữ nguyên bản cũ nếu build lỗi.
3. Chuẩn hóa `build.sh` để đảm bảo mỗi lần deploy lên Staging/Production đều kiểm tra cấu hình prod, gom static sạch (`--clear`) và nạp đủ dữ liệu nền (`setup_groups`, `seed_core_data`, `seed_products`).

---

## 2. Phạm vi & File thay đổi
- `docs/KeHoach/Sprint_1/BL-10_cicd-hardening.md`
- `.github/workflows/ci.yml`
- `.github/workflows/cd.yml`
- `build.sh`

---

## 3. Cách kiểm tra
- [ ] `python manage.py check` và `python manage.py check --settings=config.settings.prod`
- [ ] `python manage.py makemigrations --check --dry-run`
- [ ] `python manage.py collectstatic --noinput --clear` (với `config.settings.prod`)
- [ ] `python manage.py test` trên PostgreSQL 16
- [ ] CI trên GitHub chạy xanh cho PR này

