# BL-6: Trang Cổng tra cứu (`/tra-cuu/`) – quản trị nội dung và giao diện Kim Long

- **Thẻ Jira:** [BL-6](https://n5-django-baolong.atlassian.net/browse/BL-6)
- **Sprint:** Sprint_2
- **Nhánh con:** `pages-BL-6-cong-tra-cuu`, tách từ `develop` (sau PR 27)
- **Người thực hiện:** Nguyễn Anh Đô
- **Trạng thái:** đã duyệt và đã code (28/12/2026)

## 1. Mục tiêu

Theo góp ý của Kiệt trên thẻ ngày 27/12/2026:

- **Admin:** biên tập viên tự sửa được nội dung 2 thẻ tra cứu, không còn chữ viết cứng trong template.
- **Giao diện:** 2 thẻ theo phong cách Kim Long, có hình minh họa và hướng dẫn tra cứu nhanh.

## 2. Hiện trạng (kiểm tra trên staging 28/12/2026, sau PR 27)

Giữ nguyên phần Kiệt đã làm: đường dẫn `/tra-cuu/`, hai đường dẫn con chuyển thẳng sang hệ thống tra cứu và thanh toán của công ty, view `lookup_portal_page`.

Cần làm tiếp:

- **Hai thẻ đang hiện thành chữ trơn.** Template dùng `kl-band`, `kl-cards`, `kl-card`, `kl-eyebrow` nhưng chưa file CSS nào định nghĩa các lớp này. `/chinh-sach/` và 2 trang sản phẩm của BL-7 bị giống vậy.
- Tiêu đề, mô tả, nhãn nút, link đều viết cứng trong `lookup_portal.html`. View có lấy `PageBanner` khóa `lookup` nhưng template không dùng.
- `/en/tra-cuu/` vẫn hiện tiếng Việt vì chưa có bản dịch.
- Chưa có hình minh họa và phần hướng dẫn.

## 3. Quản trị nội dung: dùng bảng có sẵn, không tạo migration

| Nội dung trên trang | Sửa ở mục nào trong `/admin/` | Khóa |
|---|---|---|
| Tiêu đề, câu dẫn đầu trang | Banner trang con (`PageBanner`) | `lookup` (khóa Kiệt đã đặt) |
| Thẻ Tra cứu thông tin: tiêu đề, mô tả, nhãn nút, link | Khối CTA (`CTABlock`) | `lookup_info` |
| Thẻ Thanh toán hợp đồng: như trên | Khối CTA (`CTABlock`) | `lookup_payment` |
| Hướng dẫn tra cứu | Trang tĩnh (`StaticPage`), soạn bằng CKEditor | `huong-dan-tra-cuu` |

Cả ba bảng đã có tiếng Việt và tiếng Anh. Tắt một khối thì thẻ đó ẩn. Hình minh họa gắn theo khóa thẻ, là hình vẽ trong giao diện, không sửa trong admin.

**Lưu ý:** `build.sh` chạy lại các lệnh seed ở mỗi lần deploy, và seed hiện tại dùng `update_or_create` nên ghi đè nội dung đã sửa trong admin. Dữ liệu mới của thẻ này dùng `get_or_create`: chỉ tạo khi chưa có.

## 4. Giao diện

- Viết CSS cho bộ khối `kl-band`, `kl-cards`, `kl-card`, `kl-eyebrow` trong `static/css/main/pages.css`. Đây là file dùng chung của các trang con, nên `/chinh-sach/` và 2 trang BL-7 cũng hết cảnh chữ trơn.
- 2 thẻ lớn cạnh nhau (điện thoại: xếp dọc), mỗi thẻ có hình minh họa, mô tả ngắn, một nút chính. Có ghi rõ nút mở trang khác ở tab mới.
- Phần hướng dẫn: các bước ngắn, giấy tờ cần có sẵn, hotline khi không tra được.
- Không làm form tra cứu giả: website không giữ dữ liệu hợp đồng.

## 5. File dự kiến thay đổi

- `apps/pages/`: `views.py`, `tests.py`, `management/commands/seed_pages.py` (trang hướng dẫn), `locale/en` (mới)
- `apps/core/`: `selectors.py` (lấy nhiều khối CTA theo khóa), `management/commands/seed_core_data.py` (banner và 2 khối CTA)
- `templates/pages/lookup_portal.html`, `templates/pages/_lookup_art.html` (mới, 2 hình minh họa), `static/css/main/pages.css`, `templates/pages/_layout.html` (số `?v=` và chỗ gắn lớp cho phần đầu trang)
- `templates/blocks/phien_ban.html`, `docs/PHIEN_BAN.md`: phiên bản 1.12.0

Không đụng settings, `config/urls.py`, `build.sh`.

## 6. Kiểm tra

- [x] `check`, `makemigrations --check --dry-run`, `test`
- [x] Test: trang VI/EN, sửa trong admin thì trang đổi theo, tắt khối thì ẩn thẻ, chạy seed 2 lần không mất nội dung đã sửa
- [ ] Soi `/tra-cuu/` và `/chinh-sach/` ở 1440, 768, 390 px; các trang Giới thiệu không bị ảnh hưởng; bàn phím; giảm chuyển động
- [ ] Gắn link staging, PR và ảnh vào BL-6

## 7. Khác so với kế hoạch

- Mô tả thẻ tra cứu ghi rõ **số GCNBH là bắt buộc**, kèm một thông tin khác, theo đúng form thật của cổng tra cứu.
- `/chinh-sach/` và 2 trang sản phẩm đã có khung thẻ, nhưng bản tiếng Anh của các trang đó chưa nằm trong thẻ này.
