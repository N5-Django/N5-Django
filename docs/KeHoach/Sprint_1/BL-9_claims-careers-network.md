# BL-9: Xây dựng app Bồi thường, Liên hệ, Tuyển dụng & Mạng lưới (`MOD-07`, `MOD-08`, `MOD-09`)

- **Thẻ Jira:** [`BL-9`](https://n5-django-baolong.atlassian.net/browse/BL-9)
- **Sprint:** `Sprint_1` *(triển khai theo lộ trình `MOD-07`, `MOD-08`, `MOD-09` của SRS v2.1 / SDS v1.1)*
- **Nhánh triển khai:** `claims-network-BL-9-modules` *(tách từ `develop` mới nhất `4d71442` đã có `core`, `products`, `pages`, `news`)*
- **Người thực hiện:** Huỳnh Vương Thanh Nhã

## 1. Mục tiêu
Xây dựng đầy đủ 3 app còn thiếu trên `develop` theo **SRS v2.1 (`FR-043` → `FR-052`)** và **SDS v1.1 (`DB-17` → `DB-21`, `API-008` → `API-011`, `API-025`, `OI-06`, `OI-07`)**, đồng thời xử lý dứt điểm các link 404 hiện có trên thanh điều hướng & footer (`/boi-thuong`, `/lien-he`, `/tuyen-dung-dai-ly/...`, `/mang-luoi`):
1. `apps/network` (`MOD-08`): `Province`, `Branch`, fixture 63 tỉnh/thành mẫu, trang tra cứu mạng lưới + JSON `/mang-luoi/data.json`, import CSV trong Admin (`VR-015`).
2. `apps/careers` (`MOD-07`): `JobPosting`, `JobApplication` (`cv_file` lưu `PRIVATE_MEDIA_ROOT`), trang danh sách/chi tiết/ứng tuyển, `UNIQUE(job, email)` (`BR-007`), chặn tin quá hạn (`BR-006`), rate limit 5 lần/giờ/IP (`BR-011`), xuất CSV Admin.
3. `apps/contact` (`MOD-09`): `ContactRequest` + proxy `AgentRegistration` (`attachment` lưu `PRIVATE_MEDIA_ROOT`), tiếp nhận `CONTACT`/`CONSULT`/`AGENT`/`CLAIM`/`FEEDBACK`, lưu ý `BR-009` cho thông báo tổn thất, `handled_at` khi `DONE` (`BR-003`), email `transaction.on_commit`.
4. Dùng chung (`apps/core/`): `PrivateMediaStorage`, kiểm tra quyền `API-025` (`/admin/private/<app>/<model>/<pk>/<field>/`), `purge_personal_data` (`OI-06`).

## 2. Phạm vi & File dự kiến thay đổi
- `apps/core/`: `storage.py`, `validators.py`, `services.py`, `views.py`, `management/commands/purge_personal_data.py`
- `apps/network/`: toàn bộ app `models.py`, `admin.py`, `translation.py`, `selectors.py`, `views.py`, `urls.py`, `tests.py`, `migrations/0001_initial.py`, `fixtures/provinces.json`
- `apps/careers/`: toàn bộ app `models.py`, `admin.py`, `translation.py`, `forms.py`, `views.py`, `urls.py`, `tests.py`, `migrations/0001_initial.py`
- `apps/contact/`: toàn bộ app `models.py`, `admin.py`, `forms.py`, `views.py`, `urls.py`, `tests.py`, `migrations/0001_initial.py`
- `templates/network/`, `templates/careers/`, `templates/contact/`, `static/css/main/bl9.css`
- `config/settings/base.py`, `config/urls.py`

## 3. Các bước thực hiện
1. Bổ sung `PrivateMediaStorage`, shared upload/phone validators, rate limiter & `admin_private_file` (`API-025`) và `purge_personal_data` (`OI-06`) trong `apps/core/`.
2. Xây dựng `apps/network/` (`Province`, `Branch`, JSON `/mang-luoi/data.json`, UI lọc miền/tỉnh/từ khóa).
3. Xây dựng `apps/careers/` (`JobPosting`, `JobApplication`, form ứng tuyển, UI tuyển dụng & route alias `/tuyen-dung-dai-ly/`).
4. Xây dựng `apps/contact/` (`ContactRequest`, `AgentRegistration`, form Liên hệ / Đại lý / Tổn thất-Bồi thường `/boi-thuong/`, `/thong-bao-ton-that/`, `/san-pham/<slug>/tu-van/`).
5. Đăng ký `INSTALLED_APPS` + `config/urls.py`, chạy `makemigrations`, `migrate`, seed dữ liệu mẫu, chạy `check` & `test` và kiểm tra trực tiếp trên local.

## 4. Lưu ý kỹ thuật (Migration / Env / Phụ thuộc)
- `ContactRequest.product` đã liên kết thẳng `ForeignKey('products.Product', on_delete=models.SET_NULL)` khớp `DB-21` nhờ `feature/products` đã có trên `develop`.
- `PrivateMediaStorage` trỏ trực tiếp `settings.PRIVATE_MEDIA_ROOT` nên dù bật `CLOUDINARY_URL` thì CV/tệp đính kèm vẫn chỉ lưu riêng tư trên máy chủ.

## 5. Cách kiểm tra (Verification)
- [ ] `python manage.py check`
- [ ] `python manage.py makemigrations --check --dry-run`
- [ ] `python manage.py test`
- [ ] Kiểm tra thủ công toàn bộ các trang `/mang-luoi/`, `/tuyen-dung/`, `/tuyen-dung-dai-ly/`, `/boi-thuong/`, `/thong-bao-ton-that/`, `/dang-ky-dai-ly/`, `/lien-he/` và `/admin/` trên local.
