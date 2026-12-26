# Hướng dẫn gộp giao diện "Kim Long" + rồng vàng (BL-7) – cho Kiệt và Hiếu

> File này viết cho vòng 8 và 9 (tháng 12/2026). **Vòng 10 trở đi xem `BL-7_huong-dan-gop-vong-10.md`**; chỗ nào hai file khác nhau thì theo file mới.

Người làm: Đô (BL-7). Ngày: 17/12/2026. Nhánh: `redesign-BL-7-kim-long` → PR vào `feature/products`.

## 1. PR này có gì

- **Giao diện mới toàn site** (bảng màu ngà / navy / vàng kim):
  - `static/css/tokens.css`, `static/css/kimlong.css`;
  - header và footer mới: `templates/blocks/header.html`, `templates/blocks/footer.html`;
  - `templates/main/base.html` nạp CSS/JS chung.
- **Trang chủ mới**:
  - `templates/main/home.html`, `static/css/main/home-kimlong.css`, `static/js/kimlong-home.js`;
  - view `apps/core/views.py::home` lấy thêm sản phẩm nổi bật và 3 tin mới.
- **Rồng vàng 3D** ở banner trang chủ: `static/js/dragon/` (Three.js 0.170 từ CDN, mô hình `models/dragon.glb` ~3,7 MB).
  Rồng bay một vòng, đáp, tụ khí rồi phun ánh vàng lên navbar và tiêu đề (`static/js/kimlong-bless.js`).
  Tài liệu module: `static/js/dragon/README.md`.
- **Trang sản phẩm và trang giới thiệu** theo phong cách mới: `templates/main/products/*`, `templates/pages/*`,
  `static/css/main/products.css`, `static/css/main/pages.css`, `static/js/kimlong-sub.js`.
- **Đã gộp sẵn `develop` mới nhất** (tới PR #16 BL-9 claims / network / careers / contact). Xung đột đã giải:
  - `config/settings/base.py`: `INSTALLED_APPS` có đủ products, network, careers, contact, news, pages;
  - `templates/main/base.html`: giữ script Kim Long và nạp bản `ui3d.js` mới của BL-9.
- **Không** đổi `requirements*.txt`, không thêm migration, không sửa `.github/workflows/`, không đổi settings ngoài
  `INSTALLED_APPS`.

## 2. Thứ tự gộp (Git Flow nhóm)

1. **Kiệt / Hiếu duyệt PR** `redesign-BL-7-kim-long` → `feature/products`.
   - Vì nhánh đã chứa `develop`, khung "Files changed" sẽ hiện cả commit BL-9 / BL-10 (đã có ở develop, không phải
     thay đổi mới).
   - Muốn chỉ xem phần Kim Long, so với develop:
     ```bash
     git fetch origin
     git diff origin/develop...origin/redesign-BL-7-kim-long --stat
     ```
2. Chờ CI xanh (`Django CI`: check, makemigrations --check, migrate, test trên PostgreSQL 16).
   - Xem mục 6 về một test chập chờn có sẵn của BL-9.
3. **Merge** (chọn "Create a merge commit", **không** squash, để giữ lịch sử gộp develop).
4. Mở PR `feature/products` → `develop`. Diff lúc này chỉ còn phần Kim Long. CI xanh → merge.
5. Khi phát hành: PR `develop` → `main` như thường lệ.

> Nếu trong lúc chờ duyệt, `develop` lại có PR mới và GitHub báo xung đột:
> ```bash
> git checkout redesign-BL-7-kim-long
> git pull
> git merge origin/develop
> ```
> Rồi giải theo mục 5 và push lại. Đừng rebase: nhánh đã có merge commit.

## 3. Chạy thử sau khi gộp (máy cá nhân)

Không có thư viện Python mới. Các lệnh chạy ở thư mục gốc dự án, đã kích hoạt `.venv`, `.env` như cũ.

1. Cài thư viện. Không bắt buộc, chỉ cần nếu nhánh develop của bạn cũ hơn:
   ```bash
   pip install -r requirements.txt
   ```
2. Tạo bảng cho network, careers, contact (có từ develop):
   ```bash
   python manage.py migrate
   ```
3. Kiểm tra cấu hình:
   ```bash
   python manage.py check
   ```
   Kết quả mong đợi: `System check identified no issues`.
4. Chạy test:
   ```bash
   python manage.py test
   ```
   Kết quả mong đợi: 85 test, OK. Riêng test contact có thể hỏng ngẫu nhiên trên Windows, xem mục 6.
5. Dữ liệu mẫu. Không bắt buộc, chỉ để trang chủ có sản phẩm nổi bật:
   ```bash
   python manage.py seed_products
   ```
   **Tắt Cloudinary trước** (để trống `CLOUDINARY_URL` trong `.env`), nếu không ảnh mẫu sẽ bị tải lên Cloudinary thật.
6. Chạy server:
   ```bash
   python manage.py runserver
   ```
   Mở <http://127.0.0.1:8000/> rồi **Ctrl+F5** (bỏ cache CSS/JS cũ).

### Phải thấy gì

| Trang | Mong đợi |
|---|---|
| `/` | Nền ngà, header trắng có logo vàng. Khoảng 1 giây sau, rồng vàng bay vòng quanh banner (~7 giây), đáp ở cột phải, tụ khí, há miệng. Navbar ánh vàng, tiêu đề "Giữ bình an, như rồng giữ ngọc." đổi từ navy sang vàng kim và **giữ vàng**. Bấm vào rồng thì rồng phun lại |
| `/` trên điện thoại (DevTools 390 px) | Rồng cuộn gọn trong ô phía trên tiêu đề, không tràn ngang. Nút gọi/Zalo nổi tự ẩn khi che nút của banner |
| `/san-pham/ca-nhan/`, `/san-pham/doanh-nghiep/` | Danh sách sản phẩm phong cách mới |
| `/gioi-thieu/` và các trang con | Bố cục mới, menu trang con |
| `/lien-he/`, `/mang-luoi/`, `/tuyen-dung-dai-ly/`, `/boi-thuong/` (BL-9) | Header / footer mới. Banner navy, tiêu đề chữ sáng |
| `/en/` | Trang chủ, sản phẩm, menu, footer bằng tiếng Anh (từ vòng 9). Tóm tắt sản phẩm chưa nhập bản tiếng Anh thì vẫn tiếng Việt |
| Bật "Giảm chuyển động" của hệ điều hành | Rồng không bay, tiêu đề vàng tĩnh |

Mở F12 → Console: **không có lỗi đỏ**.

**Máy cần có mạng** khi xem: Three.js, GSAP và Google Fonts tải từ CDN. Nếu CDN lỗi, trang vẫn đọc và bấm được bình
thường, chỉ mất rồng / hiệu ứng.

## 4. Triển khai Render (BL-10)

`build.sh` đã chạy `collectstatic`, nên **không cần làm thêm gì**. Lưu ý:

- `static/js/dragon/models/dragon.glb` (3,7 MB) được WhiteNoise phục vụ như file tĩnh. Kiểm tra trên bản deploy:
  F12 → Network → `dragon.glb` phải trả **200**.
- CSS/JS có `?v=` trong template. Lần sau ai sửa `kimlong*.css/js` hoặc `static/js/dragon/*.js` thì **tăng số `?v=`**
  trong `templates/main/base.html` / `templates/main/home.html`, nếu không trình duyệt giữ bản cũ.

## 5. Nếu gặp xung đột – cách giải

| File | Giữ gì |
|---|---|
| `config/settings/base.py` (`INSTALLED_APPS`) | Giữ **tất cả** app của cả hai bên |
| `templates/main/base.html` | Giữ khối `<link>` Kim Long (tokens, kimlong.css, font Be Vietnam Pro + Noto Serif Display) và 3 thẻ script cuối trang (`ui3d.js`, `kimlong.js`, `kimlong-bless.js`). Nhánh kia thêm CSS / JS mới thì thêm vào, đừng xoá của Kim Long. Lớp `kl` trên `<body>` phải giữ |
| `templates/blocks/header.html`, `footer.html` | Lấy bản Kim Long. Nếu nhánh kia thêm link menu thì thêm mục đó vào `kl-nav` theo mẫu `<li class="kl-nav__item" data-kl-nav-item>…` |
| `apps/core/views.py` | Giữ cả `home()` (bản Kim Long) và các view mới của nhánh kia |
| `static/css/tokens.css` | Giữ cả hai. Biến `--kl-*` là của Kim Long, `--bl-*` là bản cũ (các trang chưa đổi vẫn dùng) |

Trang mới của module khác (vd. BL-9) chỉ cần `{% extends "main/base.html" %}` là tự có header / footer mới. Trên trang
con, banner navy dùng `blocks/page_banner.html` hoặc `<section class="bl-page-banner">`.

## 6. Lưu ý đã biết

- **Test chập chờn có sẵn ở develop (không do PR này):**
  `apps.contact.tests…test_handled_at_auto_set_when_done_and_optimistic_lock`.
  - Đã chạy trên `origin/develop` gốc: hỏng 2/3 lần trên Windows. Trên nhánh này cũng vậy, các test khác đều qua.
  - Nghi do khoá lạc quan so `updated_at` (độ phân giải thời gian). Nhờ chủ module BL-9 xem.
  - CI Linux thường qua; nếu CI đỏ đúng test này, bấm "Re-run jobs".
- `templates/pages/history.html` (BL-8) còn ghi "63 tỉnh thành", trong khi số tỉnh thành hiện tại là 34. Nhờ chủ
  module pages sửa nội dung.
- Bản dịch tiếng Anh nằm ở `apps/products/locale/en` (từ vòng 9). Cách sửa: `docs/known-issues/products.md` mục 9.
- Ghi công: rồng dựa trên module `kimlong-dragon` của giảng viên. Mô hình "Chinese Dragon" từ grab3d.com, giấy phép
  CC0 1.0.
- Danh sách lỗi đã gặp: `docs/known-issues/products.md` mục 6–8.
- Kế hoạch và thiết kế chi tiết: `docs/KeHoach/Sprint_1/BL-7_kim-long-redesign.md`.

## 7. Muốn gỡ ra (rollback)

Trên GitHub, mở PR đã merge → nút **Revert** → tạo PR revert → merge. Không có migration nên gỡ không ảnh hưởng dữ liệu.
