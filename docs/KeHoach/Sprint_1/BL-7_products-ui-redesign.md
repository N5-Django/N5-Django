# BL-7 (bổ sung): Thiết kế lại giao diện Sản phẩm + nút chuyển phong cách giao diện

- **Thẻ Jira:** [BL-7](https://n5-django-baolong.atlassian.net/browse/BL-7)
- **Sprint:** Sprint_1
- **Nhánh chính:** `feature/products`
- **Nhánh con:** `products-BL-7-products-app` (PR #6 đang mở, chưa merge → thêm commit vào cùng PR)
- **Người thực hiện:** Nguyễn Anh Đô
- **Căn cứ:** Yêu cầu của trưởng nhóm (Zalo 18:28, 07/12/2026): *"không cần theo phong cách giao diện của mình… thiết kế hết khả năng. Tạo một nút cài đặt chuyển đổi qua các phong cách giao diện."* SRS v2.1 UC-002, SDS v1.1 SC-003 / SC-004 (nội dung màn hình giữ nguyên, chỉ đổi cách trình bày).

## 1. Mục tiêu
- Trang **Danh sách sản phẩm** (`/san-pham/ca-nhan/`, `/san-pham/doanh-nghiep/`) và **Chi tiết sản phẩm** (`/san-pham/<slug>/`) được thiết kế lại theo hướng **sang trọng, hiện đại kiểu Apple** và các trang đạt giải thiết kế (Awwwards / CSS Design Awards): chữ rất lớn, nhiều khoảng thở, ảnh lớn, màu phẳng, chuyển động tinh tế.
- Có **nút Cài đặt giao diện** (biểu tượng bánh răng, cố định góc trái dưới) cho người xem chọn giữa **4 phong cách**, ghi nhớ lựa chọn cho lần sau.
- Không đổi dữ liệu, URL, model, quyền; mọi test hiện có vẫn qua.

## 2. Ý tưởng thiết kế
- **Ý tưởng chủ đạo:** *"Bảo Long" = che chở + rồng vàng.* Màu thương hiệu xanh `#0860b0` và vàng kim `#e8a818` (logo vàng kim) là hai màu duy nhất mang ý nghĩa; nền và chữ trung tính để sản phẩm nổi bật như trang sản phẩm của Apple.
- **Điểm tương tác chính ("one live thing"):** khối **"Bạn muốn bảo vệ điều gì?"** ở đầu trang danh sách – các lựa chọn lớn theo danh mục thật (Sức khỏe, Xe cơ giới, Nhà ở, Du lịch…). Bấm là lưới sản phẩm lọc ngay, số sản phẩm cập nhật, không tải lại trang. Không có JavaScript thì vẫn là link `?danh-muc=` như hiện tại.
- **Quy tắc thẩm mỹ (theo bộ skill design-taste / premium-frontend-ui / ui-ux-pro-max):**
  - Tối đa 5 cỡ chữ; tiêu đề lớn ≤ 2 dòng ở mọi độ rộng; chữ nội dung ≥ 16px, màu chữ đậm đủ tương phản (WCAG AA ≥ 4.5:1).
  - Không gradient, không đổ bóng cho vật đứng yên (chỉ popup cài đặt nổi mới có bóng), không viền mảnh 1px, không thẻ có icon lặp lại, không emoji trong giao diện products, không nhãn chữ in hoa nhỏ giãn chữ.
  - Phân tách khối bằng bậc màu nền, không bằng đường kẻ; khoảng cách giữa các section 120–200px trên desktop.
  - Nút: một kiểu bo tròn hoàn toàn (pill), một màu phẳng.

## 3. Bốn phong cách giao diện
| Mã (`data-bl-theme`) | Tên hiển thị (vi / en) | Nền / Chữ / Nhấn | Ghi chú |
|---|---|---|---|
| `light` (mặc định) | Thuần khiết / Pure | `#fbfbfd` · `#1d1d1f` · xanh `#0860b0` | Kiểu Apple sáng, bậc nền `#f5f5f7` |
| `dark` | Đêm / Night | `#000` · `#f5f5f7` · vàng `#e8a818` | Kiểu Apple Pro tối, bậc nền `#161617` |
| `royal` | Hoàng kim / Royal | xanh đêm `#032242` · `#f4efe6` · vàng `#e8a818` | Phong cách biên tập sang trọng, tiêu đề chữ có chân |
| `contrast` | Tương phản cao / High contrast | `#fff` · `#000` · xanh `#004a99` | Cho người lớn tuổi / thị lực kém: chữ lớn hơn 1 bậc, gạch chân link, tắt chuyển động |

- Thêm lựa chọn **"Theo hệ thống"** (sáng/tối theo `prefers-color-scheme`) và công tắc **"Giảm chuyển động"**.
- Lưu bằng `localStorage` khóa `bl-theme`, `bl-motion`; áp dụng bằng 1 đoạn script nhỏ đặt sớm trong `<head>` (block `extra_css`) để **không nháy màu** khi tải trang.
- Đặt tên chung `bl-theme` / `data-bl-theme` để sau này trưởng nhóm có thể chuyển bộ chuyển phong cách lên core cho toàn site mà không phải đổi tên.

## 4. Bố cục từng trang
### 4.1. Danh sách sản phẩm (SC-003)
1. **Mở đầu toàn chiều rộng:** tiêu đề rất lớn (vd *"Bảo vệ điều quan trọng."* / *"Protect what matters."*), 1 câu phụ, công tắc phân đoạn lớn **Cá nhân | Doanh nghiệp**.
2. **"Bạn muốn bảo vệ điều gì?"** – khối chọn danh mục (mục 2), kèm số sản phẩm.
3. **Sản phẩm nổi bật** (`is_featured`) – một ô lớn chiếm 2 cột, ảnh lớn, tên + tóm tắt + "Tìm hiểu thêm ›" + "Mua online ›".
4. **Lưới sản phẩm** – ô lớn, ảnh vuông góc, bậc nền thay vì viền/bóng; bố cục so le trên desktop, 1 cột trên điện thoại; phân trang giữ nguyên (12/trang).
### 4.2. Chi tiết sản phẩm (SC-004)
1. **Mở đầu kiểu trang sản phẩm Apple:** đường dẫn, tên sản phẩm rất lớn, tóm tắt, nút **Mua online** (pill) + link **Đăng ký tư vấn ›**, ảnh banner/ảnh thẻ cỡ lớn bên dưới.
2. **Thanh điều hướng phụ dính đầu trang** khi cuộn: tên sản phẩm bên trái, nút Mua online / Tư vấn bên phải.
3. **Tab nội dung** dạng công tắc phân đoạn (giữ đúng chuẩn truy cập `tablist`, phím mũi tên như hiện tại); nội dung tab đọc dễ (độ rộng 60–75 ký tự).
4. **Tài liệu tải về** – danh sách lớn, mỗi dòng: loại tài liệu, tên, đuôi tệp, nút tải.
5. **Sản phẩm cùng danh mục** – dải trượt ngang (scroll-snap) trên điện thoại, lưới 4 cột trên desktop.

### 4.3. Hình ảnh
- Ảnh thật do Biên tập viên tải lên qua Admin luôn được ưu tiên.
- Dữ liệu mẫu: thay ảnh giữ chỗ hiện tại (khối màu trơn) bằng **ảnh minh họa vẽ bằng code** (Pillow, đã có sẵn) theo từng danh mục – hình phẳng, màu thương hiệu, cùng một ngôn ngữ đồ họa. Không tải ảnh từ Internet, không dùng ảnh giả làm "ảnh thật" của Bảo Long.

### 4.4. Chuyển động
- Vào trang: tiêu đề → câu phụ → ảnh xuất hiện lần lượt (lệch 60–90ms, trượt 16–32px + mờ dần), mỗi section chạy 1 lần khi cuộn tới (IntersectionObserver).
- Ảnh mở đầu phóng nhẹ theo cuộn; phản hồi nhấn/hover/focus cho mọi nút, link, ô sản phẩm.
- Chỉ dùng `transform` + `opacity`; có `prefers-reduced-motion` và công tắc "Giảm chuyển động"; nội dung luôn hiện nếu script lỗi.
- **GSAP 3 + ScrollTrigger** (skill gsap-core) nạp từ CDN jsDelivr, cố định phiên bản, **chỉ trên 2 trang sản phẩm** (không sửa `requirements.txt`). Dùng `gsap.matchMedia()` để tắt khi giảm chuyển động. Nếu CDN bị chặn, trang vẫn hiển thị đủ (hiệu ứng vào trang chạy bằng IntersectionObserver + CSS).

### 4.5. Phối hợp bộ skill design (cập nhật 07/12/2026 theo yêu cầu dùng hết skill)
| Skill | Dùng vào việc |
|---|---|
| design-taste-frontend | Hướng nghệ thuật, ý tưởng từ chính chủ đề, "one live thing", bộ luật cấm (gradient, bóng, viền mảnh, nhãn in hoa nhỏ…), vòng chụp – chấm – sửa |
| frontend-design | Lập token màu/chữ/bố cục trước khi code, tự soát kế hoạch có "mặc định AI" không, cách viết chữ trên giao diện |
| ui-ux-pro-max | Ưu tiên kiểm tra: tương phản 4.5:1, vùng chạm 44px, bàn phím, không nhảy bố cục (CLS), không emoji làm icon |
| premium-frontend-ui | Chữ rất lớn bằng `clamp()`, chuỗi xuất hiện của phần mở đầu, nút "hút" theo chuột (chỉ khi có chuột), ảnh lớn toàn chiều rộng |
| minimalist-ui | Khoảng trắng lớn giữa section, chữ nội dung 1.6 dòng, chuyển động "vô hình" `cubic-bezier(0.16,1,0.3,1)`, nút nhấn `scale(0.98)` |
| gsap-core | Timeline phần mở đầu, ScrollTrigger cho ảnh lớn, `gsap.matchMedia()` cho giảm chuyển động |
| shadcn | Dành cho React nên không dùng trực tiếp; chỉ mượn cách làm thành phần truy cập tốt (segmented control, popover cài đặt) |

Khi các skill mâu thuẫn (vd minimalist-ui cấm nút bo tròn hoàn toàn, premium-frontend-ui thích kính mờ), ưu tiên design-taste-frontend và yêu cầu "kiểu Apple" của người dùng: nút bo tròn hoàn toàn, không kính mờ, không gradient.

## 5. File dự kiến thay đổi (chỉ trong module products)
| File | Thay đổi |
|---|---|
| `templates/main/products/product_list.html` | Viết lại bố cục mục 4.1 |
| `templates/main/products/product_detail.html` | Viết lại bố cục mục 4.2 |
| `templates/main/products/_theme_switcher.html` (mới) | Nút + bảng Cài đặt giao diện, script áp dụng sớm |
| `static/css/main/products.css` | Viết lại: biến theo 4 phong cách, bố cục, chuyển động |
| `static/js/main/products.js` | Thêm: bộ chuyển phong cách, lọc danh mục tức thì, thanh dính, hiệu ứng vào trang (giữ code tab) |
| `apps/products/views.py`, `selectors.py` | Thêm vào context: sản phẩm nổi bật của trang, số sản phẩm theo danh mục (không đổi URL/hành vi) |
| `apps/products/management/commands/seed_products.py` | Ảnh minh họa theo danh mục (mục 4.3) |
| `apps/products/tests.py` | Test mới: có nút cài đặt + 4 phong cách, context mới, link lọc vẫn chạy khi không JS |
| `locale/` | **Không sửa** (chuỗi dùng `{% trans %}`, bản dịch en do người phụ trách i18n gom sau) |

- **Không** sửa `templates/main/base.html`, `static/css/tokens.css`, `base.css`, header/footer của core. Ở phong cách tối/hoàng kim, `products.css` chỉ đổi màu header/footer **trên trang sản phẩm** bằng bộ chọn có phạm vi `html[data-bl-theme="dark"] …` – không động vào file core.
- **Font:** dùng `Be Vietnam Pro` (chữ không chân, thiết kế cho tiếng Việt) và `Playfair Display` (chỉ cho tiêu đề phong cách Hoàng kim) qua Google Fonts, có font hệ thống dự phòng. Nếu nhóm không muốn gọi Google Fonts thì dùng font hệ thống (`-apple-system`, `Segoe UI Variable`).

## 6. Lưu ý kỹ thuật
- Không migration, không biến môi trường, không thư viện mới, không sửa `requirements.txt` / `.github/workflows`.
- Bảng cài đặt là hộp thoại đúng chuẩn: `aria-expanded`, nhóm lựa chọn `role="radiogroup"`, Esc để đóng, trả focus về nút, dùng được bằng bàn phím và trên điện thoại (vùng chạm ≥ 44px).
- Nút cài đặt đặt **góc trái dưới** để không đè cụm nút nổi của core (góc phải).
- Tương phản từng phong cách được kiểm bằng công thức WCAG trước khi chốt màu.

## 7. Cách kiểm tra (Verification)
- [ ] `python manage.py check`
- [ ] `python manage.py makemigrations --check --dry-run`
- [ ] `python manage.py test` (toàn bộ – 52 test cũ + test mới)
- [ ] Chụp màn hình 3 độ rộng 1440 / 768 / 390px × 4 phong cách cho cả 2 trang; tự chấm theo thang của skill design-taste, sửa 3 lỗi lớn nhất, chụp lại (tối đa 3 vòng).
- [ ] Bàn phím: Tab tới nút cài đặt, chọn phong cách bằng phím, Esc đóng; tab sản phẩm dùng phím mũi tên.
- [ ] Tải lại trang giữ đúng phong cách đã chọn, không nháy màu; bật "Giảm chuyển động" → không còn hiệu ứng trượt.
- [ ] `/en/san-pham/ca-nhan/` hiển thị tiếng Anh; tắt JavaScript → lọc danh mục và tab vẫn dùng được.
- [ ] Gửi ảnh chụp mới lên thẻ BL-7 và ghi chú vào PR #6.
