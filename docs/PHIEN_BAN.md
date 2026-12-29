# Sổ phiên bản giao diện

Số phiên bản hiện ở **góc trái dưới ngăn Menu** (nút Menu → cuộn xuống cuối), để biết ngay máy hoặc trang staging đang chạy bản nào.

**Cách đánh số (đề nghị, chờ nhóm trưởng chốt):** `1.<vòng nâng cấp>.<lần sửa lỗi>`. Vòng 10 là `1.10.0`; sau đó sửa lỗi nhỏ thì `1.10.1`,
`1.10.2`…; vòng nâng cấp tiếp theo là `1.11.0`.

**Mỗi lần đẩy lên `develop`:**

1. Đổi số và ngày trong `templates/blocks/phien_ban.html`.
2. Thêm một mục lên đầu bảng dưới đây.

| Phiên bản | Ngày | Người làm | Thay đổi |
|---|---|---|---|
| **1.13.0** | 28/12/2026 | Đô (BL-7) | Trang Sản phẩm trên môi trường mạng và Công bố sản phẩm mới: nội dung sửa được trong admin, chỉ hiện sản phẩm bán online, tin công bố có ngày và phân trang, có bản tiếng Anh. Thanh chọn nhóm sản phẩm có thêm 2 trang này |
| 1.12.0 | 28/12/2026 | Đô (BL-6) | Trang Cổng tra cứu `/tra-cuu/`: hai thẻ có hình minh họa, hướng dẫn từng bước, nội dung sửa được trong admin, có bản tiếng Anh. Thêm bộ thẻ dùng chung `kl-card` nên trang Chính sách, Sản phẩm trên môi trường mạng, Công bố sản phẩm mới hết hiện thành chữ trơn |
| 1.11.0 | 27/12/2026 | Đô (BL-12) | Trang Tìm kiếm `/tim-kiem/`: lọc theo loại, tô từ khóa, ảnh thu nhỏ, gõ không dấu vẫn ra. Ô tìm trong ngăn Menu nay tìm trên toàn website (trước đây gõ gì cũng ra đủ sản phẩm) |
| 1.10.0 | 26/12/2026 | Đô (BL-7) | Trang chủ "Chín tầng trời": khung tranh 8 ảnh ở banner, gió rồng làm vỡ lớp men của thanh menu (bỏ phun lửa), mỗi mục một tầng trời, chân trang thác nước. Ba nút liên hệ Messenger, Zalo, hotline. Mọi phần có chữ nằm trong một cột, chừa mỗi bên 7%. Bắt đầu hiện số phiên bản |
| 1.9.0 | 25/12/2026 | Đô (BL-7) | Rồng vòng 9, thanh menu sơn mài, bản tiếng Anh cho trang chủ và trang sản phẩm (PR 22, 23). Chưa hiện số trên trang |
