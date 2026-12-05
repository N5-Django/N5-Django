# BL-5: Init Django Project & Core Settings (MOD-01 core)

- **Thẻ Jira:** [BL-5](https://n5-django-baolong.atlassian.net/browse/BL-5) *(Epic: `BL-1` — Setup Project & Infra)*
- **Sprint:** Sprint_1 (`NDBLBL Sprint 1`)
- **Nhánh chính:** `feature/core-common`
- **Nhánh con:** `core-BL-5-init-project`
- **Người thực hiện:** Châu Tuấn Kiệt (`ChauKiet`)

---

## 1. Mục tiêu
Khởi tạo bộ khung dự án **Django 5.2** chuẩn cho hệ thống CMS Bảo hiểm Bảo Long (`N5-Django`) bám sát thiết kế `MOD-01 core` trong `SDS v1.1`:
- Tách cấu hình theo môi trường (`base / dev / prod`) đọc biến từ `.env` (PostgreSQL 16+ / SQLite dev, `LocMemCache` / `Redis` fallback theo `REDIS_URL`, `django-ckeditor-5` + `nh3`, `django-modeltranslation`, `django-axes`).
- Xây dựng cơ chế định tuyến 2 site (`SiteRouterMiddleware` cho 2 subdomain + đường dẫn dự phòng `/bctn/<năm>/` theo `OI-02`).
- Xây dựng 3 model nền tảng của `apps/core/` (`SiteSetting`, `MenuItem`, `Banner`), cấu hình Django Admin, context processor, lệnh `setup_groups`, endpoint `/healthz` và view phục vụ tệp `private`.
- Dựng sẵn khung CSS dùng chung (`static/css/tokens.css`, `base.css`), khung `templates/` (`main/`, `bctn/`, `blocks/`) và `scripts/`.
- Hoàn thiện thông tin Stack & hướng dẫn chạy trong `AGENTS.md` và `README.md`.

---

## 2. Cấu trúc thư mục mục tiêu & Ý nghĩa từng thành phần

```text
N5-Django/
├── manage.py                       # Công cụ dòng lệnh Django (runserver, migrate, check, test...)
├── requirements.txt                # File gốc trỏ về requirements/base.txt để GitHub Actions CI tự cài
├── requirements/
│   ├── base.txt                    # Thư viện cốt lõi (Django 5.2, environ, psycopg, ckeditor-5, nh3, modeltranslation, axes, Pillow)
│   ├── dev.txt                     # Thư viện phục vụ phát triển (debug-toolbar, ruff...)
│   └── prod.txt                    # Thư viện production (gunicorn, whitenoise, redis...)
├── config/                         # Gói cấu hình toàn dự án (chỉ chứa config, không chứa nghiệp vụ)
│   ├── __init__.py
│   ├── asgi.py                     # Điểm vào ASGI (production)
│   ├── wsgi.py                     # Điểm vào WSGI cho Gunicorn (production)
│   ├── urls.py                     # Định tuyến URL cho Website chính (MAIN) + /admin/ + /bctn/<năm>/ dự phòng + /healthz
│   ├── urls_bctn.py                # Định tuyến URL riêng cho Microsite BCTN 2025
│   └── settings/
│       ├── __init__.py
│       ├── base.py                 # Cấu hình dùng chung, đọc biến từ .env, cài đặt middleware/ORM/cache/storage
│       ├── dev.py                  # Cấu hình phát triển (DEBUG=True, LocMemCache, console email)
│       └── prod.py                 # Cấu hình production (DEBUG=False, HTTPS/HSTS, Redis fallback LocMem)
├── apps/                           # Chứa toàn bộ các app nghiệp vụ (MOD-01 → MOD-10)
│   ├── __init__.py
│   └── core/                       # MOD-01: Nền tảng dùng chung toàn hệ thống
│       ├── __init__.py
│       ├── apps.py                 # Khai báo CoreConfig (name = "apps.core")
│       ├── models.py               # DB-01 SiteSetting, DB-02 MenuItem, DB-03 Banner (kèm validation video/ảnh)
│       ├── admin.py                # BaoLongAdminSite + cấu hình ModelAdmin cho 3 bảng core & LogEntry (chỉ đọc)
│       ├── middleware.py           # SiteRouterMiddleware (phân luồng MAIN / BCTN theo Host header)
│       ├── context_processors.py   # Truyền site_setting, header_menus, footer_menus ra mọi template
│       ├── selectors.py            # Các hàm truy vấn dữ liệu dùng chung (cache menu, cấu hình site)
│       ├── views.py                # healthz (kiểm tra DB 200/503) và private_file (tải file riêng tư có kiểm tra quyền)
│       ├── urls.py                 # URL nội bộ của core (nếu cần tách)
│       ├── management/
│       │   └── commands/
│       │       └── setup_groups.py # Lệnh khởi tạo 4 nhóm quyền chuẩn theo SDS v1.1
│       ├── migrations/
│       │   └── 0001_initial.py     # Migration khởi tạo bảng core_sitesetting, core_menuitem, core_banner
│       └── tests.py                # Unit test cho models, SiteRouter, healthz, private_file, setup_groups
├── templates/                      # Giao diện HTML dùng chung cho cả 2 website
│   ├── main/                       # Layout gốc & template của Website chính (base.html, includes/...)
│   ├── bctn/                       # Layout gốc của Microsite BCTN 2025
│   └── blocks/                     # Thư mục đặt 13 template khối nội dung (Sprint 1 - MOD-02 sử dụng)
├── static/                         # Tài nguyên tĩnh (CSS, JS, ảnh hệ thống)
│   ├── css/
│   │   ├── tokens.css              # Biến CSS dùng chung (--bl-primary, --bl-accent, font, spacing) - cấm hardcode ở module khác
│   │   ├── base.css                # Reset & style khung layout chung (header, footer, nút)
│   │   ├── main/                   # CSS riêng từng module website chính (pages.css, products.css...)
│   │   └── bctn/                   # CSS riêng cho microsite bctn2025
│   ├── js/
│   └── img/
├── scripts/                        # Script tiện ích nạp dữ liệu mẫu (94 chi nhánh CSV, dữ liệu BCTN 2025...)
├── media/                          # (Không commit) Thư mục chứa ảnh, video, PDF tải lên công khai
├── private/                        # (Không commit) Thư mục chứa CV, hồ sơ đính kèm bảo mật
├── logs/                           # (Không commit) Thư mục chứa logs/app.log (rotating)
├── docs/                           # Tài liệu quy trình, kiến trúc, kế hoạch Sprint, known-issues
├── .env                            # (Không commit) Biến môi trường cục bộ của từng máy
├── .env.example                    # Mẫu biến môi trường chuẩn cho cả nhóm
├── AGENTS.md                       # Luật làm việc cho AI Agent & quy ước code
└── README.md                       # Danh sách thành viên & hướng dẫn cài đặt chạy dự án
```

---

## 3. Các bước thực hiện
1. **Khởi tạo môi trường & khung Django:**
   - Tạo `.venv`, cài đặt `Django>=5.2,<5.3`, `django-environ`, `psycopg[binary]`, `django-ckeditor-5`, `nh3`, `django-modeltranslation`, `django-axes`, `Pillow`.
   - Chạy `django-admin startproject config .`, tách `config/settings/` (`base.py`, `dev.py`, `prod.py`), cập nhật `manage.py`, `wsgi.py`, `asgi.py`.
   - Cấu hình `requirements.txt` ở gốc trỏ về `requirements/base.txt` để `.github/workflows/ci.yml` tự cài được khi chạy CI.
2. **Dựng cấu trúc thư mục dùng chung (`templates/`, `static/`, `scripts/`, `media/`, `private/`, `logs/`):**
   - Tạo `templates/main/`, `templates/bctn/`, `templates/blocks/`.
   - Tạo `static/css/tokens.css` (biến màu/font chuẩn) và `static/css/base.css`.
   - Kiểm tra `.gitignore` đã loại trừ `media/`, `private/`, `logs/`, `.env`, `.venv/`, `db.sqlite3`.
3. **Tạo app `apps/core/` & Models (`DB-01` → `DB-03`):**
   - Tạo `apps/core` (`name = "apps.core"`), đăng ký vào `INSTALLED_APPS`.
   - Viết 3 model `SiteSetting` (`DB-01`), `MenuItem` (`DB-02`), `Banner` (`DB-03`) hỗ trợ song ngữ `*_vi` / `*_en`, `clean()` validate dung lượng/định dạng video & ảnh (`OI-05`).
   - Chạy `python manage.py makemigrations` và `python manage.py migrate`.
4. **Định tuyến 2 site, Admin, Selectors, Context Processor & Lệnh hệ thống:**
   - Cài đặt `SiteRouterMiddleware` (dựa trên `MAIN_HOST` / `BCTN_HOST`) và đường dẫn dự phòng `/bctn/<năm>/`.
   - Viết `selectors.py`, `context_processors.py`, `admin.py`, view `/healthz`, view tải file `private_file` kiểm tra quyền.
   - Viết management command `setup_groups` khởi tạo các nhóm quyền chuẩn theo `SDS v1.1`.
5. **Viết Unit Test & Cập nhật tài liệu:**
   - Viết test trong `apps/core/tests.py` cho `SiteSetting`, `MenuItem`, `Banner`, `SiteRouter`, `/healthz`, `private_file`, `setup_groups`.
   - Điền phần `<điền>` trong `AGENTS.md`, cập nhật `README.md` (danh sách thành viên + hướng dẫn chạy).

---

## 4. Lưu ý kỹ thuật (Migration / Env / Phụ thuộc)
- **Migration:** Tạo `apps/core/migrations/0001_initial.py` đầu tiên; kiểm tra `git pull origin feature/core-common` trước khi `makemigrations`.
- **Biến môi trường:** Chỉ đọc qua `.env` (khớp `.env.example`: `SECRET_KEY`, `DEBUG`, `ALLOWED_HOSTS`, `DATABASE_URL`, `MAIN_HOST`, `BCTN_HOST`, `REDIS_URL`, `CSRF_TRUSTED_ORIGINS`…). Tuyệt đối không commit `.env`.
- **Phụ thuộc:** `MOD-01 core` là nền tảng cho `MOD-02 pages` (`Đô`) và các app khác ở Sprint 1–2, cần hoàn thành và merge vào `feature/core-common` → `develop` sớm.

---

## 5. Cách kiểm tra (Verification)
- [ ] `python manage.py check`
- [ ] `python manage.py makemigrations --check --dry-run`
- [ ] `python manage.py test`
- [ ] Kiểm tra thủ công: chạy `runserver`, truy cập Django Admin quản trị `SiteSetting` / `MenuItem` / `Banner`, kiểm tra `/healthz` trả `200 OK`, chụp ảnh minh chứng gắn vào thẻ Jira `BL-5`.
