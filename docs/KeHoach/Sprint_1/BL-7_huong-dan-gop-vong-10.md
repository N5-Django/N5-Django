# Hướng dẫn gộp vòng 10 "Chín tầng trời" (BL-7) – cho Kiệt và Hiếu

Người làm: Đô. Ngày: 26/12/2026. Nhánh: `products-BL-7-chin-tang-troi` → PR vào `develop`. Phiên bản **1.10.0**.
Giảng viên đã duyệt trang mẫu ngày 26/12/2026.

## Tóm tắt

- **Không** có migration, **không** thêm gói Python, **không** đổi settings, `.env`, `requirements` hay workflow.
- Nhánh tạo từ `develop` mới nhất (8ae5347), đã có PR 24 "Hồ sơ năng lực" của Kiệt.
- Staging không phải làm gì bằng tay: `build.sh` chạy `seed_products`, lệnh này tự nạp ảnh thật cho trang chủ.
- Máy cá nhân: `git pull`, chạy hai lệnh seed (mục 2), rồi **Ctrl+F5**.

## 1. Gộp PR (Kiệt hoặc Hiếu)

1. Mở PR, xem tab **Files changed**. Các file cần soi kỹ nằm ở mục 4.
2. Đợi `Django CI` xanh.
3. Bấm **Create a merge commit**. Không xoá nhánh cho tới khi staging chạy đúng.
4. Sau khi merge, nếu CI/CD không tự deploy thì vào Render → `baolong-staging` → **Manual Deploy → Deploy latest commit**.
5. Mở <https://baolong-staging.onrender.com/>, **Ctrl+F5**, đối chiếu mục 3. Gói miễn phí của Render ngủ khi vắng khách nên lần mở đầu có thể
   chờ lâu.
6. Đưa `develop` về lại `feature/products` để nhánh module không bị cũ (tuỳ chọn, làm lúc nào cũng được).

PR vào thẳng `develop` theo lời dặn của Kiệt ngày 25/12, không qua `feature/products` như `docs/GIT_FLOW.md`.

**Nếu GitHub báo xung đột** vì `develop` có thêm PR khác:

```bash
git fetch origin
git switch products-BL-7-chin-tang-troi
git merge origin/develop
```

| File xung đột | Giữ gì |
|---|---|
| `templates/main/home.html` | Bản vòng 10, rồi thêm lại đúng dòng mà nhánh kia mới viết |
| `templates/blocks/footer.html`, `header.html` | Bản vòng 10; link mới thì thêm vào danh sách `<ul>` tương ứng |
| `templates/main/base.html` | Bản vòng 10; thẻ CSS hoặc script của nhánh kia thì thêm vào. Giữ `{% include "blocks/lien_he_nhanh.html" %}` và `kimlong-men.js` |
| `static/css/kimlong.css`, `tokens.css` | Bản vòng 10, thêm phần mới của nhánh kia ở cuối |
| `apps/products/locale/en/.../django.po` | Giữ **cả hai** bên. Không gộp tay file `.mo`: gộp xong `.po` thì chạy `python scripts/i18n/compile_po.py apps/products/locale/en/LC_MESSAGES/django.po` |

Gộp xong chạy lại `python manage.py test` rồi mới đẩy.

## 2. Chạy trên máy cá nhân

Các lệnh chạy ở thư mục gốc dự án, đã bật `.venv`. Giữ nguyên file `.env` đang dùng.

```bash
git switch develop
git pull origin develop
python manage.py migrate
python manage.py seed_core_data
python manage.py seed_products
python manage.py runserver
```

- `migrate` chỉ cần khi máy bạn còn thiếu bảng của các PR trước; PR này không thêm bảng nào.
- `seed_products` in ra dòng `Ảnh trang chủ Kim Long: nạp mới 18 ảnh.` (chạy lại thì là 0 ảnh). Số nhỏ hơn 18 là bình thường nếu máy bạn đã có
  sẵn ảnh.
- **Trong `.env` có `CLOUDINARY_URL` thì ảnh sẽ được tải lên Cloudinary thật** của nhóm. Không muốn thì để trống biến này trước khi chạy seed.
- Mở <http://127.0.0.1:8000/> rồi **Ctrl+F5**. Không Ctrl+F5 thì có thể thấy giao diện cũ lẫn giao diện mới.
- Máy phải có mạng: Three.js, GSAP, Lenis và phông chữ tải từ jsDelivr và Google Fonts.

## 3. Phải thấy gì

| Chỗ | Đúng là |
|---|---|
| Mở trang chủ | Thanh menu trắng. Rồng bay một vòng, lướt qua menu thì lớp men trắng vỡ thành mảnh, lộ ra menu xanh chữ vàng. Khoảng 6 giây thì rồng đứng yên. Không có phun lửa |
| Banner | Khung tranh 8 ảnh, lướt được bằng nút, chấm tròn, kéo chuột hoặc vuốt; tự chuyển sau 5,6 giây. Không còn tiêu đề chữ |
| Dưới khung tranh | Nút "Chọn bảo hiểm cho bạn", link "Dành cho doanh nghiệp", link **"Hồ sơ năng lực"** (trang của Kiệt), bốn đụn mây |
| Cuộn xuống | Máy bay và hai tấm vé → đàn hạc → mây giông, sợi chỉ vàng, cầu vồng → khinh khí cầu → diều sáo → chim én → ruộng bậc thang → thác nước |
| Góc phải dưới | Ba nút Messenger, Zalo, hotline. Ẩn ở banner, hiện từ mục "Che chở điều bạn quý.". Rê chuột vào hotline thì xổ số điện thoại |
| Nút Menu | Góc trái dưới có **Phiên bản 1.10.0** |
| Chân trang | Nhấn vào mặt hồ thì gợn sóng và cá chép nhảy. "Lên đầu trang" thì cá bơi ngược lên hoá rồng |
| `/en/` | Chữ tiếng Anh. Chữ in sẵn trên 8 ảnh banner vẫn là tiếng Việt vì nằm trong ảnh |
| `/ho-so-nang-luc/`, `/bctn/`, sản phẩm, liên hệ… | Chạy như trước, chân trang mới |
| F12 → Console | Không có lỗi đỏ |

### Không giống như trên thì sao

| Thấy | Nguyên nhân và cách xử lý |
|---|---|
| Giao diện vỡ, nửa cũ nửa mới | Trình duyệt giữ file cũ: Ctrl+F5, hoặc mở cửa sổ ẩn danh |
| Banner hiện chữ "Giữ bình an, như rồng giữ ngọc." thay vì khung tranh | Chưa có banner nào có ảnh: chạy `python manage.py seed_core_data` rồi `python manage.py seed_products` |
| Khung tranh ít hơn 8 ảnh | Banner nào thiếu ảnh thì bị bỏ qua. Vào Admin → Banner thêm ảnh |
| Thẻ sản phẩm hoặc vé là hình vẽ phẳng | Chưa nạp ảnh thật: `python manage.py seed_kimlong_images` |
| Ba tin mới là khung xanh trơn | Ảnh tạm của `seed_news` trên máy cá nhân; staging dùng ảnh thật trên Cloudinary |
| Không có rồng | Máy không có mạng, CDN bị chặn hoặc trình duyệt tắt WebGL. Phần còn lại của trang vẫn dùng được |
| Rồng không bay, menu xanh sẵn | Windows đang tắt hiệu ứng chuyển động (Settings → Accessibility → Visual effects) |
| Nút Messenger, Zalo mở trang Liên hệ | Chưa nhập link: Admin → Cấu hình website → Facebook, Zalo |

## 4. File dùng chung cần soi kỹ

Những file này module khác cũng dùng, nhờ Kiệt và Hiếu xem trước khi merge:

| File | Đổi gì |
|---|---|
| `templates/main/base.html` | Bỏ hai nút nổi cũ, thêm cụm liên hệ mới; thêm khối trống `head_som`; `kimlong-bless.js` thay bằng `kimlong-men.js` |
| `templates/blocks/header.html` | Bỏ nút hotline trên menu, thêm số phiên bản, logo WebP nhẹ hơn |
| `templates/blocks/footer.html` | Chân trang mới, tự mang CSS riêng nên trang `/bctn/` không còn bị vỡ. Link "Hồ sơ năng lực" của PR 24 giữ nguyên |
| `static/css/kimlong.css`, `tokens.css`, `static/js/kimlong.js` | Bỏ phần nút nổi và phun lửa, thêm cụm liên hệ, lề 7% cho trang chủ |

**Đụng vào phần của PR 24 (BL-14):** PR 24 thay câu "Bạn muốn bảo vệ điều gì?" ở banner bằng link "Hồ sơ năng lực →". Bản thầy duyệt có câu hỏi đó,
nên mình trả câu hỏi về chỗ cũ và chuyển link "Hồ sơ năng lực" lên cạnh "Dành cho doanh nghiệp". Kiệt muốn đặt chỗ khác thì báo Đô.

**Dữ liệu:** `seed_products` (Render chạy mỗi lần deploy) giờ gọi thêm `seed_kimlong_images`. Lệnh này:

- điền ảnh cho 8 banner, hai tấm vé (Admin → Banner trang con, mã `san-pham-ca-nhan` và `san-pham-doanh-nghiep`), ảnh thẻ và ảnh đầu trang của bốn
  sản phẩm nổi bật;
- đổi link banner từ `/san-pham/` sang đúng nhóm sản phẩm;
- **không ghi đè** ảnh và link đã nhập trong Admin.

Trước đây mỗi lần deploy, ảnh sản phẩm nhập trong Admin bị đổi về hình vẽ tạm. Lỗi này đã sửa trong `seed_products`.

## 5. Đổi nội dung sau này (không cần sửa mã)

| Muốn đổi | Vào Admin |
|---|---|
| Ảnh, link, thứ tự khung tranh | Banner, vị trí "Hero trang chủ" rồi "Banner quảng bá trang chủ". Ảnh nên theo tỉ lệ 2953 × 1169 |
| Ảnh hai tấm vé | Banner trang con, mã `san-pham-ca-nhan`, `san-pham-doanh-nghiep` |
| Ảnh sản phẩm nổi bật | Sản phẩm → Ảnh thẻ (tỉ lệ 16:10), Ảnh đầu trang (2953 × 1169) |
| Số hotline, Zalo, Facebook | Cấu hình website |

**Sửa mã:** file CSS hoặc JS nào đổi thì tăng số `?v=` của file đó trong template. Đẩy lên `develop` thì đổi số phiên bản theo `docs/PHIEN_BAN.md`.

## 6. Chưa kiểm tra được

- iPhone, Safari thật và điện thoại Android thật. Mới thử cỡ điện thoại trên Chrome, và Firefox, WebKit bản máy tính. Nhờ hai bạn mở staging bằng điện
  thoại thật, thấy lạ thì chụp gửi Đô.
- Test `test_handled_at_auto_set_when_done_and_optimistic_lock` của BL-9 có lúc hỏng trên Windows, không liên quan PR này. CI đỏ đúng test đó thì bấm
  **Re-run jobs**.

## 7. Gỡ ra

Mở PR đã merge trên GitHub → **Revert** → merge PR revert. Không có migration nên dữ liệu không bị ảnh hưởng; ảnh đã nạp vẫn nằm lại, không gây lỗi.
