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

## 6. Rồng vàng trang chủ (`static/js/dragon/`, 11/12/2026)
- **Thân/cổ gãy sau khi quay đầu.**
  - Nguyên nhân 1: lệch làn và kẹp độ cong tính theo từng điểm.
  - Nguyên nhân 2: hướng ra khỏi vòng lấy theo tiếp tuyến ray ở điểm *vào*.
  - Nguyên nhân 3: độ sâu z qua vòng dùng smoothstep (độ dốc 0) trong khi ray có độ dốc.
  - Cách xử lý: dựng sẵn làn phụ rồi làm trơn Gauss tới bán kính ≥ 2,6R; lặp tính góc vòng theo tiếp tuyến tại điểm *ra*; nội suy z bằng Hermite.
- **Khúc cua bị "dây cung" khi bay chậm (rõ trên điện thoại).**
  - Nguyên nhân: `pushTrail` gộp mọi bước < 3 px vào một điểm cuối trượt mãi.
  - Cách xử lý: đoạn cuối dài quá 3 px thì đóng băng và mở đoạn mới.
- **Kiểm thử:** khung xem bị ẩn thì `requestAnimationFrame` dừng. Từ vòng 7 mở trang với `?kl-debug` để có `window.__klDbg.tick(ms)` chạy mô phỏng thủ công (không có tham số thì không có biến toàn cục).
- **Rồng bay thẳng giữa màn hình (13/12/2026).**
  - Nguyên nhân: nhiều điểm neo gần nhau, lệch nhỏ → phải làm trơn Gauss rất mạnh, biên độ bị "là phẳng".
  - Cách xử lý: ít đỉnh lượn, cách đều, biên độ tính theo bán kính đỉnh D²/(π²A); làm trơn nhẹ. Nhớ: ray càng cong thì làn phụ lệch 4R phía trong khúc cua càng dễ thắt nút, và sóng uốn của thân cộng thêm độ cong → cần dịu sóng ở khúc cua.
- **Đầu rồng thò ra ngoài màn hình điện thoại khi ngẩng.**
  - Nguyên nhân: thân dài ~1600px cố định, cổ (24% thân) dài gần bằng bề ngang 390px.
  - Cách xử lý: đầu sát mép thì tự bớt độ ngẩng (có trễ để không rung).

## 7. Trang chủ – carousel và chữ lớn footer (13/12/2026)
- **Carousel "không tự chạy".** Nguyên nhân: dừng khi rê chuột, mà chuột người xem thường nằm yên trên carousel lúc lăn trang. Cách xử lý: không dừng khi rê chuột; chỉ dừng khi focus bằng bàn phím, khuất màn hình, tab ẩn hoặc bấm nút dừng.
- **Chữ ánh kim bị mất nét móc (chữ "g").** Nguyên nhân: `background-clip: text` chỉ tô trong hộp của phần tử; `line-height` < 1 làm nét móc tràn khỏi hộp. Cách xử lý: thêm `padding` trên/dưới cho hộp chữ.
- **Carousel trượt bằng `scroll-snap`: bấm nút nhanh liên tiếp bị nhảy quá.** Nguyên nhân: tính mục kế tiếp từ `scrollLeft` khi đang trượt mượt (vị trí đang ở giữa đường). Cách xử lý: giữ chỉ số đích trong biến riêng; chỉ đọc lại `scrollLeft` khi người xem tự vuốt (không phải lúc code đang trượt). Lưu ý kiểm thử: khung xem bị ẩn thì cuộn mượt chạy rất chậm, nên đo logic bằng cách tạm cho `scrollTo` nhảy tức thì.

## 8. Vòng 8c – rồng bay quanh banner, tiêu đề dát vàng (16/12/2026)
Mục 6 ở trên là của vòng 7 (rồng bay theo cuộn trang) – cơ chế đó đã bỏ; `__klDbg.tick()` không còn, dùng `__klDbg.seek(giây)`.
- **Kiểm thử trong khung xem bị ẩn / tab nền.** `requestAnimationFrame` có thể chỉ còn ~1 khung/giây, `setTimeout` bị dồn → đo
  thời gian thật sai. Cách làm: `?kl-debug` → `__klDbg.seek(giây)` vẽ đúng một khung; `__klBless.slow = 0.1` (0 = dừng hình)
  để chụp màn phun; `__klBless.reset()` trả tiêu đề về navy. Màn phun có chốt chặn thời gian thật: tab ẩn giữa chừng thì mạ
  vàng luôn cho xong.
- **`runserver --noreload` giữ bản mẫu (template) cũ.** Sửa template hoặc tăng `?v=` xong phải khởi động lại server.
  `idle.js` / `rig.js` được `look.js` nhập không kèm `?v=` – WhiteNoise chỉ cho trình duyệt giữ 60 giây.
- **Vòng bay bị gấp khúc / tốc độ trên màn hình giật.** Nguyên nhân: hai mốc của spline quá gần nhau (mốc ở đáy banner sát
  điểm đón đuôi). Cách xử lý: bỏ mốc cách mốc kế tiếp dưới `max(60 px, 0,1·min(W, 1,6H))`.
- **Rồng bị thu quá nhỏ (k ≈ 55 thay vì 79 ở 1440 px).** Nguyên nhân: đo cả khối `<p>` (rộng hết cột) làm vật cản. Cách xử
  lý: đo từng dòng chữ bằng `Range.getClientRects()`; tiêu đề đo theo từng `.kl-split-word`.
- **Móng / râu vượt mép phải dù bóng rồng (tính theo bán kính thân) nằm trong khung.** Cách xử lý: sau khi đặt, đo hộp bao
  của lưới thật (`look.bounds`) – lệch thì dịch, vẫn chạm thì thu nhỏ 5% và đặt lại (tối đa 4 lần); chừa lề phải
  `max(24 px, 3%W)`.
- **Màn hẹp: dáng chữ S cao không lọt ô đậu thấp, rộng → rồng đè chữ.** Cách xử lý: ô đậu dùng dáng "Bàn long" (xoắn ốc,
  lật chiều để đuôi vào từ bên phải); luôn tính chỗ đặt kể cả khi phải dùng cỡ nhỏ nhất (18 px/đơn vị trên điện thoại).
- **Đầu rồng tái đi khi tụ khí.** Ánh phát sáng (emissive) của sóng năng lượng cộng lên vàng làm đầu nhạt màu trong ~1 giây.
  Chấp nhận (đúng ý "toả sáng"); nếu muốn giữ màu, giảm hệ số sáng ở vùng đầu trong shader của `look.js`.
- **Hàm dưới.** Model gốc là tượng miệng khép, không có xương hàm. `scripts/dragon/jaw.mjs` chọn đỉnh hàm dưới gán vào
  xương Jaw (bản lề dưới mang tai); "khoang miệng" là dải môi tô tối – mở quá ~0,8 sẽ thấy rõ không có lưỡi / răng.
- **Chữ vàng nhạt "biến mất" trên nền ngà.** Dải kem / vàng nhạt (#f1d58f, #fff6dc) gần như cùng độ sáng với nền ngà. Tiêu đề
  dát vàng dùng `--kl-gold-metal`: vàng đậm là chủ đạo, dải sáng hẹp giữa thân chữ, thêm viền đồng bằng `filter:
  drop-shadow` (không dùng `text-shadow` – nó vẽ đè lên phần tô `background-clip: text`).
- **`background-clip: text` cắt dấu tiếng Việt.** Nền chỉ tô trong hộp viền của phần tử; `line-height: .96` làm dấu (ữ, ồ)
  tràn khỏi hộp. Lớp sơn tiêu đề thêm `padding-block: .16em .12em` + `margin-block` âm bằng đó (không xê dịch bố cục).
- **Tín hiệu `idle` cắt ngang màn quét tiêu đề.** `idle` tới khoảng 2,5 giây sau `breath`; màn quét có thể chưa xong (tiêu đề
  dài). Cách xử lý: `idle` chỉ mạ vàng khi không có màn phun nào đang chạy.
- **`waiting`** nghĩa là banner chưa nằm trong khung nhìn (mở trang giữa chừng). Tiêu đề còn trên màn hình thì
  kimlong-bless.js chờ 4 giây rồi mới mạ vàng tĩnh; rồng diễn sau đó thì mép sáng chỉ lướt qua (không đổi chữ về navy).
- **Nút gọi/Zalo nổi đè nút bấm của banner** (iPad dọc 768×1024: chip "Tài sản doanh nghiệp"; điện thoại 360×740: góc nút
  "Chọn bảo hiểm cho bạn"). Cách xử lý: `[data-kl-quick-clear]` trên banner – nút nổi mờ đi (kèm `visibility: hidden` để phím
  Tab không vào) khi đè lên nút / liên kết đang hiện trong vùng đó. Vị trí nút nổi tính từ `right/bottom` + `offset*`, không
  dùng `getBoundingClientRect` (khi ẩn có `transform` → phép đo lệch → ẩn / hiện chập chờn).
- **GSAP 3.13 gộp thuộc tính CSS `translate` vào transform của nó** → phần tử nhảy chỗ. Tween biến CSS thay vì `translate`.
- **`100vw` gồm cả thanh cuộn** → tràn ngang. Dùng lề âm theo gutter của lưới.
- **Chạy Django với `.bat`:** `set X=` trong cmd là XOÁ biến (không phải gán rỗng) → django-environ lại đọc `CLOUDINARY_URL`
  từ `.env` và tải ảnh lên Cloudinary thật. Muốn tắt Cloudinary khi thử thì gán rỗng ngay trong Python trước khi nạp settings.
