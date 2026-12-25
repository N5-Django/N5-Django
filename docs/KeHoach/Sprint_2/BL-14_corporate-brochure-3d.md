# BL-14: Trang Hồ sơ năng lực / Corporate Brochure lật trang 3D

- **Thẻ Jira:** BL-14 (Yêu cầu bổ sung của Giảng viên — 22/12/2026, tham khảo `https://niyamgroup.com/brochure/`)
- **Sprint:** Sprint_2
- **Nhánh chính:** `feature/pages-about` (hoặc tích hợp qua nhánh con lên `develop`)
- **Nhánh con:** `pages-BL-14-brochure-3d`
- **Người thực hiện:** Châu Tuấn Kiệt

## 1. Mục tiêu
Bổ sung **1 trang Corporate Brochure (Hồ sơ năng lực Bảo hiểm Bảo Long)** dạng **sách lật 3D tương tác** tương tự mẫu `https://niyamgroup.com/brochure/`, phù hợp với nhận diện **Kim Long (Navy + Vàng kim)** và hỗ trợ song ngữ **VI/EN** (kèm `localize_url`).

## 2. Phạm vi & File dự kiến thay đổi
- App: `apps/pages/` (tái sử dụng dữ liệu thật từ `pages`, `products`, `core` — không cần tạo bảng DB mới)
- Files tạo mới / chỉnh sửa:
  - `apps/pages/views.py` (thêm view `brochure_view`, lấy số liệu sản phẩm/lãnh đạo/mốc lịch sử thật)
  - `apps/pages/urls.py` (thêm route `/ho-so-nang-luc/` và alias `/brochure/`)
  - `templates/pages/brochure.html` (giao diện sách lật 3D spread: bìa + các trang đôi tương tác)
  - `static/css/pages/brochure.css` (CSS 3D `perspective: 2600px`, `transform-style: preserve-3d`, bóng gáy sách, responsive mobile)
  - `static/js/pages/brochure.js` (xử lý lật trang bằng click lên trang, nút Prev/Next, phím `←` / `→`, chấm chỉ báo trang, vuốt trên mobile)
  - `templates/blocks/header.html`, `templates/blocks/footer.html`, `templates/pages/_nav.html` (gắn link điều hướng `Hồ sơ năng lực` dùng `|localize_url`)
  - `apps/pages/tests.py` (thêm unit test cho `/ho-so-nang-luc/`, `/en/ho-so-nang-luc/`, nội dung song ngữ & trạng thái `200 OK`)

## 3. Các bước thực hiện
1. Tách nhánh `pages-BL-14-brochure-3d` từ `develop` mới nhất (`171a774`).
2. Thiết kế `brochure.css` & `brochure.js` mô phỏng trải nghiệm lật trang 3D mượt mà giống `niyamgroup.com/brochure/` (nền navy Kim Long, gáy sách 3D, lật trang 2 mặt front/back, hỗ trợ bàn phím `←` `→` và responsive).
3. Xây dựng `brochure_view` trong `apps/pages/views.py` và template `templates/pages/brochure.html` gồm 6–8 trang nội dung Bảo Long:
   - Trang bìa: Tổng CTCP Bảo hiểm Bảo Long (1995–2026) — Slogan & Kim Long
   - Trang 2–3: Tầm nhìn, Sứ mệnh, Giá trị cốt lõi & Mục tiêu phục vụ
   - Trang 4–5: Hệ sinh thái Sản phẩm Doanh nghiệp & Cá nhân (lấy động từ `ProductCategory` / `Product`)
   - Trang 6–7: Năng lực tài chính, Mạng lưới & Ban lãnh đạo
   - Trang bìa sau: Thông tin liên hệ, Hotline `1900 545517` & CTA tư vấn
4. Gắn liên kết vào menu Giới thiệu / Footer (hỗ trợ `|localize_url` cho bản `/en/`).
5. Viết unit tests trong `apps/pages/tests.py` và kiểm tra hiển thị trên desktop & mobile.

## 4. Lưu ý kỹ thuật (Migration / Env / Phụ thuộc)
- **Không tạo migration mới** (lấy dữ liệu đọc từ các model hiện có `SiteSetting`, `CoreValue`, `Leader`, `ProductCategory`, `Product`).
- Không phụ thuộc thư viện JS nặng bên ngoài (thuần CSS 3D + Vanilla JS như trang mẫu, nhẹ và tương thích WebKit/Chrome/Safari).
- Hỗ trợ `prefers-reduced-motion` cho người dùng tắt chuyển động.

## 5. Cách kiểm tra (Verification)
- [ ] `python manage.py check`
- [ ] `python manage.py makemigrations --check --dry-run`
- [ ] `python manage.py test`
- [ ] Kiểm tra thủ công `/ho-so-nang-luc/` và `/en/ho-so-nang-luc/`: click lật trang, nút Prev/Next, phím `←` / `→`, responsive mobile
