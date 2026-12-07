# Known issues – app products (BL-7)

## 1. Validator ảnh/tệp gây lỗi 500 khi tệp vật lý bị thiếu
- **Hiện tượng:** `full_clean()` (Admin bấm Lưu) trên bản ghi có ảnh đã lưu nhưng tệp không còn trên ổ đĩa → `FileNotFoundError` (500). Gặp khi nạp dữ liệu mẫu chỉ có đường dẫn (`seed_products --no-files`) hoặc khi chuyển máy không chép `media/`.
- **Nguyên nhân:** `apps.core.validators.validate_image_file` đọc `value.size` cả với tệp đã lưu → Django phải mở tệp trên ổ đĩa.
- **Cách xử lý ở products:** `apps/products/validators.py` bọc lại (`validate_product_image`, `validate_product_document`) và chỉ kiểm tra **tệp mới tải lên**; tệp đã lưu thì bỏ qua.
- **Đề xuất cho core (chưa sửa – ngoài phạm vi BL-7):** áp dụng cùng cách trong `validate_image_file` / `validate_video_file` để Banner, SiteSetting… không bị lỗi tương tự.

## 2. Link trang chủ tới danh sách sản phẩm sai đường dẫn
- `templates/main/home.html` (core) đang trỏ `/san-pham/san-pham-ca-nhan` và `/san-pham/san-pham-doanh-nghiep` → 404.
- Đường dẫn đúng theo SDS v1.1 (API-003): `/san-pham/ca-nhan/` và `/san-pham/doanh-nghiep/` (`{% url 'products:list' customer_path='ca-nhan' %}`). Nhờ chủ module core sửa.

## 3. `run_local.bat` bước 1 báo "no issues" dù PostgreSQL đang tắt
- **Hiện tượng (07/12/2026):** dịch vụ `postgresql-x64-18` tắt → bước `[1/5]` vẫn qua, tới `[2/5] migrate` mới lỗi `connection timeout expired`.
- **Nguyên nhân:** `manage.py check --database default` với PostgreSQL không mở kết nối thật.
- **Cách xử lý:** bật dịch vụ (`Start-Service postgresql-x64-18`), tạo DB `baolong_dev`, điền mật khẩu trong `.env`, chạy lại. Đề xuất DevOps đổi bước 1 sang lệnh có kết nối thật (vd `manage.py showmigrations` hoặc `manage.py dbshell -- -c "select 1"`).

## 4. Giao diện mới (thiết kế lại 07/12/2026)
- **Bản dịch:** các chuỗi `{% trans %}` mới (tiêu đề mở đầu, bảng Cài đặt giao diện…) chưa có trong `locale/en`. Trang `/en/` vẫn hiện tên sản phẩm tiếng Anh, nhưng chữ giao diện còn tiếng Việt cho tới khi người phụ trách i18n chạy `makemessages` / `compilemessages`.
- **GSAP nạp từ CDN jsDelivr** (`gsap@3.13.0`), chưa gắn mã SRI. Nếu nhóm muốn không phụ thuộc CDN: chép 2 tệp vào `static/vendor/gsap/` và đổi đường dẫn trong `templates/main/products/_scripts.html`. CDN lỗi thì trang vẫn hiển thị đủ, chỉ mất hiệu ứng.
- **Hiệu ứng hiện dần:** khối nằm sẵn trong màn hình được hiện ngay bằng JS, không chờ `IntersectionObserver` (tab nền/ẩn có thể không vẽ khung hình mới → khối đứng ở trạng thái ẩn). Vùng quan sát kéo dài lên trên (`rootMargin: 100000px …`) để cuộn nhanh qua vẫn hiện.
- Chạy `seed_products` lại để sinh ảnh minh họa mới (`products/thumbs/seed-v2/`); ảnh cũ trong `seed/` không còn dùng, có thể xóa tay.
- Test gọi trang `/en/` phải trả ngôn ngữ về `vi` (`self.addCleanup(translation.activate, 'vi')`), nếu không test sau so URL sẽ ra `/en/...`.

## 5. Ghi chú khi chạy
- Cần `python manage.py migrate` rồi `python manage.py seed_products` (chạy lại không nhân đôi). Ảnh thẻ và tài liệu mẫu là tệp minh họa tự sinh trong `MEDIA_ROOT/products/.../seed/`.
- Slug `ca-nhan`, `doanh-nghiep` được dành cho trang danh sách; sản phẩm không được dùng 2 slug này.
