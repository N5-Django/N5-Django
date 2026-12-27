# BL-12: Trang Tìm kiếm (`/tim-kiem/`) – lọc, tô từ khóa, ảnh thu nhỏ

- **Thẻ Jira:** [BL-12](https://n5-django-baolong.atlassian.net/browse/BL-12)
- **Sprint:** Sprint_2
- **Nhánh con:** `search-BL-12-trang-tim-kiem`, tách từ `develop`
- **Người thực hiện:** Nguyễn Anh Đô
- **Trạng thái:** đã duyệt và đã code (27/12/2026)

## 1. Mục tiêu và phạm vi

Theo góp ý của Kiệt trên thẻ ngày 27/12/2026: lọc theo loại kết quả (Tất cả / Sản phẩm / Tin tức / Trang thông tin), tô nổi từ khóa, hiện ảnh thu nhỏ thay cho thẻ chỉ có chữ.

Đây là phần tìm kiếm (`FR-053`) của kế hoạch chung [BL-12_search-dashboard-seo.md](./BL-12_search-dashboard-seo.md). Dashboard Admin và `sitemap.xml` **không** nằm trong lần này.

## 2. Hiện trạng (kiểm tra 27/12/2026)

- `/tim-kiem/` trên staging trả **404**; chưa nhánh hay PR nào trên GitHub có trang này, nên dựng mới theo kế hoạch.
- **Ô tìm trong bảng Menu đang không hoạt động:** nó gửi `?q=` tới `/san-pham/ca-nhan/`, nhưng trang đó không đọc `q` nên luôn hiện đủ sản phẩm. Lần này sửa để ô tìm trỏ về `/tim-kiem/`.
- Thẻ BL-12 trên Jira hiện là việc con "Xây dựng models core" đã **Done**, không phải thẻ tìm kiếm. Vẫn dùng mã BL-12 như Kiệt ghi; nhờ Kiệt xem lại thẻ.

## 3. Cách làm

- App `apps/search/`, không có model, không migration. Mỗi app sở hữu dữ liệu có hàm tìm riêng trong `selectors.py`; app `search` chỉ gọi và gộp lại.
- Chỉ tìm nội dung đang công khai: sản phẩm đang hiển thị, bài đã tới giờ xuất bản, trang tĩnh đang bật. Tìm theo ngôn ngữ đang xem.
- **Gõ không dấu vẫn ra:** "xe may" tìm được "xe máy". So khớp bằng Python sau khi bỏ dấu, vì dữ liệu hiện chỉ vài chục bản ghi; khi dữ liệu lớn hơn nhiều thì chuyển sang `unaccent` của PostgreSQL.
- Theo SRS `FR-053`: từ khóa 2–100 ký tự (bỏ khoảng trắng thừa, dài hơn thì cắt), không lưu log tìm kiếm.
- Khớp ở tiêu đề xếp trước khớp ở mô tả.
- Tô từ khóa bằng `<mark>`, luôn escape nội dung trước để tránh chèn mã (XSS).

## 4. Giao diện

- Ô tìm lớn ở đầu trang, giữ lại từ khóa vừa gõ.
- 4 nút lọc kèm số kết quả từng loại: `?q=xe&loai=san-pham`. Loại không có kết quả vẫn hiện số 0.
- Mỗi kết quả: ảnh thu nhỏ, loại, tiêu đề, đoạn mô tả quanh từ khóa; tin tức có thêm ngày. Trang thông tin hoặc bài chưa có ảnh dùng nền Kim Long kèm biểu tượng, không để ô trống.
- Chưa gõ gì: gợi ý vài sản phẩm nổi bật. Không có kết quả: gợi ý từ khác và hotline.
- 12 kết quả mỗi trang.

## 5. File dự kiến thay đổi

- Mới: `apps/search/` (`apps.py`, `selectors.py`, `views.py`, `urls.py`, `tests.py`, templatetag tô từ khóa), `templates/main/search/results.html`, `static/css/main/search.css`
- Sửa: `apps/products/selectors.py` (lấy sản phẩm công khai kèm tab, tên danh mục gợi ý), `apps/pages/selectors.py` (trang đang bật), `apps/pages/models.py` (`get_absolute_url`, không đổi bảng). `apps/news` dùng lại hàm có sẵn
- Sửa: `templates/blocks/header.html` (đích của ô tìm); bản dịch đặt ở `apps/search/locale/en`
- Sửa cấu hình chung: `config/settings/base.py` (thêm app), `config/urls.py`. **Cần Kiệt đồng ý**; kế hoạch chung BL-12 của nhóm đã dự kiến app này.

## 6. Khác với kế hoạch ban đầu

- Tìm cả trong nội dung chi tiết: tab của sản phẩm, thân bài viết, thân trang. Từ khóa chỉ có ở đó thì đoạn trích lấy đúng chỗ đó.
- Từ gõ có dấu phải đúng dấu ("mây" không ra "máy"); từ gõ không dấu khớp cả hai. Hai cách đặt dấu "thuỷ/thủy" được coi là một.
- Từ dài tối đa 3 ký tự phải khớp trọn từ ("xe" không ra "xem"); từ dài hơn khớp từ đầu từ ("insur" ra "insurance").
- Các trang không nằm trong bảng Trang tĩnh (Liên hệ, Mạng lưới, Tuyển dụng, Bồi thường) chưa tìm được bằng tên trang.
- Đổi số phiên bản thành 1.11.0 (`docs/PHIEN_BAN.md`).

## 7. Kiểm tra

- [ ] `check`, `makemigrations --check --dry-run`, `test`
- [ ] Test: lọc từng loại và số đếm, tìm không dấu, VI/EN, bản nháp và bài hẹn giờ không lộ, từ khóa `<script>` không chạy, từ khóa rỗng hoặc rất dài, phân trang giữ bộ lọc
- [ ] Soi ảnh ở 1440, 768, 390 px; dùng được bằng bàn phím
- [ ] Gắn link staging, PR và ảnh vào BL-12
