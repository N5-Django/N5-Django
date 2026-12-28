# BL-7: Sản phẩm trên môi trường mạng và Công bố sản phẩm mới

- **Thẻ Jira:** [BL-7](https://n5-django-baolong.atlassian.net/browse/BL-7)
- **Sprint:** Sprint_2
- **Nhánh con:** `products-BL-7-san-pham-so-cong-bo`, làm sau [BL-6](./BL-6_cong-tra-cuu.md) vì dùng chung bộ thẻ CSS
- **Người thực hiện:** Nguyễn Anh Đô
- **Trạng thái:** đã duyệt và đã code (28/12/2026)

## 1. Mục tiêu

Theo góp ý của Kiệt trên thẻ ngày 27/12/2026, cho 2 trang `/san-pham/san-pham-tren-moi-truong-mang/` và `/san-pham/cong-bo-san-pham-moi/`:

- **Admin:** 3 trụ cột nội dung sản phẩm số sửa được trong `/admin/`.
- **Giao diện:** thẻ đồng bộ với bộ thẻ Kim Long của trang Sản phẩm cá nhân / doanh nghiệp.

## 2. Hiện trạng (kiểm tra trên staging 28/12/2026, sau PR 27)

Giữ nguyên đường dẫn, tên view và bố cục nội dung Kiệt đã dựng. Cần làm tiếp:

- Thẻ hiện thành chữ trơn, cùng nguyên nhân với BL-6 (lớp `kl-card` chưa có CSS).
- 3 trụ cột và đầu trang viết cứng trong template; `PageBanner` khóa `digital-products`, `new-products` được lấy ra nhưng chưa dùng.
- Mục "Các gói bảo hiểm trực tuyến tiêu biểu" đang lấy sản phẩm **nổi bật**, nên có cả sản phẩm không bán online.
- Trang Công bố đang hiện mọi tin tức mới nhất, chưa lọc tin công bố sản phẩm, chưa có ngày.
- Bản `/en/` còn tiếng Việt ở tiêu đề, câu dẫn và mô tả sản phẩm.
- `RESERVED_PRODUCT_SLUGS` chưa có các đường dẫn mới: tạo sản phẩm trùng slug thì trang sản phẩm đó không bao giờ mở được.

## 3. Quản trị nội dung: dùng bảng có sẵn, không tạo migration

| Nội dung | Sửa ở mục nào trong `/admin/` |
|---|---|
| Đầu trang của 2 trang | Banner trang con, khóa `digital-products` và `new-products` |
| 3 trụ cột: tiêu đề, mô tả, nút | Khối CTA, khóa `digital_supply`, `digital_process`, `digital_terms` |
| Nội dung đầy đủ của từng trụ cột | Trang tĩnh, mở ở `/trang/<slug>/` |
| Sản phẩm mua được online | Sản phẩm có bật "Bán online" (tự hiện, không nhập lại) |
| Tin công bố sản phẩm mới | Bài viết, chuyên mục `cong-bo-san-pham-moi` |

Công bố sản phẩm mới là bài viết của app `news`, đúng quyết định đã ghi ở [BL-7_products-app.md](../Sprint_1/BL-7_products-app.md). Dữ liệu mới dùng `get_or_create` để deploy không ghi đè bản đã sửa.

## 4. Giao diện

- **Sản phẩm số:** 3 trụ cột là 3 thẻ Kim Long, bỏ số 01/02/03 vì không phải các bước nối tiếp; bên dưới là các sản phẩm bán online, thẻ có ảnh như trang sản phẩm hiện có.
- **Công bố sản phẩm mới:** tin mới nhất đứng đầu và lớn hơn, có ngày công bố, ảnh (nếu có), tóm tắt; có phân trang và thông báo khi chưa có tin. Mục "Sản phẩm bảo hiểm mới cập nhật" của Kiệt giữ lại, xếp dưới tin.
- Thanh chọn nhóm sản phẩm có thêm 2 trang này.

## 5. File dự kiến thay đổi

- `apps/products/`: `views.py`, `selectors.py`, `models.py` (chỉ hằng số slug), `tests.py`, `locale/en`, `management/commands/seed_products.py` (thêm mô tả ngắn tiếng Anh `summary_en`)
- `apps/news/`: `selectors.py`, `management/commands/seed_news.py` (chuyên mục và tin công bố mẫu)
- `apps/core/management/commands/seed_core_data.py` (2 banner, 3 khối CTA), `apps/pages/management/commands/seed_pages.py` (3 trang nội dung)
- `templates/main/products/`: `digital_products.html`, `new_announcements.html`, thanh chọn nhóm trong `product_list.html`
- `static/css/main/`: `pages.css`, `products.css` nếu cần
- `templates/blocks/phien_ban.html`, `docs/PHIEN_BAN.md`: phiên bản 1.13.0

Không đụng settings, `config/urls.py`, `build.sh`. Dữ liệu công bố mẫu: tên và ngày lấy từ trang thật của công ty, phần mô tả tự viết ngắn.

## 6. Kiểm tra

- [x] `check`, `makemigrations --check --dry-run`, `test`
- [x] Test: 2 trang VI/EN, slug bị giữ chỗ, sản phẩm số chỉ gồm sản phẩm bán online đang hiển thị, tin nháp hoặc hẹn giờ không lộ, seed 2 lần không mất bản đã sửa
- [x] Soi ảnh ở 1440, 768, 390 px cạnh trang sản phẩm hiện có
- [ ] Gắn link staging, PR và ảnh vào BL-7

## 7. Khác so với kế hoạch

- Tin công bố xếp thành danh sách theo ngày thay vì lưới thẻ, vì phần lớn tin không có ảnh. Tin mới nhất là thẻ lớn với ngày cỡ lớn.
- Thanh chọn nhóm ở trang Sản phẩm chuyển thành 2 hàng khi màn hình hẹp hơn 1640 px, vì 4 nhóm và danh mục không đủ chỗ trên một hàng.
- Thêm 2 template dùng chung: `_group_nav.html`, `_kl_card.html`.
- Nội dung 3 trang trụ cột và mô tả tin công bố là nội dung mẫu, cần thay bằng văn bản chính thức.
