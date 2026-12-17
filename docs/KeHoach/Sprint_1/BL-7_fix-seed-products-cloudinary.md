# BL-7 (Hotfix): Sửa lỗi `seed_products` tạo PDF không hợp lệ khi upload Cloudinary

- **Thẻ Jira:** `BL-7` (hotfix lỗi deploy từ `BL-10`)
- **Sprint:** `Sprint_1`
- **Nhánh:** `products-BL-7-fix-seed-pdf` (tách từ `develop`, PR vào `develop`)
- **Người thực hiện:** Hiếu

---

## 1. Nguyên nhân
Khi chạy `bash build.sh` trên Render (`CLOUDINARY_URL` bật `MediaCloudinaryStorage`), lệnh `python manage.py seed_products` gọi `default_storage.save(path, ContentFile(content_factory()))` với file PDF mẫu tạo thủ công thiếu `Page`/`xref`, dẫn đến `cloudinary.exceptions.BadRequest: Invalid PDF file`. Ngoài ra, tệp `.docx` mẫu nếu upload qua `MediaCloudinaryStorage` (`resource_type='image'`) cũng có thể bị từ chối.

---

## 2. Phương án sửa
1. Dùng `Pillow` (`Image.save(..., format='PDF')`) trong `_placeholder_document` để sinh PDF 1.4 hợp lệ (có `Page`, `/MediaBox`, `xref`, `startxref`, `%%EOF`).
2. Trong `_ensure_file` của `apps/products/management/commands/seed_products.py`, nếu `default_storage.save` bị lỗi khi upload tệp không phải ảnh (như `.docx` trên `MediaCloudinaryStorage`), tự động fallback sang `RawMediaCloudinaryStorage` (hoặc ghi cảnh báo an toàn thay vì làm sập `build.sh`).

---

## 3. File thay đổi
- `docs/KeHoach/Sprint_1/BL-7_fix-seed-products-cloudinary.md`
- `apps/products/management/commands/seed_products.py`

---

## 4. Cách kiểm tra
- [ ] `python manage.py check`
- [ ] `python manage.py makemigrations --check --dry-run`
- [ ] `python manage.py seed_products` (kiểm tra file PDF sinh ra có `xref` và `%%EOF`)
- [ ] `python manage.py test apps.products`

