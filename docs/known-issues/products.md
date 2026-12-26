# Known issues – app products (BL-7)

## 1. Validator ảnh/tệp gây lỗi 500 khi tệp vật lý bị thiếu
- **Hiện tượng:** `full_clean()` (Admin bấm Lưu) trên bản ghi có ảnh đã lưu nhưng tệp không còn trên ổ đĩa → `FileNotFoundError` (500). Gặp khi nạp dữ liệu mẫu chỉ có đường dẫn (`seed_products --no-files`) hoặc khi chuyển máy không chép `media/`.
- **Nguyên nhân:** `apps.core.validators.validate_image_file` đọc `value.size` cả với tệp đã lưu → Django phải mở tệp trên ổ đĩa.
- **Cách xử lý ở products:** `apps/products/validators.py` bọc lại (`validate_product_image`, `validate_product_document`) và chỉ kiểm tra **tệp mới tải lên**; tệp đã lưu thì bỏ qua.
- **Đề xuất cho core (chưa sửa – ngoài phạm vi BL-7):** áp dụng cùng cách trong `validate_image_file` / `validate_video_file` để Banner, SiteSetting… không bị lỗi tương tự.

## 2. Link trang chủ tới danh sách sản phẩm sai đường dẫn (đã xử lý)
- Trước đây `templates/main/home.html` trỏ `/san-pham/san-pham-ca-nhan` và `/san-pham/san-pham-doanh-nghiep` → 404.
- Đường dẫn đúng theo SDS v1.1 (API-003): `/san-pham/ca-nhan/` và `/san-pham/doanh-nghiep/`. Từ vòng 9 trang chủ dùng `{% url 'products:list' customer_path='ca-nhan' %}` nên bản `/en/` cũng đúng.
- **Còn lại (dữ liệu của app core, chưa sửa):** menu mẫu trong `seed_core_data` vẫn trỏ `/san-pham/san-pham-ca-nhan`,
  `/san-pham/san-pham-doanh-nghiep`, `/san-pham/san-pham-tren-moi-truong-mang`, `/san-pham/cong-bo-san-pham-moi` và các mục con của
  Tin tức (`/tin-tuc/tin-noi-bat`…) → 404. Sửa trong Admin → Menu, hoặc nhờ chủ module core sửa dữ liệu mẫu.

## 3. `run_local.bat` bước 1 báo "no issues" dù PostgreSQL đang tắt
- **Hiện tượng (07/12/2026):** dịch vụ `postgresql-x64-18` tắt → bước `[1/5]` vẫn qua, tới `[2/5] migrate` mới lỗi `connection timeout expired`.
- **Nguyên nhân:** `manage.py check --database default` với PostgreSQL không mở kết nối thật.
- **Cách xử lý:** bật dịch vụ (`Start-Service postgresql-x64-18`), tạo DB `baolong_dev`, điền mật khẩu trong `.env`, chạy lại. Đề xuất DevOps đổi bước 1 sang lệnh có kết nối thật (vd `manage.py showmigrations` hoặc `manage.py dbshell -- -c "select 1"`).

## 4. Giao diện mới (thiết kế lại 07/12/2026)
- **Bản dịch:** xem mục 9.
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
Từ vòng 9: `__klBless.slow` cũng bỏ, màn phun tua được bằng `__klDbg.seek(giây)`; màn hẹp dùng chữ S nằm ngang thay dáng "Bàn long".
- **Kiểm thử trong khung xem bị ẩn / tab nền.** `requestAnimationFrame` có thể chỉ còn ~1 khung/giây, `setTimeout` bị dồn → đo
  thời gian thật sai. Cách làm: `?kl-debug` → `__klDbg.seek(giây)` vẽ đúng một khung; `__klBless.slow = 0.1` (0 = dừng hình)
  để chụp màn phun; `__klBless.reset()` trả tiêu đề về navy. Màn phun có chốt chặn thời gian thật: tab ẩn giữa chừng thì mạ
  vàng luôn cho xong.
- **`runserver --noreload` giữ bản mẫu (template) cũ.** Sửa template hoặc tăng `?v=` xong phải khởi động lại server.
  Từ vòng 9 mọi file của rồng đều có `?v=` riêng trong importmap của `templates/main/home.html`.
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
  xương Jaw (bản lề dưới mang tai). Từ vòng 9, `mouth.js` cắt lưới theo nét môi và dựng khoang miệng thật (lưỡi, nanh, vòm họng).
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

## 9. Bản tiếng Anh của giao diện (24/12/2026)
- **Triệu chứng:** bấm EN thì menu đổi sang tiếng Anh nhưng banner và các khối của trang chủ vẫn tiếng Việt. Bấm tiếp một nút
  thì lại rơi về trang tiếng Việt.
- **Nguyên nhân:** chuỗi `{% trans %}` chưa có bản dịch nào; nhiều liên kết viết cứng `/san-pham/…` nên mất tiền tố `/en`.
- **Cách xử lý:**
  - Bản dịch đặt trong app: `apps/products/locale/en/LC_MESSAGES/django.po` (Django tự tìm thư mục `locale` của từng app, không phải
    sửa settings). Dùng thư mục `locale/` chung ở gốc dự án thì phải thêm `LOCALE_PATHS`: nhóm thống nhất trước.
  - Windows không có sẵn GNU gettext nên `compilemessages` báo thiếu `msgfmt`. Sửa `.po` xong chạy
    `python scripts/i18n/compile_po.py apps/products/locale/en/LC_MESSAGES/django.po` rồi khởi động lại server.
  - Liên kết do Admin nhập (menu, footer, nút CTA) đi qua bộ lọc `|localize_url` (`apps/products/templatetags/localized_links.py`):
    đang xem tiếng Anh thì `/gioi-thieu` thành `/en/gioi-thieu/`; trang không có thật, link ngoài, `tel:` giữ nguyên.
    Địa chỉ gõ hỏng (vd. `//[abc`) cũng giữ nguyên: `urlsplit` ném `ValueError`, không bắt lại thì một mục menu sai làm **mọi trang** lỗi 500.
  - Không dùng `{% url 'products:…' %}` trong `templates/blocks/header.html`, `footer.html`: trang con báo cáo thường niên dùng chung hai
    file này nhưng `config/urls_bctn.py` không có các đường dẫn đó → `NoReverseMatch`.
  - Test `EnglishCatalogTests` báo ngay khi có chuỗi mới ở trang chủ / trang sản phẩm mà chưa dịch.
- **Còn thiếu:**
  - Tóm tắt, quyền lợi… của sản phẩm (`summary_en`, `content_en`) đang trống nên trang `/en/` hiện tiếng Việt: nhập trong Admin.
  - Chữ giao diện của các module khác (giới thiệu, tin tức, mạng lưới, bồi thường, liên hệ, tuyển dụng) chưa dịch.
  - Các đường dẫn có trong menu / footer nhưng chưa có trang (404 cả hai ngôn ngữ): `/nha-dau-tu`, `/chinh-sach`, `/tra-cuu`,
    `/tra-cuu/thanh-toan`, `/tra-cuu/thong-tin`.

## 10. Vòng 9 – rồng (24/12/2026)
- **Hai chân sau đơ lúc bay.**
  - Nguyên nhân 1: lúc bay, góc khớp chân là hằng số.
  - Nguyên nhân 2: da chân trong mô hình gắn sai xương (đùi trái dính cột sống, mu ngón dính ống chân, cả bàn chân một xương) nên
    vung mạnh là da bị kéo dãn.
  - Cách xử lý: nhịp đạp chân theo 8 mốc (`HIND`, `ARM` trong `rig.js`, `GAIT` trong `engine.js`); chia lại da và thêm khớp từng ngón
    trong `scripts/dragon/legs.mjs`, tính sẵn vào `models/dragon.glb`.
- **Chia da lúc mở trang làm trang khựng 50–150 ms.** Cách xử lý: mọi phép tính trên lưới để trong script tính sẵn, trình duyệt chỉ nạp.
- **Mảng vảy sau khoé miệng màu da hồng.** Nguyên nhân: vùng đó không có độ kim loại như má nên cùng màu mà nhìn nhạt. Cách xử lý:
  tăng kim loại / độ nhám riêng cho vùng mang hàm (`kGill` trong `look.js`).
- **Rồng đổi mô hình nhưng trang báo thiếu xương.** `look.js` chỉ nhận mô hình `version: 4` (81 xương). Thấy lỗi này thì trình duyệt đang
  giữ `look.js` cũ với mô hình mới hoặc ngược lại: tăng `?v=` và `MODEL_VERSION`.
- **Chữ trong banner biến mất khoảng 0,4 giây khi trời bắt đầu tối.** Nguyên nhân: chữ đổi sang màu ngà ngay lúc rồng tụ lực, trong khi
  nền vẫn còn ngà. Cách xử lý: `kimlong-bless.js` đợi trời tối 60% (`kimLongDragon.night()`) rồi mới đổi màu chữ.
- **WebKit: máy vẽ chậm thì rồng biến mất giữa lúc bay** (gặp trên bản WebKit 26.4 cho Windows, chưa biết Safari thật có bị không).
  Nguyên nhân: engine hạ độ nét bằng cách đổi cỡ canvas, mà bản này không hiện lại canvas đã đổi cỡ. Cách xử lý: giữ nguyên cỡ canvas,
  chỉ vẽ vào một góc rồi phóng lên bằng CSS (`sharpness()` trong `engine.js`); lớp phun cũng không đổi cỡ giữa hai lần diễn. Đừng gọi
  `renderer.setSize` hay `setPixelRatio` giữa màn diễn.
- **Mép banner hở vệt nền ngà lúc rồng phun.** Nguyên nhân: hiệu ứng rung dời cả canvas vài px. Cách xử lý: rung camera
  (`setViewOffset`), canvas đứng yên.
- **Rồng đã đứng nghỉ mà trang vẫn ngốn máy** (màn 165 Hz, card Intel tích hợp: 93% card, còn 32 khung/giây). Nguyên nhân: các hoạt ảnh
  CSS lặp mãi (viên ngọc, bụi vàng, vệt sáng) đi rất chậm nhưng trình duyệt vẽ lại theo tần số màn hình, mỗi lần phải tính lại bóng chữ.
  Cách xử lý: `static/js/kimlong.js` tự đẩy đồng hồ các hoạt ảnh tên `kl-…` lặp mãi: 30 lần/giây, vệt sáng đang lướt khoảng 60, khuất
  màn hình thì dừng. Rồng lúc nghỉ vẽ 15 tới 30 lần/giây. Thêm hoạt ảnh lặp mãi thì đặt tên `kl-…`; loại chỉ chạy ở đầu chu kỳ thì khai
  thêm vào `SWEEP`.
- **Lần đầu mở trang, kim tuyến trên menu lệch khỏi chữ tới 23 px.** Nguyên nhân: rải theo bề rộng chữ lúc font chưa về, font về thì chữ
  đổi bề rộng. Cách xử lý: `kimlong-bless.js` nghe `document.fonts` (`loadingdone`) rồi rải lại. Muốn thấy lại lỗi thì xoá bộ nhớ đệm.
- **Google Fonts không trả lời thì cả trang trắng** (có từ trước, mọi trang). Nguyên nhân: trình duyệt chờ file CSS của font rồi mới vẽ
  trang. Cách xử lý: `templates/main/base.html` chờ tối đa 2 giây rồi hiện trang bằng font có sẵn trên máy, font tới sau thì tự thay vào.
  Đã thử trên Chrome và WebKit. Firefox không cho gỡ kiểu chờ này nên vẫn trắng; muốn dứt hẳn thì đưa file font về `static/`.
- **Chụp ảnh tự động bị mất rồng.** Mở nhiều cửa sổ WebGL cùng lúc (trên 3–4) thì trình duyệt bỏ bớt ngữ cảnh. Chụp từng cỡ một.

## 11. Vòng 10 – "Chín tầng trời" (26/12/2026)
- **Deploy lại thì ảnh sản phẩm nhập trong Admin biến thành hình vẽ tạm.** Nguyên nhân: Render chạy `seed_products` mỗi lần deploy, lệnh này
  luôn ghi lại `thumbnail`. Cách xử lý: chỉ ghi khi sản phẩm chưa có ảnh hoặc còn ảnh trong `products/thumbs/seed-v2/`.
- **Khung tranh trống trên máy mới cài.** Nguyên nhân: không có Cloudinary thì `seed_core_data` tạo banner không ảnh. Cách xử lý: thẻ
  `banners_with_image` bỏ banner thiếu ảnh, không còn cái nào thì hiện tiêu đề chữ; `seed_kimlong_images` điền ảnh.
- **Banner trên Cloudinary nặng 1–2 MB mỗi ảnh.** Cách xử lý: bộ lọc `fit_width` (`templatetags/kimlong_images.py`). Ảnh từ Admin đặt ở khung lớn
  thì dùng bộ lọc này.
- **Thêm hiệu ứng WebGL cho một tầng mà lướt tới đó bị khựng.** Nguyên nhân: trình duyệt dịch shader đúng lúc cần vẽ. Cách xử lý: khai thêm vào
  `static/js/sky/luot-nhap.js` để vẽ nháp lúc rồng đã đứng yên.
- **Chân trang `/bctn/` mất định dạng.** Nguyên nhân: trang đó không nạp `kimlong.css`. Cách xử lý: `footer.html` tự nạp `kimlong-chan-trang.css`.
- **Đổi mã mà trình duyệt vẫn chạy bản cũ.** Tăng `?v=` của đúng file đã đổi trong template, rồi Ctrl+F5.
- **Mục 6 tới 10 nói về `kimlong-bless.js`, `breath.js`, nút nổi `.kl-quick`:** đã bỏ từ vòng 10.
