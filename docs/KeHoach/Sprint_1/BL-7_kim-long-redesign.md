# Kế hoạch: Thiết kế lại toàn bộ web Bảo Long – ngôn ngữ "Kim Long" (rồng vàng 3D)

> Trạng thái: vòng 1 đến 8c **đã duyệt, đã gộp vào `develop`** (PR #17 và #21, 17/12/2026). Vòng 9 đã gộp vào `develop` (PR #22 và #23, 25/12/2026). **Vòng 10 ở cuối file đã duyệt, đã làm xong** (26/12/2026).
> Người đề xuất: Nguyễn Anh Đô (AI hỗ trợ). Viết lần đầu: 11/12/2026.
> Lý do: thầy nhận xét giao diện hiện tại giống web Bảo Long gốc, thiếu sáng tạo.

## 1. Học gì từ mindmarket.com (lấy ý tưởng, không sao chép)

Đã xem trang chủ và trang con `/services` ở khổ 1440px.

| Ý tưởng ở mindmarket | Cách họ làm | Biến thành của Bảo Long |
|---|---|---|
| Dải màu xanh lá chạy dọc trang khi cuộn | 2 đường SVG nét rất dày (500px), vẽ dần bằng `stroke-dasharray` theo vị trí cuộn; cuộn mượt bằng Lenis | **Rồng vàng 3D** (WebGL) bơi theo một đường cong 3D luồn qua các mục; đầu rồng đi theo vị trí cuộn, thân uốn theo sau |
| Tiêu đề khổng lồ, ít chữ ("Real human insights") | Chữ sans đậm cỡ ~120px, nền một màu | Tiêu đề lớn tiếng Việt, nền ngà / navy, chữ có ánh vàng bạch kim |
| Thẻ trắng bo tròn nằm so le trái/phải trên dải màu | Thẻ nổi, mỗi thẻ 1 thông điệp + 1 nút | Thẻ thông điệp so le, rồng luồn phía sau/giữa các thẻ |
| Khối số liệu (60+, 400+, 50+) | Thẻ màu lớn, số khổng lồ | "31 năm", mạng lưới chi nhánh, số sản phẩm… (lấy số thật từ SRS/DB) |
| Băng chữ uốn quanh ảnh ("Connecting you to your audience") | Dải chữ vàng xoắn quanh ảnh người | Dải ruy băng vàng có chữ "An tâm vững bước" quấn quanh ảnh banner |
| Thanh mục lục nổi ở đáy trang con | Viên thuốc "Stages · Situations · Prices · FAQ" | Thanh điều hướng nổi cho trang con (Giới thiệu, Sản phẩm, Tin tức…) |
| Trang con: hero một màu + "STAGE 01, 02…" | Khối bước có số, chữ trái ảnh phải | "BƯỚC 01…" cho quy trình bồi thường / mua bảo hiểm |
| Băng logo đối tác chạy ngang, footer chữ khổng lồ "Let's Connect" | Marquee + chữ to + đường lượn | Marquee đối tác, footer chữ "Bảo Long" rất lớn với nét vảy rồng vàng |

Không lấy: nhân vật hoạt hình, màu xanh lá/cam/vàng chanh, câu chữ, bố cục y hệt.

## 2. Ngôn ngữ thiết kế "Kim Long"

- **Màu:** trắng ngà (nền chính) · navy sâu (chữ, nền khối tối) · vàng kim → bạch kim óng ánh (gradient chuyển động nhẹ, dùng có chủ đích cho nhấn mạnh, không phủ khắp nơi).
- **Chữ:** chọn qua fontpool, bắt buộc hỗ trợ đầy đủ dấu tiếng Việt; tự host trong `static/fonts/` (bỏ phụ thuộc Google Fonts).
- **Hình khối:** thẻ bo góc lớn, khoảng trắng rộng, lưới so le.
- **Chuyển động:** GSAP + ScrollTrigger; tôn trọng `prefers-reduced-motion`.
- **Nút Cài đặt giao diện** (Kiệt yêu cầu) giữ lại, đổi bộ phong cách: Ngà (mặc định) · Navy đêm · Bạch kim · Tương phản cao.

## 3. Con rồng vàng 3D (trang chủ)

**Đề xuất: rồng dựng bằng code Three.js (không tải mô hình về).**
- Thân: ống 3D bán kính thay đổi (ngực dày, đuôi thon) chạy dọc đường cong; vảy tạo bằng shader; chất liệu kim loại vàng phản chiếu môi trường → lấp lánh khi xoay.
- Vây lưng, 4 chân móng vuốt, đầu có sừng, râu, mắt phát sáng; hạt kim tuyến bay theo đuôi; hiệu ứng bloom nhẹ.
- Cuộn chuột → đầu rồng tiến dọc đường cong 3D luồn trái/phải qua từng mục; dừng cuộn → rồng "thở" (uốn nhẹ tại chỗ).
- Phong cách: rồng Á Đông thân dài, khỏe, chi tiết rõ – dạng tạo hình cách điệu cao cấp, **không phải** rồng chụp ảnh thật.
- Dự phòng: máy yếu / không có WebGL / bật giảm chuyển động → rồng vàng dạng nét SVG tĩnh; điện thoại: tắt bloom, giảm chi tiết.
- Thư viện: Three.js nạp từ CDN jsDelivr giống GSAP hiện tại (có thể chép về `static/vendor/` nếu nhóm muốn).

Phương án thay thế (không khuyến nghị): tải mô hình rồng có sẵn (GLB, giấy phép CC) → cần bạn cho phép tải, ghi nguồn, tệp 5–20 MB, khó cho uốn theo đường cuộn.

## 4. Phạm vi trang

| Khu vực | Chủ module | Việc làm |
|---|---|---|
| `base.html`, header, footer, tokens, `base.css` | Kiệt (core) | Hệ thống thiết kế mới dùng chung |
| Trang chủ `home.html` + blocks | Kiệt (core) | Rồng 3D + các mục kiểu mindmarket |
| Sản phẩm (danh sách, chi tiết) | Đô (products) | Áp ngôn ngữ mới, bỏ CSS riêng trùng lặp |
| Giới thiệu, lịch sử, lãnh đạo, giải thưởng | Hiếu (pages) | Hero màu + thanh mục lục nổi + khối "BƯỚC" |
| Tin tức, nhà đầu tư | Hiếu (news) | Thẻ bài viết có nhãn, lưới so le |
| BCTN 2025 | core | Chỉ đổi màu/chữ theo hệ mới (giữ cấu trúc) |
| Admin | – | Không đổi |

**Không đổi:** models, views logic, URL, migrations, `requirements.txt`, workflow CI, settings dùng chung.

## 5. Đội thiết kế (skill) – mỗi skill một vai, tránh chồng chéo

| Vai | Skill | Việc cụ thể |
|---|---|---|
| Giám đốc nghệ thuật | design-taste-frontend, frontend-design, premium-frontend-ui | Chốt hướng, bố cục từng mục, chống "AI slop" ở tầng ý tưởng |
| Kiến trúc trang | landing-page-design, web-design-engineer | Cấu trúc mục trang chủ, CTA, dựng HTML/CSS |
| Màu | better-colors | Bảng token ngà/navy/vàng/bạch kim, kiểm độ tương phản WCAG |
| Chữ | fontpool-typography, critique-typography | Chọn font có dấu tiếng Việt, thang cỡ chữ |
| Bố cục & thứ bậc | visual-hierarchy, critique-composition, minimalist-ui | Thứ tự mắt nhìn, khoảng trắng, nhịp so le |
| Chuyển động | gsap-core, gsap, animate, animation-on-scroll, emil-design-eng | Rồng theo cuộn, hiện dần, hover/press tinh tế |
| Responsive | responsive-design, tailwindcss (chỉ tham khảo quy ước, **không** cài Tailwind) | Điện thoại / máy tính bảng / màn rộng |
| Chữ giao diện | ux-writing | Tiêu đề, nút, câu chữ tiếng Việt riêng của Bảo Long |
| Kiểm định | better-accessibility, heuristic-evaluation, better-interface, no-ai-design-slop | Bàn phím, ARIA, Nielsen, rà lỗi giao diện trước khi giao |
| Tham khảo hệ màu/phong cách | ui-ux-pro-max | Tra palette, preset GSAP |
| Không dùng | figma-designer (không có Figma), shadcn (dự án không dùng React) | – |

Quy tắc phối hợp: một nguồn token duy nhất (`tokens.css`) – mọi skill đọc từ đó; giám đốc nghệ thuật quyết khi hai skill khuyên ngược nhau; kiểm định chạy sau cùng.

## 6. Các bước (mỗi bước có điểm dừng cho bạn xem)

0. **Chuẩn bị:** đồng bộ nhánh với `develop` (đang thiếu app pages/news); tạo nhánh riêng `feature/kim-long-redesign` từ `develop` (không đụng main/develop).
1. **Hệ thống thiết kế:** token màu/chữ/khoảng cách, font tự host, header + footer mới, nút cài đặt giao diện. → *Bạn xem.*
2. **Rồng 3D bản thử** trên trang chủ (đường cong + thân + đầu + vật liệu vàng + theo cuộn). → *Bạn và Kiệt duyệt hình rồng trước khi làm tiếp.*
3. **Trang chủ hoàn chỉnh:** hero, thẻ so le, số liệu, sản phẩm nổi bật, tin tức, đối tác, CTA, footer.
4. **Trang con:** sản phẩm → giới thiệu → tin tức/nhà đầu tư → BCTN.
5. **Kiểm định:** khả năng truy cập, responsive 375/768/1440, hiệu năng (FPS rồng, dung lượng), `manage.py check`, toàn bộ test, chụp ảnh so sánh trước/sau.

## 7. Rủi ro

- Sửa file của Kiệt và Hiếu → **cần Kiệt đồng ý** trước; dễ xung đột với nhánh đang làm của Hiếu/Kiệt.
- Rồng dựng bằng code là tạo hình cách điệu; độ "thật" có giới hạn so với mô hình do họa sĩ 3D làm.
- WebGL nặng trên máy yếu → có dự phòng SVG và giới hạn tỉ lệ điểm ảnh.
- Khối lượng lớn: ước tính nhiều phiên làm việc; làm theo bước, mỗi bước một commit.
- Chuỗi giao diện mới chưa có bản dịch EN (giống ghi chú hiện tại).

## Vòng 2 (11/12/2026) – theo góp ý sau buổi xem thử

| Góp ý | Cách làm |
|---|---|
| Đầu rồng "hiền như cá trạch" | Đầu điêu khắc theo mặt cắt (sọ gồ, gờ sống mũi nhọn, má bạnh, cằm có sống), há miệng lộ nanh dài, lòng miệng tối, mắt cam rực có đồng tử dọc trong hốc tối, gờ mày cau, sừng đồng cong vút có nhánh, gai sống mũi |
| Vuốt cùn | Vuốt ống thuôn cong quặp (4 móng/chân, màu đồng đậm), gai khuỷu; chân dài hơn |
| Cuộn lên thì rồng đi lùi | Thân bám "vệt bay" (lịch sử vị trí đầu). Đổi chiều cuộn → đầu vòng chữ U rồi bay ngược, thân uốn theo sau |
| Font chữ | fontpool MCP chưa kết nối được → chọn thủ công trong các họ đủ dấu tiếng Việt: Cormorant (tiêu đề) + Be Vietnam Pro (chữ thường) |
| Hiệu ứng cuộn như mindmarket | Trang chủ: dải lụa vàng quấn ảnh (chữ chạy theo cuộn), khối "Sẵn sàng" phình ra tràn màn hình, thẻ chương nghiêng rồi đáp, ảnh parallax, số liệu trôi lệch độ sâu (`static/js/kimlong-home.js`) |
| Giới thiệu & Sản phẩm dùng layout cũ | Trang con dùng khung mới `templates/pages/_layout.html`: hero navy tràn màn hình, thanh viên nổi, dải lụa vàng tự vẽ theo cuộn (`static/js/kimlong-sub.js`). Lịch sử: dòng thời gian ghim ngang. Lãnh đạo: lưới chân dung/monogram ánh kim. Giải thưởng: hàng lớn năm ánh kim. Sản phẩm: hero quạt ảnh, bến đỗ nổi lọc danh mục, thẻ nổi bật khổng lồ, lưới so le trôi lệch nhịp, cánh đồng màu kết trang; chi tiết: ảnh vắt qua mép hero, tab dọc, viên nổi. Giữ nguyên 4 phong cách (Kiệt yêu cầu) và mọi móc `data-pd-*` |

Kiểm tra: `manage.py check` sạch, `makemigrations --check` không đổi, `manage.py test` 71/71 OK (chạy với `CLOUDINARY_URL=` rỗng).
Dữ liệu mẫu mục Giới thiệu chỉ nạp vào DB local (chữ, không ảnh, ghi rõ "mẫu"), không nằm trong code.

## Vòng 3 (11/12/2026) – góp ý sau khi xem bản vòng 2

| Góp ý | Cách làm |
|---|---|
| Cuộn xuống rồi cuộn lên rồng dễ lỗi | Viết lại chuyển động: đầu rồng tự lái về điểm đích trên đường bay, chỉ tiến về trước, bán kính quay giới hạn → cuộn ngược thì vòng cung rồi bay lên; thân bám vệt bay nên không gập khúc. Hướng đầu lấy từ góc lái (liên tục), đổi chiều ngang thì lật người mượt thay vì giật 180°. Dựng lại đường bay (ảnh tải xong, font…) không còn làm rồng "dịch chuyển tức thời". Khung hình thưa được chia nhỏ bước lái. |
| Đầu rồng chưa sắc nét; đổi màu mắt | Đầu chạm vảy (bump map), mắt hạnh nhân xếch xanh ngọc bích phát sáng có đồng tử khe + đốm phản chiếu, viền đồng đen, gờ mày vảy nhọn đè lên mắt, vây tai xoè như lửa, mũi gồ cánh mũi loe. Mắt ngọc bích ăn với câu "rồng giữ ngọc". |
| Bỏ dải lụa vàng trang Giới thiệu | Gỡ khỏi mọi trang Giới thiệu và trang Sản phẩm. |
| Menu chỉ còn 6 mục | Menu ưu tiên: render đủ 11 mục từ CMS; mục không vừa bề ngang tự gom vào "Thêm (n)" thành bảng 3 cột kèm mục con; mục có con mở bảng thả xuống khi rê chuột/Tab; tự đánh dấu mục hiện tại theo tiền tố đường dẫn. |
| Font: dùng skill, tạo kiểu chữ Bảo Long | fontpool MCP không kết nối, ui-ux-pro-max thiếu dữ liệu tra cứu trên máy → tự dựng "Kim Long Type": Cormorant + Be Vietnam Pro, 2 chữ cuối mỗi tiêu đề lớn nghiêng dát vàng có vệt sáng lướt khi cuộn tới, dấu chấm cuối thành "viên ngọc" vàng; nền vàng dùng dát đồng đen. Chạy bằng JS nên không đổi chuỗi dịch. |
| Trang Sản phẩm tầm thường | Danh sách: hero tường ảnh hai cột trôi ngược chiều, dải vàng chạy tên danh mục (nhanh hơn khi cuộn nhanh), bộ thẻ xếp chồng dính đầu màn hình (thẻ dưới thu nhỏ & tối khi thẻ sau phủ lên, ảnh parallax). Chi tiết: ảnh nở từ thẻ bo góc ra tràn màn hình, sản phẩm cùng danh mục ghim & trượt ngang (≥3 sản phẩm), số hotline hút theo chuột. Sửa lỗi GSAP không chạy trên trang sản phẩm (khởi tạo trước khi thư viện tải). |

Kiểm tra: `check` sạch, `makemigrations --check` không đổi, `test` 71/71 OK; điện thoại 375px không tràn ngang.

## Vòng 4 (11/12/2026) – tách module rồng để giảng viên nâng cấp

- Tách `kimlong-dragon.js` thành thư mục `static/js/dragon/`:
  - `engine.js`: chuyển động; giữ nguyên.
  - `look.js`: ngoại hình; file thay được.
  - `studio.html`: xem cận, xoay bằng chuột.
  - `lab.html`: mô phỏng trang chủ để cuộn thử.
  - `README.md`: hợp đồng `LOOK_API = 1` và cách nạp lại.
- `home.html` nạp engine, còn `look.js` nạp qua importmap tên `kimlong/dragon-look` (có `?v=`). Thay `look.js` là đổi con rồng.
- Trang Sản phẩm:
  - Bộ thẻ 3D hero tự đổi chỗ khoảng 4,5 giây một lần, trôi êm, kèm nhịp bồng bềnh; dừng khi rê chuột.
  - Dải chữ vàng trôi chậm, 90 giây một vòng.
  - Đã sửa lỗi dải chữ kẹt tốc độ gấp 7 lần trên Chrome.

## Vòng 5 (11/12/2026) – rồng "Long Vương": thân không gãy, dừng là đứng đúng dáng

| Góp ý | Cách làm |
|---|---|
| Cổ gãy khi uốn người / khi thôi cuộn, uốn lượn chưa mượt | Đầu rồng chạy trên "ray": đường bay qua các khối nội dung, làm trơn tới khi khúc cua gắt nhất có bán kính ≥ 6R (R = bán kính thân). Cổ có bộ giới hạn độ cong (≥ 2,6R) nên không thể gập. Sửa vệt bay khi bay chậm (trước đây một đoạn thẳng cắt ngang khúc cua). |
| Cuộn lên phải bay ngược lại (giữ từ vòng 2) | Rồng lướt tới để hãm, rồi vòng chữ U bán kính 3R; góc vòng tính sao cho ra khỏi vòng là bay song song ray. Sau vòng, rồng đi trên "làn phụ" dựng sẵn và làm trơn (≥ 2,6R), đuôi qua hết thì nhập lại ray. Độ sâu qua vòng nội suy Hermite nên không gãy theo chiều sâu. |
| Dừng cuộn phải luôn đứng dáng chuẩn, oai | Cổ cong chữ S, đầu ngẩng nhìn ngang theo hướng bay; sát mép màn hình thì quay vào giữa. Chỗ dừng bị thẻ/ảnh che thì đầu dừng ở khoảng trống gần nhất (`data-dragon-avoid` trên stage). `frame.rest` báo cho `look.js`: chân trước vươn ra, chân sau thu lại, bớt quạt chân, há miệng nhẹ. |
| Chân hay bị ngược | Lưng luôn hướng lên / hướng người xem tại cả 4 vị trí chân (đo trên mọi lượt thử), nên chân không chĩa ngược. Chân vẽ lại bằng đường cong Bezier có khớp gối, vuốt quặp. |
| Đầu cùn, hài hước; răng chưa sắc | `look.js` tạc lại đầu: mõm dài nhọn, gờ mày cau đè lên mắt hạnh nhân xếch, lỗ mũi trên bề mặt mõm, nanh ngà nhọn và cong, bờm và râu dạng sợi. |
| Thân dài hơn | Thân khoảng 1,9 lần chiều cao màn hình (900–2100 px); số đốt tăng lên 170 (máy tính) và 110 (điện thoại). |

Kiểm tra:
- Móc gỡ lỗi tạm (đã gỡ trước khi giao) chạy mô phỏng từng khung 16 ms và đo ba chỉ số: khúc cong gắt nhất của thân, hướng lưng ở chỗ chân, góc quay đầu mỗi khung.
- Máy tính 1280×800, 7 lượt cuộn theo kịch bản cộng 6 bộ × 40 lần nhảy cuộn ngẫu nhiên:
  - khúc cong gắt nhất ≥ 2,3R khi bay, ≥ 2,5R khi đứng và khi quay đầu;
  - lưng luôn hướng lên (≥ 0,48);
  - đầu quay tối đa khoảng 12°/khung.
- Điện thoại 390×844: cong ≥ 2,5R, lưng ≥ 0,46, đầu ≤ 11,5°/khung.
- `lab.html` và `studio.html` chạy được, console không lỗi.
- `check` sạch, `makemigrations --check` không đổi, `test` 71/71 OK.

## Vòng 6 (12/12/2026) – khung ảnh, footer, carousel sản phẩm nổi bật, bỏ màu đen trang sản phẩm

| Góp ý | Nguyên nhân | Cách làm |
|---|---|---|
| Ảnh vỡ, lỗi layout | Ảnh sản phẩm là banner 2953×1169 (≈ 2,5:1), chữ in sẵn khi bên trái khi bên phải. Web ép vào khung dọc/4:3 nên cắt mất chữ; thẻ chương còn bị thuộc tính `height="600"` đè `aspect-ratio`, cộng phóng 1,16 lần khi cuộn | Banner luôn hiện đúng tỉ lệ gốc. Khung nào khác tỉ lệ thì dùng "khung toàn cảnh": ảnh nét đặt trọn vẹn giữa khung, nền là chính ảnh đó làm mờ. Không phóng ảnh quá 1,04 lần |
| Footer lộn xộn | Lời mời, cột liên kết và tên lớn không cùng lưới | Làm lại theo nội dung trang chính chủ (Giới thiệu / Sản phẩm / Nhà đầu tư / Bồi thường, thông tin công ty, giấy phép, mạng xã hội): khối hotline ánh kim, lưới 1 cột thương hiệu + 4 cột liên kết, con dấu giấy phép, chữ "Bảo Long" khổ lớn trồi lên khi cuộn tới, nút lên đầu trang |
| Sản phẩm nổi bật bình thường | Hàng thẻ cuộn ngang | Carousel "trưng bày + mục lục": ảnh lớn đúng tỉ lệ, chữ và nút bên dưới; mục lục sản phẩm bên cạnh có vạch chạy thời gian. Tự chuyển 6 giây, dừng khi rê chuột/focus/tab ẩn/khuất màn hình, có nút trước/sau, phím mũi tên, vuốt trên điện thoại; giảm chuyển động thì không tự chạy |
| Trang sản phẩm tối đen khi cuộn | GSAP `brightness(0.72)` trên thẻ bị phủ | Thẻ bị phủ lùi sâu (thu nhỏ, ngả ra sau), nội dung mờ dần như trang giấy lật qua; nền thẻ giữ nguyên màu, không còn tối |

Kiểm tra: rà ảnh trên trang chủ, danh sách và chi tiết sản phẩm ở 1440/768/390 px; carousel (tự chạy, dừng, phím, vuốt); footer mọi cỡ màn hình; `check`, `makemigrations --check`, `test`.

## Vòng 7 (13/12/2026) – quỹ đạo rồng, carousel tự chạy, chữ "g", responsive điện thoại

| Góp ý | Nguyên nhân | Cách làm |
|---|---|---|
| Rồng bay thẳng giữa màn hình, không lượn đều hai bên | Mỗi khối đặt 2 điểm lệch nhau ±8% → gợn sóng nhỏ, phải làm trơn rất mạnh (≥ 6R) nên đường bị kéo dồn về giữa; hai khối liền nhau cùng một bên thì bay thẳng | Đường bay chữ S đều: đỉnh lượn trái – phải xen kẽ, cách đều ~1,3 màn hình; biên độ tính theo công thức bán kính đỉnh D²/(π²A) ≥ 7R (tối đa 31% bề ngang, điện thoại 20%). Sóng uốn của thân dịu lại ở đỉnh khúc lượn; làn phụ sau khi quay đầu tự giảm độ lệch nếu khúc cua hẹp |
| Carousel không tự chạy trên Chrome | Carousel dừng khi rê chuột; người xem để chuột yên trên carousel lúc lăn trang nên nó đứng mãi | Bỏ dừng khi rê chuột (chỉ dừng khi dùng bàn phím, khuất màn hình, tab ẩn, bấm nút dừng). Thêm đồng hồ dự phòng nếu trình duyệt không báo `animationend` |
| 6 sản phẩm nổi bật thì sao | Mục lục là các thẻ cao cố định | Mục lục cao đúng bằng khung trưng bày: ít mục thì giãn đều, nhiều mục (tối thiểu 76px/mục) thì tự cuộn, mục đang chạy luôn được kéo vào giữa, hai đầu mờ dần. Mỗi mục có ảnh nhỏ đúng tỉ lệ banner; thêm bộ đếm "2 / 6". Đã thử 4 và 8 mục |
| Chữ "g" của "Bảo Long" bị lỗi | Chữ tô bằng nền kim loại (`background-clip: text`) chỉ hiện trong hộp của chữ; `line-height: .9` làm nét móc chữ "g" tràn khỏi hộp | Thêm khoảng đệm trên/dưới cho hộp chữ để chứa trọn dấu "ả" và nét móc "g" |
| Responsive điện thoại, nhất là rồng | Rồng bị làm mờ 50% ở màn ≤ 900px (nhợt màu); cổ dài gần bằng bề ngang nên đầu thò ra ngoài khi ngẩng; thẻ con số trống phía trên; nút carousel bị nút gọi nổi che; ảnh lớn trang chi tiết bị nhãn danh mục đè | Rồng giữ nguyên độ đậm, chữ hero có quầng ngà mềm để vẫn dễ đọc; đầu sát mép thì tự bớt ngẩng; thẻ con số gọn lại; nút carousel sang trái; ẩn nhãn đè ảnh; thẻ sản phẩm 1 cột dùng khung đúng tỉ lệ banner |

Kiểm tra:
- Mô phỏng rồng (`?kl-debug`, 7 bộ × 30 lần nhảy cuộn ngẫu nhiên), máy tính 1440×900: đường lượn 19% ↔ 81% bề ngang; khúc cong gắt nhất của thân ≥ 2,0R khi bay, ≥ 2,3R khi đứng, ≥ 2,1R khi quay đầu; lưng ≥ 0,45; đầu ≤ 11,4°/khung.
- Điện thoại 390×844: đường lượn 18% ↔ 81%; cong ≥ 2,5R; đầu luôn trong khoảng 8–92% bề ngang.
- Không tràn ngang ở 360, 390, 768, 1440 px (trang chủ, danh sách, chi tiết sản phẩm).
- Carousel tự chuyển khi chuột nằm trên carousel; thử 8 mục.
- `check` sạch, `makemigrations --check` không đổi, `test` 71/71 OK.

### Vòng 7b (13/12/2026) – "Sản phẩm nổi bật" theo bố cục trang chính chủ

Góp ý: làm phần sản phẩm nổi bật giống baolonginsurance.com.vn. Đã xem trang gốc: tiêu đề giữa có gạch vàng; hàng 4 thẻ
(ảnh 3:2, tên in hoa đậm 18px, mô tả, mũi tên góc phải dưới), bóng đổ rất nhẹ, khoảng cách 30px; nút tròn trước/sau
hai bên; trượt từng thẻ (Swiper, 17 thẻ).

Cách làm (thay carousel "trưng bày + mục lục" của vòng 6–7):
- Cùng bố cục trên nhưng giữ chất liệu Kim Long: nền ngà, thẻ trắng bo góc, vạch vàng chạy trên đỉnh thẻ và mũi tên đổi navy khi rê chuột; ảnh banner đặt trọn trong khung 16:10 (`.kl-frame`, không cắt chữ in sẵn). Cả thẻ bấm được.
- Số thẻ mỗi hàng: 4 (máy tính) → 3 (≤ 1100px) → 2 (≤ 820px) → 1 thẻ + mép thẻ kế (≤ 600px, vuốt; ẩn nút).
- Trượt = cuộn ngang có điểm dừng (`scroll-snap`), không thêm thư viện. Nút trước/sau, phím ←/→, chấm vị trí; quá cuối thì về đầu. Tự trượt mỗi 5 giây, nghỉ 8 giây sau khi người xem tự thao tác; không dừng khi chỉ rê chuột; dừng khi khuất màn hình, tab ẩn, focus bàn phím; giảm chuyển động thì không tự trượt. Đủ chỗ cho mọi thẻ (ví dụ 4 thẻ trên máy tính) thì ẩn nút và chấm.
- Thẻ ngoài khung nhìn được đặt `inert` (Tab không nhảy vào thẻ đang khuất).

Kiểm tra: 1440 px (4 thẻ, ẩn nút), giả lập 8 thẻ (5 vị trí, nút trước/sau, bấm nhanh liên tiếp không nhảy quá, vuốt rồi bấm tiếp đúng thẻ kế), 768 px (2 thẻ, nút đè nhẹ mép), 390 px (1 thẻ + mép, tự trượt); không tràn ngang; `check`, `makemigrations --check`, `test` 71/71 OK.

## Vòng 8 (16/12/2026) – rồng chỉ múa ở hero, "nhả ngọc phun châu" lên navbar + tiêu đề, đầu rồng hiền, phần dưới làm lại

> Trạng thái: **ĐÃ DUYỆT** (16/12/2026). Góp ý khi duyệt: mở trang là rồng tự diễn trọn màn (lượn → về dáng → nhả ngọc),
> **không cần cuộn chuột**. Màn diễn chạy theo đồng hồ, không phụ thuộc cuộn; người xem cuộn đi giữa chừng thì navbar
> vẫn được mạ vàng đúng lúc.

### Góp ý của thầy
1. Bỏ cảnh rồng uốn lượn xuống theo cuộn. Lý do: chừa quá nhiều khoảng trống, phần dưới kém thẩm mỹ; rồng vàng là biểu tượng của web mà chúi đầu xuống là điềm xấu.
2. Thay bằng: mở trang → rồng lượn một vòng ở banner → về dáng ban đầu → tụ năng lượng (quả cầu chạy dọc thân lên miệng) → há miệng nhưng **không phun lửa** mà phun ánh sáng lấp lánh phủ lên navbar và tiêu đề banner (may mắn, tài lộc). Hiệu ứng **ở lại vĩnh viễn**, làm hai phần đó nổi bật.
3. Đầu rồng hiện nhìn hung dữ, nhiều răng → làm lại theo ảnh mẫu (rồng vàng, bụng trắng ngà) hoặc mô hình grab3d.
4. Thiết kế lại phần dưới trang (không còn làn bay của rồng), đẹp và sáng tạo hơn trang gốc.
5. Chọn lại font (fontpool).

### Đã tìm hiểu
| Việc | Kết quả |
|---|---|
| Mô hình grab3d "Chinese Dragon" | Giấy phép CC0 (dùng thương mại, không cần ghi nguồn). Nhưng bản nhẹ 12 MB / 400 nghìn tam giác (bản đủ 29 MB / 800 nghìn), gấp 6–14 lần ngân sách trang chủ (≤ 2 MB, ≤ 300 nghìn); dáng **tượng đứng tĩnh, không có xương** → không bay lượn, không há miệng được nếu không dựng xương lại; vảy màu xanh ngọc. **Đề xuất:** không tải về; dùng làm mẫu tham khảo (gạc, bờm, ngọc, chùm lửa đuôi) cùng ảnh mẫu, dựng lại bằng code Three.js |
| Cơ sinh học bay (rắn bay *Chrysopelea*, Yeaton và cs., *Nature Physics* 2020) | Thân uốn **hai sóng**: sóng ngang lớn (1–1,5 chu kỳ dọc thân) + sóng dọc nhỏ hơn, **tần số gấp đôi**, lệch pha 90°; sóng giúp cú lượn ổn định. Áp dụng: sóng ngang + sóng dọc ×2, biên độ dọc ≈ 1/3 ngang, chậm lại cho dáng uy nghi (~0,3 Hz) |
| Toán quỹ đạo | Đường cong *serpenoid* (Hirose): độ cong biến thiên hình sin theo chiều dài thân → thân mềm, không gập. Thân đi đúng vệt của đầu ("theo người dẫn"), như khi rắn trườn |
| Múa rồng truyền thống | Ngọc dẫn đường, đầu rồng đuổi ngọc, thân theo đầu; thế số 8 và xoắn ốc là cơ bản |
| Font (fontpool chưa kết nối trong phiên này, tự kiểm qua Google Fonts) | Đủ tiếng Việt: Noto Serif Display, Fraunces, Prata, Bona Nova, Playfair, Cormorant (đang dùng), Newsreader, Brygada 1918. Không có tiếng Việt: Bodoni Moda, DM Serif Display, Instrument Serif, Cinzel. In thử câu tiêu đề → chọn **Noto Serif Display** (tiêu đề; serif tương phản cao, nét thanh bắt ánh vàng, có nghiêng thật, biến thiên độ đậm + độ rộng để co trên điện thoại) + giữ **Be Vietnam Pro** (chữ thân, thiết kế riêng cho tiếng Việt) |

### Biên đạo mở trang (~8,5 giây; trang vẫn đọc/bấm được suốt lúc diễn)
| Thời điểm | Cảnh | Chi tiết |
|---|---|---|
| 0–4 s | **Thăng long, vẽ số 8** ("Long hí châu" – rồng đùa ngọc) | Rồng từ góc dưới phải bay lên, lượn hình số 8 nằm trong chiều sâu (lúc lướt gần người xem, lúc lùi xa), độ cao **chỉ tăng** → đầu không bao giờ chúi xuống. Số 8 ≈ "phát", lượn lên ≈ "thăng long" |
| 4–5 s | **Về dáng Long Vương** | Đoạn cuối quỹ đạo chính là dáng nghỉ: thân chữ S bên phải hero, đầu ngẩng nhìn về tiêu đề |
| 5–6,5 s | **Tụ khí** | Hạt sáng chạy từ chót đuôi dọc sống lưng lên đầu, vảy sáng dần theo; ngọc sáng kết lại trước miệng; đầu lùi nhẹ lấy đà |
| 6,5–8 s | **Nhả ngọc phun châu** | Há miệng (không lộ hàm răng), luồng sương vàng + hạt kim tuyến bay theo đường cong tới tiêu đề và navbar; tới đâu, chữ "mạ vàng" tới đó (từ phải sang trái) |
| sau 8 s | **Giữ ngọc** | Rồng thở, uốn nhẹ hai sóng, râu – bờm đung đưa, chớp mắt, đầu khẽ hướng theo con trỏ; ngọc phát sáng trước ngực. Bấm vào rồng → nhả ngọc lại (có giới hạn) |

**Hiệu ứng ở lại trên navbar + tiêu đề:** chữ vẫn màu navy (dễ đọc) nhưng có ánh vàng; một vệt sáng quét qua mỗi ~8 giây; quầng vàng ấm sau chữ. Navbar có viền chỉ vàng, một đốm sáng chạy quanh viền; nút hotline và logo có vệt lóe. Dấu chấm ngọc cuối tiêu đề phát sáng. Navbar giữ ánh vàng ở các trang khác trong cùng phiên ("lộc theo bạn"). Bật giảm chuyển động → bỏ màn diễn, hiện ngay dáng nghỉ + chữ đã mạ vàng tĩnh.

### Rồng mới (viết lại `look.js` + `engine.js`, vẫn Three.js 0.170, không thêm thư viện)
- **Đầu hiền theo ảnh mẫu:** mõm ngắn và tròn hơn, mũi to tròn, mắt to có mí và lông mày bờm, miệng khép (không lộ răng; khi há chỉ thấy khoang miệng đỏ sậm và ngọc sáng), gạc hươu phân nhánh, bờm vàng uốn về sau như ngọn lửa, râu dài cong chữ S, chòm râu cằm trắng ngà.
- **Thân:** vảy vàng kim đậm, bụng kem ngà dạng tấm ngang, vây lưng hình ngọn lửa, túm lông trắng ở khuỷu chân và chót đuôi, 4 chân móng vàng.
- **Engine mới:** canvas chỉ nằm trong hero (không cố định cả trang); tự dừng vẽ khi cuộn khỏi hero hoặc tab ẩn; điện thoại giảm chi tiết.

### Phần dưới trang (bỏ 4 thẻ so le chừa đường cho rồng)
1. **Che chở điều bạn quý**: 2 khối lớn cạnh nhau (Cá nhân & gia đình | Doanh nghiệp), có ảnh, các nhóm bảo hiểm và nút.
2. **Sản phẩm nổi bật**: giữ hàng thẻ trượt như vòng 7b.
3. **Dải navy "Bồi thường, không vòng vo"**: 4 bước (gọi báo tổn thất → giám định tận nơi → theo dõi hồ sơ → nhận tiền) + hotline cỡ lớn 24/7. Gộp thẻ "Bồi thường" và khối "Sẵn sàng".
4. **Bảo Long qua những con số**: 31 năm · số sản phẩm (lấy từ DB) · 24/7 · 63 tỉnh thành, số lớn chạy đếm. Gộp thẻ "Mạng lưới".
5. **Dải lụa "Một hợp đồng, trọn vòng che chở"**: giữ, thu gọn.
6. **Tin mới**: 1 tin lớn + 2 tin nhỏ kiểu báo.
7. **Câu hỏi thường gặp** + CTA đặt cạnh nhau.
8. **Footer Long Môn**: giữ.

Mỗi tiêu đề khối kết thúc bằng dấu chấm ngọc như tiêu đề hero; khối navy có hoa văn vảy rồng rất mờ.

### File dự kiến sửa
`static/js/dragon/` (`engine.js`, `look.js`, `README.md`, `lab.html` → trang thử màn mở đầu, `studio.html`), `static/js/kimlong-home.js`, `static/js/kimlong.js`, `static/css/main/home-kimlong.css`, `static/css/kimlong.css`, `static/css/tokens.css` (biến font), `templates/main/base.html` (link font), `templates/main/home.html`, tài liệu. Không đụng model/migration, `requirements.txt`, settings.

### Kiểm tra sẽ làm
Màn 1440/1024/768/390/360 px; giảm chuyển động; console sạch; đo khung hình/giây; trang không tràn ngang; `check`, `makemigrations --check`, `test`.

## Vòng 8b (16/12/2026) – dùng module rồng của thầy làm nền

> Trạng thái: **ĐÃ DUYỆT** (16/12/2026, "Đồng ý, làm đi"). Lý do đổi: bản rồng dựng bằng code (vòng 8) bị chê xấu; thầy
> gửi module `kimlong-dragon` (13/12/2026) đã làm xong phần khó nhất: model grab3d "Chinese Dragon" (CC0) nén còn 2,8 MB,
> shader đổi vảy xanh → vàng, bụng kem, bộ xương 70 xương uốn được model tĩnh, nhịp thở. Mặt hiền, miệng khép, không lộ răng.

| Phần | Cách làm |
|---|---|
| Ngoại hình | Lấy `look.js`, `rig.js`, `idle.js`, `flight.js`, `models/dragon.glb` của thầy làm nền (ghi công trong README). Bỏ con rồng dựng bằng code và bước tự nén model của vòng 8 |
| Bỏ | Chế độ "đậu thẻ khi cuộn" (rồng bay xuống các khối dưới) – đúng góp ý của thầy |
| Hết đứng hình lúc tải | Module gốc tính trục thân, vùng màu, trọng số da ngay trên trình duyệt: ~0,4 s chặn trang (điện thoại ước 1,5–2 s). Chuyển sang **tính sẵn** bằng script Node (`scripts/dragon/bake-dragon.mjs`, chạy một lần, không thêm gói vào dự án) và ghi thẳng vào `dragon.glb`. Texture 2048 → 1024 px nếu ở cỡ banner không thấy khác (bớt ~1 MB) |
| Há miệng | Thêm xương **Jaw** (con của Head), chọn đỉnh hàm dưới + chòm râu cằm, bản lề dưới mang tai; khoang miệng tối + quả cầu năng lượng sáng che khe miệng. Há tối đa ~22° |
| Màn diễn ở banner (theo đồng hồ, không cần cuộn) | 1) Rồng hiện ở **dáng ôm ngọc** (dáng gốc của tượng) bên phải hero. 2) Cất cánh theo nhịp của `flight.js` (chùng vai → đẩy người → đằng không). 3) **Lượn một vòng số 8** trong chiều sâu (lùi xa rồi lướt lại gần), thân đi theo vệt ngực có độ trễ như module gốc; đầu không chúi xuống. 4) Đáp về đúng chỗ cũ (hãm → chạm → về dáng ôm ngọc). 5) Tụ khí: ngọc sáng, hạt sáng chạy dọc thân lên miệng. 6) Há miệng, ánh vàng phủ navbar + tiêu đề (giữ như vòng 8) |
| Hợp đồng | `LOOK_API = 3`: thêm điểm miệng/ngọc trên màn hình cho lớp kim tuyến, mức tụ khí và độ há miệng |

Giữ nguyên từ vòng 8: hiệu ứng mạ vàng navbar + tiêu đề, phần dưới trang, font. Thêm file: `scripts/dragon/bake-dragon.mjs`,
`static/js/dragon/{rig,idle,flight}.js`, `static/js/dragon/models/dragon.glb`.

## Vòng 8c (16/12/2026) – bay vòng quanh banner, dáng "Long thăng", tiêu đề dát vàng

> Trạng thái: **ĐÃ DUYỆT** theo yêu cầu trực tiếp (16/12/2026): "dùng toàn bộ trí thông minh của bạn fix lại theo yêu cầu
> của tôi, rồi làm tiếp theo plan để hoàn thiện". Cùng phạm vi file với vòng 8/8b, không thêm thư viện.

### Góp ý
1. Quỹ đạo bay dở, không để lại ấn tượng – phải **bay lượn vòng quanh banner**.
2. Lúc đáp về phải đứng **dáng ngầu**; dáng cũ xấu.
3. Bên phải banner còn chừa khoảng trống nhiều.
4. Hiệu ứng phun lên navbar đã ổn; lên tiêu đề thì **như không phun** – cần hiệu ứng "wow".

### Vì sao bản cũ dở (xem lại từng khung hình)
- Lúc bay, thân giữ nguyên dáng "nhảy giữa hai thẻ" của `flight.js`: một khối duỗi thẳng, chỉ tịnh tiến. Vòng số 8 chỉ
  ±17% bề ngang, ±9% bề cao ở góc trên phải → trông như rồng trượt qua lại phía trên chữ, không phải bay.
- Dáng nghỉ là dáng tượng gốc (đứng thẳng, ôm ngọc): hẹp và cao như cá ngựa; cỡ rồng bị khối chữ + cụm nút hỗ trợ ép nhỏ.
- Tiêu đề sau khi phun vẫn navy, chỉ thêm quầng mờ + một lằn sáng mảnh 7 giây/lần; hạt kim tuyến vàng nhạt lẫn vào nền ngà.

### Thiết kế mới
**1. Thân "theo ngọc dẫn" (như múa rồng).** Thêm chế độ `trail` vào `look.js` (không sửa hai chế độ cũ của thầy): thân nằm
đúng trên vệt bay 3D của đầu, các đốt cách đều theo chiều dài cung – đoàn múa rồng chạy theo ngọc. Hướng lưng tính bằng
khung truyền song song từ đầu về đuôi (không xoắn gãy): lưng quay ra ngoài khúc cuộn, bụng kem quay vào trong. Cộng sóng
dọc thân chạy từ cổ về đuôi (lớn khi bay, rất nhỏ khi nghỉ = nhịp thở). Hướng đầu bị chặn không chúc quá ~8° dưới
phương ngang (cổ cong lên bù) → đường bay có đoạn đi xuống thì đầu vẫn ngẩng.

**2. Quỹ đạo "Long vờn quanh banner" (~6,5 giây, theo đồng hồ, không cần cuộn).**

| Đoạn | Cảnh |
|---|---|
| Lấy đà | Đầu ngẩng, thân siết lại |
| Bay sang trái | Vút lên dọc mép trên banner, lùi sâu ra sau tiêu đề (nhỏ đi, chữ nằm đè lên rồng) |
| Vòng trái | Tới mép trái, rồng xoay người lao về phía người xem (to dần, mặt hướng ra ngoài) rồi rẽ phải – khoảnh khắc ấn tượng nhất; phần đi xuống nằm trong chiều sâu nên đầu không chúi |
| Lướt đáy | Bay sang phải dưới hàng nút, gần người xem, rắc kim tuyến |
| Thăng long | Tới cột phải thì vút lên, vẽ thân chữ S và dừng đúng dáng nghỉ – thân nằm trên chính vệt vừa bay |

Tốc độ tăng dần → đều → chậm dần khi vào dáng. Điểm mốc tính theo khung banner và khối chữ đo thật, nên màn rộng/hẹp đều
chạy được; điện thoại bay vòng quanh khối chữ, về ô đậu phía trên tiêu đề.

**3. Dáng nghỉ "Thăng Long".** Rồng dựng thân chữ S lớn chiếm trọn cột phải banner (từ sát navbar tới đáy, né cụm nút hỗ
trợ), cổ vươn cong, đầu ngẩng hướng sang tiêu đề, móng trước giương ra. Thăng Long = rồng bay lên (tên xưa của Hà Nội):
nghĩa thăng tiến, tài lộc.

**4. Tiêu đề "dát vàng".**
- Lúc phun: luồng kim tuyến đặc chảy từ miệng rồng tới một mặt sóng quét qua tiêu đề từ phải sang trái; chữ đổi từ navy
  sang vàng kim ngay tại mặt sóng (viền sáng lóe như vàng nóng chảy), tóe vụn vàng lá.
- Ở lại vĩnh viễn: chữ tiêu đề tô vàng kim loại (gradient đồng → vàng → ánh kem, nền vàng đủ đậm để đọc rõ trên nền ngà,
  thêm bóng đồng mảnh), vệt sáng lớn quét chéo qua cả câu ~6 giây/lần, quầng vàng ấm sau chữ, sao lấp lánh; "giữ ngọc"
  sáng hơn, viên ngọc cuối câu phát sáng. Navbar giữ như hiện tại.
- Giảm chuyển động: chữ vàng tĩnh, không quét, không màn diễn.

### File
`static/js/dragon/engine.js`, `static/js/dragon/look.js`, `static/js/kimlong-bless.js`, `static/css/main/home-kimlong.css`,
`static/css/kimlong.css`, `templates/main/home.html` + `base.html` (số phiên bản), tài liệu. `flight.js` giữ lại (studio của
thầy còn dùng), màn diễn trang chủ không dùng nữa. Không đụng model/migration, `requirements.txt`, settings.

### Kết quả (đã làm, 16/12/2026)
**Rồng (`engine.js` viết lại, `look.js` thêm chế độ `trail`, `idle.js` sửa 1 dòng).**
- Vòng bay ~6,8 giây (1440 px) qua các mốc đo từ khung chữ thật:
  - lướt sát trên tiêu đề sang trái (lùi xa);
  - vòng xuống ở mép trái, quay mặt ra người xem (gần nhất, to nhất);
  - lướt dọc đáy banner;
  - vòng lên mép phải về dáng nghỉ.
- Đường bay dùng spline Catmull–Rom hướng tâm, lấy mẫu đều 2 px. Hướng lưng là khung truyền song song cộng độ nghiêng theo
  độ cong. Sóng thân theo hai sóng của rắn bay (Yeaton 2020). Tốc độ tăng → đều → giảm về 0 đúng lúc đáp.
- Dáng nghỉ màn rộng đặt tên **"Long thăng"** (thay cho "Thăng Long" trong kế hoạch, để khỏi nhầm với tên Hà Nội). Đó là
  chữ S lớn:
  - đầu ở góc trên cột phải nhìn về tiêu đề, móng trước giữ ngọc;
  - thân sát mép phải;
  - đuôi quét sang trái dọc đáy, tiến ra phía người xem.
- Thân dài hơn mô hình 20% (`STRETCH`). Cỡ rồng lớn nhất không đè chữ: k ≈ 78 ở 1440 px (bản cũ 61), lấp kín cột phải.
- Màn ≤ 900 px (có ô đậu) dùng dáng **"Bàn long"** (cuộn gần trọn vòng). Vòng bay đi xuống theo mép trái, lướt dưới tiêu
  đề, lên theo mép phải.
- Cỡ và chỗ đặt được kiểm lại bằng hộp bao của lưới thật (móng, râu không chạm mép).

**Tiêu đề "dát vàng" (`kimlong-bless.js`, `home-kimlong.css`, token `--kl-gold-metal` trong `tokens.css`).**
- Lúc phun:
  - 130 hạt kim tuyến (điện thoại 64) dồn về một **mép sáng** quét từ phải sang trái trong 1,05–1,9 giây;
  - mép đi qua đâu, chữ navy hoá vàng ròng tới đó; quầng sáng chạy theo mép, lá vàng bong ra lả tả;
  - quét xong cả câu bừng sáng một nhịp, viên ngọc lóe.
- Ở lại:
  - chữ vàng kim loại (vàng đậm chủ đạo, dải sáng hẹp giữa thân chữ, viền đồng);
  - vệt sáng chéo lan từ phía rồng 6,4 giây/lần;
  - quầng ấm, sao lấp lánh, bụi vàng bay lên chậm, ngọc phát sáng.
- Bấm vào rồng để phun lại: chữ không về navy, chỉ có mép sáng lướt qua.
- Giảm chuyển động: vàng tĩnh, dải kim loại lặp theo từng dòng. Chế độ tương phản cao (forced-colors): chữ thường.
- Navbar giữ nguyên.

**Sửa thêm khi kiểm thử.**
- Nút gọi/Zalo nổi che chip "Tài sản doanh nghiệp" (iPad dọc) và góc nút "Chọn bảo hiểm cho bạn" (điện thoại 360 px).
  Thêm `data-kl-quick-clear` (`home.html`) và một đoạn trong `kimlong.js`: nút nổi mờ đi khi đè lên nút bấm của banner,
  cuộn qua là hiện lại. Nút nổi lúc ẩn cũng không nhận phím Tab nữa, kể cả khi ẩn ở chân trang (`kimlong.css`).
- `idle` không cắt ngang màn quét tiêu đề.

**Tài liệu.**
- `static/js/dragon/README.md` viết lại (ghi công thầy và mô hình CC0, hợp đồng `LOOK_API 3`, sự kiện, công cụ gỡ lỗi).
- `lab.html` dựng lại banner để xem trọn màn diễn không cần Django.
- `docs/known-issues/products.md` mục 8.

**Đã kiểm tra.**
- Màn rộng 1440 / 1280 / 1024, tablet 768 dọc, điện thoại 390 / 360: không tràn ngang, không lỗi console.
- Chụp từng pha của màn quét (`__klBless.slow`).
- `manage.py check`: sạch. `makemigrations --check`: không có thay đổi. `test`: 71/71 OK.


## Vòng 9 (24/12/2026) – dáng chữ S theo hình vẽ, tụ lực như rồng thật, phun kim quang, menu "hoành phi sơn mài"

> Trạng thái: **ĐÃ DUYỆT, đã làm xong** ngày 24/12/2026, xem mục Kết quả. Viết rạng sáng 24/12, rà soát lại sáng
> cùng ngày, sau đó làm lại dáng đứng và đồng bộ menu theo góp ý mới.
> Xem thử: `D:\django nang cao\KimLong_V9_BanThu`, chạy `node server.mjs` → http://localhost:8020/. Đây là bản thử riêng ngoài
> repo: trang lấy nguyên từ web đang chạy ở cổng 8010, chỉ thay các file tĩnh.
> Nhánh khi làm: `products-BL-7-kim-long-vong-9` tạo từ `feature/products`, PR về `feature/products`.

### Tóm tắt để duyệt

| Góp ý | Sẽ làm |
|---|---|
| Dáng đứng xấu, thân bị gập; muốn chữ S như hình vẽ. Bản thử đầu vẫn "chưa max ping" | Dựng lại cả thân lần hai: đầu ngẩng nâng ngọc, lưng cong lớn sang phải, vòng dưới phình trái, đuôi cuộn lên trong lòng chữ S. Vảy lưng luôn quay về người xem, không còn khúc gập |
| Bảng xổ xuống trắng, không ăn với thanh menu đã thếp vàng | Bảng xổ, ngăn Menu và hai nút nổi (1900, Zalo) dùng chung chất liệu sơn mài thếp vàng với thanh menu |
| Phun chưa có lực | Hàm há 40°, đầu phóng tới, sóng xung kích, thân giật lùi, màn hình rung một nhịp; luồng sáng vàng dày, uốn theo hướng miệng |
| Tụ lực cần mạnh hơn, giống rồng thật | Banner tối thành trời đêm, mây và gió xoáy vào miệng; ba nhịp năng lượng chạy từ đuôi lên cổ; quả cầu lớn dần rồi nín một nhịp |
| Menu trước và sau khi phun trông như nhau | Trước khi phun: menu ngà bình thường. Phun xong: nền sơn mài xanh đêm rắc bụi vàng, chữ vàng, viền vảy rồng vàng |
| Lấp lánh đẹp hơn nữa | Sao và kim tuyến nháy trên đúng nét chữ của tiêu đề và menu, ở lại sau khi phun |
| Khuôn miệng lúc phun cùn | Dựng khoang miệng riêng: môi viền vàng, vòm họng, lưỡi cong, họng sáng; 4 nanh và 2 răng nhỏ |
| Gợi ý hiệu ứng sáng tạo | 7 ý ở cuối mục này, nên làm trước ý 1 và 2 |

### Cần chốt khi duyệt
> Lúc duyệt không có ý kiến khác nên đã làm theo cả hai đề nghị.

1. **Quay lại trang chủ trong cùng phiên.** Bản thử đang làm: menu trở về thường rồi rồng diễn lại từ đầu, nên lần nào mở
   trang chủ (kể cả F5 lúc trình bày) cũng thấy rõ trước và sau khi phun. Cách khác: giữ menu vàng, rồng chỉ bay về chỗ đậu.
   Đề nghị: **giữ như bản thử**.
2. **Các ý thêm.** Đề nghị: xong vòng 9 rồi mới làm ý 1 và 2 ở vòng sau, để vòng này dễ kiểm tra và dễ gộp.

### Vì sao bản cũ dở (xem lại từng khung hình)
- Gập thân: ở khúc phình phải, hướng lưng xoay gần 180° trong một đoạn ngắn → bụng lật ra ngoài, thân như bị bẻ.
- Tụ lực yếu: quả cầu chỉ là một hình nhỏ; quầng sáng cộng lên khắp thân làm vàng bạc thành kem; thân rồng không "gồng".
- Miệng cùn: hàm chỉ há ~19°, khe miệng ngắn như hộp, lòng miệng là một mảng tối phẳng, râu rủ ngay trước miệng.
- Menu như nhau: mở lại trang trong cùng phiên thì menu đã vàng sẵn từ lúc tải; "sau khi phun" chỉ thêm viền vàng mảnh.
- Phun yếu: ánh vàng cộng sáng lên nền ngà gần trắng thì không còn chỗ để sáng hơn → nhìn nhạt.

### Thiết kế mới (đã dựng trong bản thử)
**1. Dáng chữ S** (dựng lại lần hai, 24/12). Bản đầu trông gượng vì thân giữa thẳng như cột, bụng trắng chạy dọc và hai chân sau chìa
ra ngoài. Bản mới:
- 29 mốc từ đầu tới đuôi, mỗi mốc có vị trí và độ xoay lưng. Đầu ngẩng trên trái → lưng cong lớn sang phải → chéo xuống trái → vòng
  dưới phình trái → đuôi cuộn lên trong lòng vòng dưới, chùm lông đuôi xoè như ngọn lửa.
- Một chân trước nâng ngọc dưới cằm, chân kia vươn ra xoè vuốt, hai chân sau bám trong lòng vòng dưới.
- Thân dài khoảng 1,8 lần mô hình gốc. Tỉ lệ rộng/cao 0,49 (hình vẽ khoảng 0,65): thon hơn để không lấn tiêu đề. Màn hẹp (điện thoại,
  máy tính bảng dọc): chữ S thấp và rộng hơn (0,88), đậu phía trên tiêu đề.
- Rồng đáp xuống bằng cách viết chữ S từ dưới lên, chót đuôi cuộn vào sau cùng.
- Cỡ rồng tự đo theo **phần banner nhìn thấy**, không đè chữ, không đè nút gọi/Zalo. Trên laptop phổ thông (cửa sổ thấp hơn banner)
  vẫn thấy trọn chữ S lúc vừa mở trang.

**2. Đêm xuống, tụ lực (2,2 giây, thêm 0,2 giây nín thở).** Vàng chỉ rực khi có nền tối, nên khi rồng hít vào, banner tối
thành trời đêm navy, mây xoáy quanh miệng rồng. Chữ trong banner đổi sang màu ngà để vẫn đọc rõ, nút navy đổi sang vàng.
- Gió và vệt kim tuyến bị hút xoáy vào miệng.
- Ba nhịp năng lượng chạy từ chót đuôi lên cổ như tim bơm. Khe vảy rực hổ phách, mặt vảy sẫm lại, nên ánh sáng như hắt từ
  trong thân ra. Tới nơi thì cổ và ngực giữ nhiệt, phập phồng.
- Kim tuyến xoắn quanh thân chảy lên miệng; mắt sáng; lồng ngực căng; cổ rụt về sau lấy đà; miệng hé lộ ánh sáng.
- Quả cầu năng lượng lớn dần trước miệng. Nín một nhịp: quả cầu co lại, sáng gắt, hình rung nhẹ.

**3. Bung miệng, "nhả ngọc phun châu".**
- Đầu phóng tới, vòng sóng xung kích, thân giật sóng phản lực từ cổ về đuôi, bờm bạt về sau, màn hình rung một nhịp.
- Luồng phun là **kim quang** (ánh sáng vàng), không phải lửa, vì lửa kỵ với công ty bảo hiểm: lõi sáng, các dải lụa vàng xoắn
  quanh lõi, sương vàng, kim tuyến, lá vàng và những viên ngọc bắn ra.
- Luồng tính như vòi nước thật: khối sáng rời miệng lúc nào thì bay theo hướng miệng lúc đó, nên rồng quay đầu thì luồng
  uốn theo, có độ trễ.
- Thứ tự: quét tiêu đề từ phía rồng → rồng ngẩng lên, quét thanh menu từ logo sang nút Menu → tắt → bình minh.
- Màn hẹp: rồng đậu ngay trên tiêu đề nên luồng đi vòng bên trái thân xuống đầu trái tiêu đề, rồi vàng loang sang phải; lúc quét
  menu rồng ngửa khoảng 45°, đầu luôn thấy trọn.
- Vẽ trên một canvas WebGL thứ hai phủ màn hình, chỉ hiện ~4,6 giây rồi ẩn, không bắt chuột.

**4. Miệng mới.**
- Hàm há 40° quanh bản lề thật; môi viền vàng, vòm họng, lưỡi cong màu san hô, họng sâu phát sáng.
- Ít răng, không dữ: 4 nanh chính + 2 răng nhỏ.
- Râu và chòm râu cằm đi theo hàm nên không che miệng.
- Ngậm miệng: mặt rồng gần như cũ. Mẩu vảy màu da lộ dưới râu ở khoé miệng đã tô lại thành vàng khi đưa vào dự án.

**5. Bình minh.** Hết phun, nắng vàng lan ra từ miệng rồng (mép sáng mảnh); trời đêm tan tới đâu, chữ về màu ban ngày tới đó.

**6. Tiêu đề dát vàng.**
- Kim quang đi qua đâu, chữ hoá vàng nóng gần trắng, toả sáng, rồi nguội dần (2,2 giây) thành vàng ròng.
- Ở lại, không mất: vàng kim loại, vệt sáng chéo, quầng ấm như vòng 8c.
- Thêm **kim tuyến lấp lánh trên đúng nét chữ**: canvas 2D nhỏ lấy mẫu điểm ảnh của chính chữ; sao tia dài + hạt li ti, rộ
  lên ở chỗ vệt sáng đang lướt; 30 khung/giây, chỉ chạy khi nhìn thấy.

**7. Thanh menu: thường → "hoành phi sơn mài thếp vàng"** (như tấm biển gỗ sơn xanh đêm, chữ dát vàng).
- Trước khi phun: menu ngà bình thường.
- Kim quang quét tới đâu, tấm sơn mài lộ ra tới đó (mép nóng chảy); từng mục loé vàng nóng rồi nguội.
- Sau khi phun:
  - nền sơn mài xanh đêm rắc bụi vàng, vân mây chạm mờ hai đầu;
  - **viền vảy rồng vàng** rủ xuống mép dưới;
  - chữ menu vàng lá dập nổi, vệt sáng lướt 9 giây/lần, lan từ phía rồng;
  - nút gọi vàng khối đánh bóng có vệt loé, nút Menu sơn mài viền vàng hai lớp, VI/EN vàng, logo vàng nổi trên nền navy;
  - kim tuyến lấp lánh trên chữ và viền.
- Giữ cả phiên khi sang trang khác ("lộc theo bạn").
- **Bảng xổ xuống** cùng chất liệu, trượt ra từ dưới viền vảy như một bức trướng: nền sơn mài rắc bụi vàng, chữ vàng, vân mây, viền vảy ở
  đáy. Trước khi phun, bảng vẫn trắng để hợp với menu ngà.
- **Ngăn Menu** bên phải và **hai nút nổi** (1900 545517, Zalo) cũng sơn mài thếp vàng; hai nút hoá vàng đúng lúc bình minh lan tới.
- Màu và chất liệu sơn mài khai báo một chỗ trong `tokens.css`, các phần trên dùng chung.
- 4 hoạ tiết SVG mới, vẽ bằng code (~21 KB, nén ~6 KB): `static/img/kimlong/vien-vay.svg`, `bui-vang.svg`, `bui-vang-lon.svg`,
  `van-may.svg`.

**8. Khách cuộn trang lúc rồng đang diễn.**
- Cuộn một đoạn ngắn: luồng phun bám theo tiêu đề.
- Cuộn khỏi banner giữa lúc phun: lớp phun tan trong 0,25 giây, không che phần dưới; menu vẫn thếp vàng đúng nhịp.
- Cuộn đi từ lúc rồng còn bay: tới nhịp phun, menu tự hoá vàng.
- Cuộn xuống sâu thì menu ẩn như hiện nay, kéo theo cả viền vảy.

**9. Trường hợp đặc biệt.**
- Mạng chậm: menu giữ dạng thường tới khi rồng phun; quá 45 giây mà rồng vẫn chưa tải xong thì tự hoá vàng.
- Mô hình rồng tải lỗi: tự hoá vàng ngay. Không tải được thư viện 3D từ CDN: tự hoá vàng sau 15 giây.
- Giảm chuyển động: không diễn, tiêu đề vàng + menu sơn mài hiện ngay khi mở trang. Không có WebGL: cũng vậy.
- Tương phản cao (forced-colors): bỏ sơn mài, dùng màu hệ thống.
- Ẩn tab giữa lúc phun: rồng và lớp chữ/menu cùng dừng, hiện lại thì chạy tiếp.
- Bấm vào rồng để diễn lại: trời tối, phun lại; chữ và menu đã vàng thì chỉ loé lại.
- Máy yếu: dưới khoảng 36 khung/giây thì rồng giảm độ nét một nấc, dưới khoảng 26 thì thêm một nấc; lớp phun giảm số hạt và độ phân
  giải. Lúc nghỉ rồng chỉ vẽ 15 tới 30 lần/giây, nhường máy cho phần còn lại của trang.
- Đổi cỡ cửa sổ hay xoay màn hình giữa lúc diễn: rồng tự xếp lại vào phần nhìn thấy.

### Thời lượng
Mạng nhanh: mở trang 1–2 giây → bay vòng 7–9 giây → tụ lực ~2,5 giây → phun + bình minh ~3,3 giây, tổng 15–16 giây. Trang đọc
và bấm được suốt lúc diễn. Mạng 4G thường (9 Mbps): khoảng giây thứ 6 rồng bay (đo 3 lần). Mạng chậm 1,6 Mbps: khoảng giây thứ 28, vì
mô hình rồng nặng 3,8 MB (như bản đang chạy).

### Lỗi tìm thấy khi rà soát và đã sửa trong bản thử

| Lỗi | Khách sẽ thấy | Đã sửa |
|---|---|---|
| Lớp kim tuyến trên menu thò 18 px khỏi mép phải | Điện thoại: phun xong, nút gọi và Zalo bị đẩy lệch, Zalo bị cắt | Lớp kim tuyến nằm gọn trong menu, trang không còn dư bề ngang |
| Lớp phun không dừng khi khách cuộn khỏi banner | Luồng phun đứng hình, đè lên phần sản phẩm khoảng 4 giây | Tan trong 0,25 giây; cuộn ngắn thì bám theo tiêu đề |
| Viền vảy rủ thấp hơn menu 12 px | Cuộn xuống, menu ẩn nhưng còn một dải vàng dính ở mép trên | Kéo menu lên thêm 20 px khi ẩn |
| Chốt dự phòng 15 giây chạy trước khi rồng tải xong | Mạng 1,6 Mbps: menu vàng ở giây 24, rồng tới giây 30 mới bay | Rồng báo "đang tải", menu chờ tối đa 45 giây |
| Lớp phun có lúc không tự ẩn khi diễn xong (2 trong 3 lần chạy) | Mắt không thấy gì, nhưng máy giữ mãi một lớp phủ toàn trang, tốn bộ nhớ đồ hoạ | Hết màn là luôn ẩn, vài hạt cuối tan trong 0,4 giây |
| Giảm chuyển động vẫn phải đợi tải mô hình | Tiêu đề và menu vàng hiện muộn | Hiện ngay khi mở trang |
| Banner cao hơn cửa sổ trên laptop phổ thông (cửa sổ 1366×650, banner kéo tới 819 px) | Vừa mở trang, khúc đuôi chữ S và đoạn bay gần nhất nằm dưới mép màn hình | Rồng bay và đậu gọn trong phần nhìn thấy |
| Màn hẹp: đích phun nằm ngay dưới cằm rồi ngay trên đỉnh đầu rồng | Quả cầu che mắt, luồng phun đè lên thân rồng, lúc quét menu đầu rồng khuất sau thanh menu | Mặt giữ nghiêng, luồng đi bên trái thân, góc ngửa vừa phải |
| `rig.js`, `mouth.js`, `fx.js`, `breath.js`, `idle.js` không có số phiên bản | Trình duyệt có thể ghép file cũ với file mới, rồng hỏng hoặc không hiện | Khai báo `?v=` cho từng file trong importmap của `home.html` |

Lỗi **có sẵn trên web đang chạy**, gặp khi đồng bộ menu, sửa kèm:

| Lỗi có sẵn | Khách thấy | Sửa |
|---|---|---|
| Điện thoại: ô tìm trong ngăn Menu không co lại | Nút "Đóng" nằm ngoài mép phải: màn 390 px chỉ thấy 16 px, màn 360 px mất hẳn | Ô tìm co được, nút "Đóng" luôn nằm trong màn hình (đã thử tới 320 px) |
| Bảng "Thêm" canh giữa theo mục menu | Màn khoảng 901–1250 px: mép trái bảng bị cắt | Canh giữa theo trang |
| Trang sản phẩm: phong cách màu của trang nhuộm luôn ngăn Menu | Phong cách tối: ngăn Menu thành nền ngà, mục con gần như không đọc được | Phong cách của trang không đụng tới ngăn Menu và thanh menu sơn mài |
| Trang sản phẩm: nút bánh răng nổi trên ngăn Menu | Đè lên một mục trong ngăn | Ẩn nút khi ngăn Menu đang mở |
| Màn từ 720 px trở xuống: `kimlong.css` ẩn nút VI/EN, ngăn Menu cũng không có | Mở bằng điện thoại thì không đổi được sang tiếng Anh | Nút VI/EN hiện ngay trên thanh menu, cạnh nút Menu |

### File
- Rồng: `static/js/dragon/engine.js`, `look.js` (`LOOK_API 4`), `rig.js`; thêm `mouth.js` (cắt miệng + khoang miệng),
  `fx.js` (trời đêm, gió, quả cầu), `breath.js` (luồng kim quang). Mô hình tính lại `models/dragon.glb` cùng script `scripts/dragon/legs.mjs`
  (mới), `bake-dragon.mjs`.
- Trang: `static/js/kimlong-bless.js` (viết lại: chỉ đổi chữ + menu theo mốc của rồng, thêm kim tuyến),
  `static/css/tokens.css` (màu sơn mài dùng chung), `static/css/kimlong.css` (menu, bảng xổ, ngăn Menu, nút nổi),
  `static/css/main/home-kimlong.css` (trời tối, chữ nóng), `static/css/main/products.css` (phong cách trang không nhuộm menu sơn mài),
  `static/img/kimlong/*.svg` (mới), `static/js/kimlong.js` (nhịp chung của hoạt ảnh trang trí, menu tiếng Anh).
- Template: `templates/main/home.html` (một dòng script đầu trang để trang chủ bắt đầu với menu thường; importmap; `?v=`),
  `templates/main/base.html` và `templates/main/products/_head.html` (`?v=`), `templates/blocks/header.html`,
  `footer.html`, `cta_block.html` (link giữ đúng ngôn ngữ, bỏ class `kl-glint` không còn dùng).
- Tiếng Anh: `apps/products/locale/en/`, `apps/products/templatetags/localized_links.py`, `scripts/i18n/compile_po.py`, test trong
  `apps/products/tests.py`.
- Tài liệu: `static/js/dragon/README.md`, `lab.html`, `studio.html`, `docs/known-issues/products.md`, mục "Kết quả" của vòng này.
- Sửa kèm (module products): `static/js/main/products.js` gọi GSAP cho `[data-pd-drift]` cả ở trang không có phần tử này
  → cảnh báo console; thêm điều kiện.
- Không đụng: model/migration, settings, `requirements.txt`, biến môi trường, `.github/workflows/`, app của module khác.
- Tải thêm khoảng 50 KB nén (code, CSS, hoạ tiết: 75 → 125 KB). Không thêm thư viện.

### Các bước thực hiện
1. Tạo nhánh mới từ `feature/products`, gộp `develop` mới nhất vào. `develop` có thêm phần dữ liệu mẫu và CI/CD (BL-7, BL-10),
   không đụng `static/` và `templates/`, nên không xung đột với giao diện.
2. Chép file từ bản thử vào dự án, sửa template, đổi số phiên bản.
3. Tô lại khoé miệng, bỏ kiểu `kl-glint`/`kl-twinkle` cũ, sửa `products.js`.
4. Cập nhật README, `lab.html`, known-issues.
5. Kiểm tra (danh sách dưới), ghi mục "Kết quả".
6. Người phụ trách xem `git diff` và chạy tay. Commit, push, mở PR chỉ khi được yêu cầu.

### Đã kiểm tra trên bản thử (sau khi sửa các lỗi trên)
- Xem trọn màn diễn theo thời gian thật ở 1846×960, 1366×650, 768×1024, 390×844; xem dáng nghỉ ở hơn 20 cỡ cửa sổ, từ 320×568 tới 1920×1080, gồm
  laptop cửa sổ thấp và điện thoại nằm ngang. Trang chủ không có lỗi hay cảnh báo console, không dư bề ngang, nút gọi/Zalo nằm trọn
  trong màn hình.
- Menu: rê chuột chậm và chéo từ mục xuống bảng (không mất bảng), bấm để ghim, dùng bàn phím, 4 phong cách màu của trang sản phẩm × 2 trạng
  thái menu, ngăn Menu ở 390, 360 và 320 px, nút VI/EN trên điện thoại (bấm EN ra đúng bản tiếng Anh). Độ tương phản chữ thấp nhất 5,1 (chuẩn AA cần 4,5).
- Đổi cỡ cửa sổ lúc đang bay, đang phun, đang nghỉ; xoay sang khổ dọc.
- Cuộn ngắn, cuộn khỏi banner giữa lúc phun, cuộn đi lúc rồng còn bay, menu ẩn/hiện khi cuộn, mạng 9 và 1,6 Mbps, mô hình tải lỗi
  hoặc treo, mất CDN, không có WebGL, giảm chuyển động, tương phản cao, ẩn tab giữa lúc phun, bấm rồng diễn lại, sang trang con
  rồi quay lại: đúng như mục 8 và 9. Kịch bản lưu ở `KimLong_V9_BanThu/kiem-tra/` để chạy lại khi đưa vào dự án.
- Tốc độ (Chrome không giao diện, GPU Intel UHD thật, cửa sổ 1846×960), khung/giây:

  | Pha | Bản thử | Bản đang chạy |
  |---|---|---|
  | Bay | 62 | 67 |
  | Tụ lực | 48 | 58 |
  | Phun | 33 | 45 |
  | Nghỉ | 50 | 47 |

  Bản thử nặng hơn lúc tụ lực và phun vì có trời đêm, mây xoáy và luồng kim quang; hai khúc này chỉ dài khoảng 5 giây.
- Trên bản thử chưa kiểm tra điện thoại thật, Safari/iPhone, Firefox: xem mục Kết quả.

### Kiểm tra sẽ làm khi đưa vào dự án
- `node --check` các file JS; `manage.py check`, `makemigrations --check --dry-run`, `test`.
- Trình duyệt ở 1440 / 1024 / 768 / 390 px: xem trọn màn diễn, chạy lại các tình huống cuộn trang và mạng chậm ở trên.
- Trang con (sản phẩm, tin tức, liên hệ) và bản tiếng Anh: menu sơn mài, bảng thả xuống, ngăn kéo Menu.
- Mở thử trên điện thoại thật và Safari nếu có máy.

### Kết quả (24/12/2026)
Đã đưa vào dự án trên nhánh `products-BL-7-kim-long-vong-9`, mở PR vào `feature/products`.

**Làm thêm so với bản đã duyệt**

| Việc | Trước đó người xem thấy | Đã làm |
|---|---|---|
| Hai chân sau đơ lúc bay (góp ý 24/12) | Chân cứng như khúc gỗ suốt vòng bay | Bốn chân đạp mây theo nhịp, vuốt xoè rồi cụp. Chia lại da hai chân sau, thêm khớp từng ngón, tính lại mô hình |
| Bản tiếng Anh (góp ý 24/12) | Bấm EN chỉ menu đổi, banner vẫn tiếng Việt | Dịch 144 câu của trang chủ, trang sản phẩm, đầu và chân trang. Bấm link nào cũng ở lại bản tiếng Anh |
| Chữ banner lúc trời bắt đầu tối | Đoạn giới thiệu biến mất khoảng 0,4 giây | Đợi trời tối 60% mới đổi chữ sang màu ngà |
| Máy vẽ chậm trên WebKit | Rồng mất hình giữa lúc bay | Hạ độ nét mà không đổi cỡ canvas |
| Màn hình rung lúc phun | Mép banner hở một vệt nền ngà | Rung camera, canvas đứng yên |
| Rồng đã đứng nghỉ | Trang ngốn 93% card Intel, còn 32 khung/giây, máy nóng | Hoạt ảnh trang trí và rồng chạy chung một nhịp chậm: card còn 46 tới 60%, trang đủ 165 khung/giây, hình không đổi |
| Máy chủ font của Google không trả lời (có từ trước, mọi trang) | Cả trang trắng tới khi có font | Chờ tối đa 2 giây rồi hiện bằng font có sẵn trên máy. Riêng Firefox vẫn phải chờ |

**Đã kiểm tra**
- Django: `check` sạch, `makemigrations --check` không có thay đổi. 90 bài test, lượt cuối đạt cả 90. Có một bài lúc đạt lúc
  không: `test_handled_at_auto_set_when_done_and_optimistic_lock` của BL-9 (`apps/contact`, nhánh này không đụng tới), vì trên Windows hai
  lần lưu có thể rơi vào cùng một nhịp đồng hồ.
- Chrome: trọn màn diễn ở 1846×960 và 390×844, không có WebGL, giảm chuyển động. Console sạch, không dư bề ngang.
- Các tình huống ở mục 8 và 9: cuộn đi lúc đang bay và đang phun, ẩn tab, bấm rồng diễn lại, đổi cỡ cửa sổ, mạng 9 và 1,6 Mbps, mô hình tải
  lỗi hoặc treo, mất thư viện 3D, tương phản cao, sang trang con rồi quay lại.
- Trang con (sản phẩm, tin tức, liên hệ) ở 1440, 1024, 768, 390 px, tiếng Việt và tiếng Anh; menu bằng chuột và bàn phím.
- Firefox 148: trọn màn diễn ở 1440×860 và 390×844, bấm rồng diễn lại, danh sách sản phẩm, ngăn Menu, trang chi tiết. Hình giống Chrome.
- WebKit 26.4 (lõi của Safari, bản chạy trên Windows): như Firefox, sau khi sửa lỗi mất rồng. Bản này vẽ bằng CPU nên chậm.
- Bản tiếng Anh: trang chủ, Menu, banner, sản phẩm rồi quay lại, ở 1440 và 390 px.
- Tốc độ trên card Intel, 1846×960, khung/giây: bay 60, tụ lực 45, phun 33, nghỉ 165.

**Rà lại toàn bộ thay đổi trước khi mở PR (tối 24/12)**
- Một địa chỉ menu gõ hỏng trong Admin (vd. `//[abc`) làm mọi trang lỗi 500: đã sửa, có test.
- Lần đầu mở trang (font chưa có trong bộ nhớ đệm), kim tuyến trên menu lệch khỏi chữ tới 23 px: đã sửa, đo lại lệch 0 px.
- Bỏ biến màu và hàm thừa, sửa ghi chú lỗi thời.
- Ghép thử lên `feature/products` mới nhất: không xung đột, 90/90 test. Chạy đúng các bước của CI (`check` và `collectstatic` với cấu hình
  production, `migrate`, dữ liệu mẫu): đều đạt, không thiếu file tĩnh nào.

**Chưa kiểm tra**
- Điện thoại thật và Safari thật. WebKit trên Windows không phải Safari, nên cần mở thử bằng một chiếc iPhone trước khi trình bày.

**Còn lại, không thuộc phần này**
- Mô tả và nội dung từng sản phẩm chưa có tiếng Anh: nhập trong Admin, tab tiếng Anh của sản phẩm.
- Chữ trên trang của các module khác chưa dịch.
- Một số link trong menu dẫn tới trang 404, đến từ dữ liệu mẫu của `core` (`seed_core_data.py`): bốn mục con của Sản phẩm,
  các mục con của Tin tức, `/nha-dau-tu`, `/tra-cuu`, `/chinh-sach`. Sửa trong Admin → Menu hoặc nhờ người phụ trách `core`.

### Gợi ý thêm (chưa làm, chọn sau)
1. **Rồng chào khách** lúc nghỉ: rê chuột vào thì chớp mắt, khẽ gật đầu (hiện rồng mới chỉ nhìn theo con trỏ). *(nên làm trước)*
2. **Nhấn giữ để tụ lực, thả ra để phun**: giữ càng lâu trời càng tối, quả cầu càng lớn; khách tự tay "phun lộc". *(nên làm
   trước)*
3. **Sợi chỉ vàng trên viền menu làm thanh tiến độ cuộn**, viên ngọc nhỏ chạy theo.
4. **Chế độ Tết** (tự bật quanh Tết Đinh Mùi, 6/2/2027): luồng phun có cánh mai vàng, ngọc thành đồng tiền vàng, một câu chúc
   đầu năm dưới tiêu đề.
5. **Kim tuyến xếp chữ "BÌNH AN"** trong nửa giây trước khi dát vàng tiêu đề.
6. **Ấn triện "Bảo Long"** vàng đóng xuống góc tiêu đề sau khi dát vàng.
7. **Âm thanh tuỳ chọn** (mặc định tắt): tiếng gió lúc tụ lực, tiếng "vút" khi phun.

## Vòng 10 (25/12/2026) – "Chín tầng trời": từ trời rồng vàng hạ dần xuống mặt đất

> Trạng thái: **ĐÃ DUYỆT, đã làm xong** ngày 26/12/2026. Đô duyệt trang mẫu ngày 25/12, giảng viên duyệt ngày 26/12.
> Cách làm: dựng trang mẫu chạy thật ở thư mục riêng → góp ý → duyệt → mới đưa vào dự án. "Trang mẫu" trong mục này là bản đó.
> Nhánh: `products-BL-7-chin-tang-troi`, tạo từ `develop` 8ae5347, PR vào `develop` theo lời nhóm trưởng ngày 25/12.
> Cách gộp và chạy thử: `BL-7_huong-dan-gop-vong-10.md`. Phiên bản: `docs/PHIEN_BAN.md`.

### Góp ý của giảng viên (25/12/2026) và bản sửa

| Góp ý | Trang mẫu đang làm |
|---|---|
| "Cái chỗ trên này bóp vào" (hai vạch đỏ trên ảnh) | Cả banner nằm giữa hai vạch: chừa mỗi bên 7% bề ngang, tức 103 px ở màn 1477 px. Sáng 26/12 Đô yêu cầu làm tiếp cho mọi phần có chữ, xem mục "Bóp mọi phần có chữ vào cùng một cột" |
| "Chỗ này không dùng chữ", "có thể dùng hình ảnh thay thế", "dạng nhiều ảnh banner lướt qua lại được" | Tiêu đề và đoạn giới thiệu thay bằng khung tranh 8 ảnh lấy từ baolonginsurance.com.vn. Lướt bằng chuột, ngón tay, bàn rê, nút ‹ ›, chấm tròn hoặc phím mũi tên; tự chuyển sau 5,6 giây. Bấm vào ảnh thì mở đúng nhóm sản phẩm |
| Bỏ phun lửa, animation quá lâu | Đã bỏ hẳn cả đoạn tụ khí lẫn phun lửa. Từ lúc rồng bắt đầu diễn tới lúc đứng yên còn 5,6 giây trên máy tính (bản cũ 13,8 giây), 5,9 giây trên điện thoại |

**Ý tưởng của Đô: gió rồng làm vỡ lớp menu trắng.** Nhận, và làm theo hướng "men rạn": thanh menu trắng là một lớp men sứ mỏng. Rồng cất cánh lướt
ngang qua, chỉ vàng rạn chạy trước mõm rồng, rồi từng mảnh sứ bật lên theo gió, rơi xuống và tan thành bụi vàng, lộ ra thanh menu xanh chữ vàng
nằm sẵn bên dưới. Menu xanh hẳn sau khoảng 2,8 giây. Màu đổi đúng lúc rồng đang bay nên khách không phải ngồi chờ.

Tiêu đề "Giữ bình an, như rồng giữ ngọc." vẫn còn trong mã trang cho công cụ tìm kiếm và trình đọc màn hình. Admin tắt hết banner thì tiêu đề chữ
tự hiện lại.

### Bóp mọi phần có chữ vào cùng một cột (26/12/2026)

Yêu cầu của Đô: "mấy phần tôi gửi bạn nó bị bè sang 2, những phần nào có nội dung chữ thì bóp vô lại nhìn sao cho tinh tế và đẹp mắt".

Từ thanh menu tới chân trang giờ dùng chung một cột, chừa mỗi bên 7% bề ngang như hai vạch thầy vẽ (ở màn 1477 px là từ 103 tới 1374 px). Trời, mây,
mưa, ruộng bậc thang và thác vẫn tràn cả màn hình nên trang không bị hẹp đi. Thước độ cao đứng giữa lề trái, ba nút liên hệ đứng giữa lề phải, không
còn đè lên thẻ hay chữ.

| Phần | Đã chỉnh thêm |
|---|---|
| Thanh menu và ngăn Menu | Logo thẳng mép trái khung tranh, nút Menu thẳng mép phải. Vẫn đủ 7 mục và nút "Thêm" ở màn 1477 px |
| Hai tấm vé | Ảnh thật, kín khung, thay ảnh minh hoạ có hai dải mờ hai bên. Đổi ảnh trong Admin, mục Banner trang con, mã trang `san-pham-ca-nhan` và `san-pham-doanh-nghiep` |
| Sản phẩm nổi bật | Ảnh thật khổ 16:10 trong trường "Ảnh thẻ"; mũi tên đứng giữa ảnh, không che nhãn nhóm; bóng đổ dưới thẻ tan dần, không bị cắt ngang |
| Bồi thường | Đoạn dẫn đứng thẳng trên bước thứ tư "Nhận tiền bồi thường" |
| Những con số | "Tìm chi nhánh gần bạn" xuống dòng riêng |
| Cánh diều | Hai dải lụa mang chữ dừng ngay trong cột, đuôi cắt chữ V, chữ dàn đều nên không còn chữ bị cắt cụt ở mép trái |
| Tin mới | Dòng ngày tháng đậm hơn cho dễ đọc |
| Chân trang | Năm cột nằm gọn trong cột chung; màn từ 1240 px trở xuống thì logo lên trên, bốn cột ở dưới |
| Trang chi tiết của bốn sản phẩm nổi bật | Ảnh rộng trong trường "Ảnh đầu trang", hết dải mờ hai bên |

Điện thoại và máy tính bảng dựng đứng giữ lề và bố cục cũ, chỉ khác ảnh. Các trang con giữ cột 1320 px như trước.

### Tóm tắt để duyệt

| Góp ý | Trang mẫu đang làm |
|---|---|
| Ý tưởng bầu trời ở trên, mặt đất ở dưới | **Nhận.** Trang chủ có 8 mục, thêm chân trang là 9, khớp câu "chín tầng trời". Mỗi mục là một tầng có thật ngoài đời, độ cao giảm dần từ 12.000 m về 0 m |
| Rồng vàng đứng yên ở banner | Đúng vậy. Chỉ góc nhìn của khách hạ xuống, rồng không bay theo |
| Giữ nền cũ của rồng, chỉ làm nội dung theo chủ đề bầu trời | Nền ngà giữ nguyên. Nút chính thành ô cửa nhìn ra bình minh trên mây, bốn lựa chọn thành bốn đụn mây, vài cụm mây vàng ("cân đẩu vân") đọng lại trên đường rồng bay |
| Bên phải rồng còn trống | Rồng đứng sát mép phải của banner, khung tranh rộng tới sát râu rồng, một áng mây vàng lấp khoảng giữa hàng nút và đuôi rồng |
| Bỏ thanh cuộn bên phải | Ẩn ở trang chủ. Thay bằng thước độ cao mảnh trong lề trái, bấm vào viên ngọc nào thì bay tới tầng đó |
| Bỏ hotline trên thanh menu | Đã bỏ, ở mọi trang |
| Cụm liên hệ góc phải dưới | Ba nút tròn Messenger, Zalo, hotline. Ẩn suốt banner rồng, tới "Che chở điều bạn quý." mới hiện. Rê chuột vào hotline thì xổ số, rời chuột thì thu lại |
| Bỏ chữ "Bảo Long" to ở chân trang, làm lại theo đất trời | Thung lũng núi đá vôi, thác nhiều tầng chảy liên tục xuống hồ; logo và liên kết nằm trên mặt hồ |
| Cảm giác từ trời cao hạ xuống, nhẹ nhàng | Trang trôi thêm một nhịp rồi dừng êm, tiêu đề chùng lại như vật đang lơ lửng, vệt gió theo tốc độ lướt, mây gần trôi nhanh hơn mây xa |
| Điện thoại: rồng bay một vòng rồi bám vào nội dung ở giữa | **Đã duyệt kiểu 2 "Hiện ra từ sương".** Rồng hiện ra từ sương, bay một vòng làm vỡ lớp men của thanh menu, về đứng dáng chữ S. Khung tranh nằm ở giữa, vắt ngang mình rồng, đúng chỗ tiêu đề trước đây |
| Số phiên bản cho Kiệt | "Phiên bản 1.10.0" cùng ngày, ở góc trái dưới ngăn Menu; kèm sổ ghi thay đổi `docs/PHIEN_BAN.md` |

### Cần nhóm trưởng chốt khi xem PR

1. **File dùng chung.** Bỏ hotline trên menu, cụm liên hệ mới, chân trang mới và số phiên bản đều nằm trong header, footer, `base.html`,
   `kimlong.css`, `kimlong.js`. Những file này mọi module đang dùng, chân trang còn dùng cho web báo cáo thường niên. Kiệt và Hiếu soi kỹ
   trước khi merge.
2. **Cách đánh số phiên bản.** Đề nghị `1.<vòng nâng cấp>.<lần sửa lỗi>`: vòng này là 1.10.0, sau đó sửa lỗi nhỏ thì 1.10.1.

### Sơ đồ chín tầng

| Tầng | Mục | Độ cao | Cảnh | Điều muốn nói |
|---|---|---|---|---|
| 9 | Banner rồng | 12.000 m | Rồng vàng bay quanh khung tranh trên nền ngà, biển mây dâng lên ở đáy khi rồng đáp xong | Rồng vàng cai quản bầu trời |
| 8 | Che chở điều bạn quý | 10.000 m | Máy bay lượn một vòng quanh tiêu đề, có lúc khuất sau chữ, chậm lại trước mặt khách để đọc được chữ BAO LONG, rồi bay đi để lại vệt khói. Hai thẻ là hai tấm vé máy bay | Phương tiện tiên tiến của con người |
| 7 | Sản phẩm nổi bật | 4.000 m | Đàn hạc sải cánh theo hình chữ V giữa mây hồng buổi sớm | Hạc: may mắn, trường thọ |
| 6 | Bồi thường, không vòng vo | 2.000 m | Mây giông, mưa, chớp xa; sợi chỉ vàng dẫn qua từng bước. Tới bước nhận tiền thì mây tan, cầu vồng hiện trên số hotline | Sự cố như cơn giông, có Bảo Long thì trời lại sáng |
| 5 | Bảo Long qua những con số | 800 m | Bốn khinh khí cầu, số in ngay trên quả cầu | Nhẹ nhàng, vững vàng sau cơn mưa |
| 4 | Một hợp đồng, trọn vòng che chở | 300 m | Diều sáo Việt Nam kéo hai dải lụa ghi tên các loại bảo hiểm; dây diều buộc vào khóm tre ở tầng dưới | Diều bay cao vì có người giữ dây |
| 3 | Tin mới từ Bảo Long | 100 m | Chim én ngậm thư bay qua cành tre, tin trình bày như trang báo | Chim én đưa tin |
| 2 | Câu hỏi thường gặp, tư vấn | 50 m | Ruộng bậc thang mùa lúa chín, sương sớm; mỗi câu hỏi là một bậc ruộng | Gần gũi, có người hướng dẫn |
| 1 | Chân trang | 0 m | Núi đá vôi, thác nước, mặt hồ, cá chép vàng thỉnh thoảng nhảy lên; khách nhấn vào mặt hồ thì gợn sóng và cá nhảy lên tại chỗ đó | Về tới mặt đất bình an |

Tầng 6 tới tầng 2 là phần bạn giao mình nghĩ tiếp. Thứ tự đi theo độ cao thật và theo một mạch kể: nắng → giông → trời quang sau mưa →
chiều thả diều → làng quê → mùa gặt → sông núi.

### Ý mình thêm: "cá chép hoá rồng"

Bấm "Lên đầu trang" ở chân trang: con cá chép vàng dưới hồ phóng lên, bơi ngược qua chín tầng trời cùng khách, tới banner thì hoá thành
ánh vàng nhập vào rồng, rồng bay thêm một vòng. Trang mở đầu bằng rồng, khép lại bằng cá chép. Nút này trước đây chỉ cuộn lên đầu trang.

### Thiết kế mới

**1. Bầu trời.** Một lớp vẽ nằm sau nội dung, từ mép dưới banner tới chân trang. Màu trời gắn theo vị trí từng mục nên chữ lúc nào cũng nằm trên
nền đã biết trước, đủ tương phản. Mây là ảnh khối dựng sẵn, tô màu lúc chạy: cùng một đám mây có thể trắng ban trưa, hồng lúc sớm, xám lúc
giông. Máy không vẽ được thì dùng dải màu trời bằng CSS.

**2. Chữ theo từng tầng.** Chữ thân giữ Be Vietnam Pro. Tiêu đề mỗi tầng một phông, đều đủ dấu tiếng Việt:

| Tầng | Phông tiêu đề | Lý do |
|---|---|---|
| Banner, chân trang | Noto Serif Display | Phông đã duyệt |
| Máy bay | Archivo bản rộng | Như chữ sơn trên thân máy bay |
| Chim hạc | Cormorant | Nét mảnh như cánh chim |
| Mây giông | Noto Serif Display bản hẹp, đậm | Đặc, dồn nén |
| Khinh khí cầu | Fraunces | Tròn, mềm |
| Diều sáo | Playwrite Việt Nam | Chữ viết tay học trò |
| Chim én | Newsreader | Phông báo in |
| Ruộng bậc thang | Philosopher | Cuối nét loe như lưỡi liềm |

**3. Cảm giác hạ độ cao** (thư viện Lenis 1.3.32, giấy phép MIT). Chỉ dùng với chuột; điện thoại giữ cách vuốt sẵn có. Khách lăn chuột, chạm
hoặc bấm phím giữa chừng thì trang trả quyền cuộn lại ngay.

**4. Thước độ cao.** Chín viên ngọc là chín tầng, viên lớn chạy theo chỗ đang xem. Số mét đứng dọc trong lề, chỉ hiện lúc đang lướt, không đè
lên chữ nào. Màn hẹp hơn 1.100 px không đủ lề thì bỏ thước.

**5. Ba nút liên hệ.** Trên điện thoại xếp thành hàng ngang, chạm hotline là gọi. Tự ẩn ở banner, ở chân trang, khi mở Menu và khi đè lên
khối đã có sẵn số gọi. Link Messenger và Zalo lấy từ Admin → Cấu hình website; chưa nhập thì mở trang Liên hệ.

**6. Màn diễn của rồng.** Giữ kiểu bay một vòng và dáng đứng của Vòng 9, thay đoạn tụ khí và phun lửa bằng gió làm vỡ lớp men của thanh menu.

- Đường bay trên máy tính: cất cánh bên phải, lướt ngang thanh menu sang trái, vòng xuống ở mép trái, quay mặt ra phía khách, lướt dọc đáy banner rồi
  vòng lên về dáng đứng. Khúc mình nào bay phía sau khung tranh thì bị khung che, bay phía trước thì đè lên khung.
- Mảnh men: ảnh chụp chính thanh menu trắng (đủ logo, chữ, nút) được cắt thành mảnh sứ có bề dày, mặt sau dát vàng lá. Mảnh rơi có trọng lực, có gió,
  bay trước hoặc sau mình rồng. Chữ trên thanh xanh vừa lộ ra thì loé vàng rồi dịu lại, sau đó lấp lánh kim tuyến.
- Rồng hé miệng gầm nhẹ đúng lúc quét ngang thanh menu, ngậm lại trước khi quay mặt ra.
- Khách mở bảng menu hoặc cuộn trang khi rồng đang bay thì thanh menu xanh ngay, bấm được ngay.
- Màn dọc (điện thoại, máy tính bảng dựng đứng): rồng hiện ra từ sương, lướt thanh menu từ trái sang phải, vòng xuống mép phải rồi về đứng sau khung tranh.
  Đầu và viên ngọc ở trên khung, khúc cuộn và chót đuôi ở dưới. Màn đầu tiên thấy trọn rồng, khung tranh và nút chính.

**7. Giảm chuyển động.** Khách bật chế độ này thì không quán tính, không nhún, máy bay và cá chép không chạy; nội dung và cảnh vẫn đủ.

**8. Ba chỉnh sửa theo góp ý của Đô (25/12/2026).**

- **Máy bay.** Lướt trước tiêu đề trong 2,4 giây thay vì 0,6 (điện thoại 1,9 giây); cả vòng bay 13,4 giây thay vì 8,6. Chữ BAO LONG trên thân lớn
  hơn một phần ba. Lúc lướt chậm, thân giữ gần thăng bằng và đèn chớp dịu lại để không át chữ. Gió làm chao từng chữ của tiêu đề đúng lúc máy bay
  đi ngang chữ đó. Vệt khói vẽ lại, hết nét gãy ở hai khúc cua.
- **Ánh vàng trên hồ.** Mặt hồ là 26 con sóng chồng lên nhau. Chỗ nào mặt sóng nghiêng đúng góc thì hắt nắng vào mắt, nên chớm sáng cong theo gờ
  sóng, gần thì rõ từng vệt, xa thì mịn dần. Phần nước sẫm nối dài xuống sau các cột liên kết; vị trí logo và liên kết không đổi.
- **Nhấn hoặc chạm mặt hồ.** Vòng sóng lan ra từ chỗ chạm, khoảng 0,3 giây sau cá chép phóng lên từ đúng chỗ đó rồi rơi xuống, văng nước. Nhiều nhất
  ba con cá và mười vòng sóng cùng lúc. Bấm liên kết hay bôi đen chữ thì không có cá. Rê chuột qua mặt hồ có gợn rất nhẹ (mình thêm).
- **Máy yếu.** Dưới 40 khung/giây suốt 2 giây thì hồ tự vẽ bớt nét một nấc. Bớt mà không nhanh hơn, ví dụ điện thoại đang bật tiết kiệm pin, thì trả
  lại nét cũ.

**9. Khung tranh ở banner.** Ảnh lấy từ mục Banner trong Admin nên nhóm tự đổi ảnh, tên, liên kết và thứ tự, không cần sửa mã. Khung viền vàng, bệ điều khiển
xanh navy cùng chất liệu với thanh menu. Rồng đang bay thì khung ảnh chờ, đáp xong mới tự chuyển. Tự dừng khi khách rê chuột vào, dùng bàn phím, bấm nút
dừng hoặc lướt xuống dưới. Ảnh chưa tới lượt thì chưa tải.

### Lỗi tìm thấy và đã sửa trong trang mẫu

| Lỗi | Có từ | Cách sửa |
|---|---|---|
| Chân trang của web báo cáo thường niên (`/bctn/`) mất định dạng: cao 5.150 px, trang tràn ngang tới 3.508 px | Trước vòng này | Chân trang tự mang theo CSS của nó |
| Logo dùng ảnh gốc 3508 × 2481 ở 3 chỗ, chiếm khoảng 100 MB bộ nhớ | Trước vòng này | Hai file WebP vừa cỡ hiển thị, 18 KB và 51 KB |
| Lớp trời dịch shader ngay lúc mở trang, giành máy với rồng | Vòng này | Dịch ở luồng phụ khi rồng đã cất cánh; ảnh mây đợi rồng diễn xong |
| Phông của các tầng dưới chặn trang hiện ra; Google Fonts trục trặc là trang trắng | Vòng này | Tải không chặn, bật lên khi trang đã tải xong |
| Mô hình rồng 3,7 MB chỉ bắt đầu tải sau khi mã lệnh chạy | Trước vòng này | Gọi ngay từ đầu trang, tải song song |
| WebKit (nhân của Safari) hở một ô ở góc trên trái, tiêu đề hai tầng bị mảnh | Vòng này | Đổi cách đổ bóng khinh khí cầu; mỗi độ đậm một file phông |
| Lần đầu mở trang trên một máy, lướt tới tầng mới là khựng một nhịp (15 lần, lâu nhất 255 ms) vì trình duyệt phải dịch hiệu ứng đúng lúc đó | Một phần có từ trước (6 lần, lâu nhất 127 ms) | Trang tự vẽ nháp các tầng khi rồng đã đứng yên; thác dịch ở luồng phụ; ánh trời trên thân máy bay tính sẵn thành ảnh |
| Chữ vàng trên nền trời sáng bị nhạt, mây trôi che chữ ở tầng mây giông, có vạch màu ở ranh giới hai tầng | Vòng này | Vàng đậm hơn trên nền sáng; mây tự mỏng đi quanh chữ; hai tầng kề nhau dùng chung một màu ở chỗ nối |
| Firefox ngắt dòng tiêu đề trên điện thoại khác Chrome, chữ "an," rơi xuống dòng hai | Vòng này | Bỏ chế độ tự cân dòng cho tiêu đề này; ba trình duyệt ra giống nhau |
| Số hotline lớn: vệt sáng nhảy một nhịp mỗi 7 giây, viền tối thành khối; ngăn Menu phải cuộn trên laptop | Có từ trước | Dải vàng liền mạch, bóng chữ mềm; xếp gọn lại, vừa một màn hình |
| Khung tranh: vài lượt chuyển ảnh đầu tiên hở một mảng xanh ở mép phải vì trình duyệt tự cuộn dải ảnh | Bản sửa 26/12 | Tắt việc tự cuộn của dải ảnh |
| Rồng bay lại thì thanh menu biến mất vì lớp vẽ bầu trời che lên | Bản sửa 26/12 | Lớp bầu trời chừa đúng phần thanh menu |
| Máy vẽ dưới 20 khung/giây thì cả màn diễn chạy chậm lại theo, kéo dài hơn gấp đôi | Có từ trước | Màn diễn đi theo giờ thật: máy yếu chỉ thấy ít khung hình hơn |
| Nhảy thẳng từ tầng này sang tầng khác thì chữ dưới khinh khí cầu còn nằm lệch, chạm tiêu đề tầng diều | Có từ trước | Tầng nào vừa khuất cũng được đưa về đúng chỗ |
| Tắt JavaScript thì chữ trắng nằm trên nền trắng, các mục menu chồng lên logo và nút Menu | Có từ trước | Mỗi tầng tự mang màu trời của mình; menu bớt mục theo bề ngang |
| Mở menu bằng giọng nói hoặc trình đọc màn hình lúc rồng đang bay thì bảng menu nằm sau rồng | Bản sửa 26/12 | Thanh menu luôn nổi lên trước khi được bấm |
| Card Intel chỉ vẽ được khoảng 40 khung/giây lúc vỡ men vì phải tô cả những lớp thân rồng đang khuất | Một phần có từ trước | Vẽ trước độ sâu rồi mới tô màu: nhanh hơn, hình giống hệt từng điểm ảnh |

### File

| Nhóm | File |
|---|---|
| Sửa, chỉ trang chủ | `templates/main/home.html`, `static/css/main/home-kimlong.css`, `static/js/kimlong-home.js`, `static/js/dragon/`: `engine.js`, `look.js`, `mouth.js`, `fx.js` (lớp sương), `studio.html`, `README.md` |
| Sửa, **dùng chung** | `templates/main/base.html`, `templates/blocks/header.html`, `footer.html`, `loader.html`, `static/css/tokens.css`, `static/css/kimlong.css`, `static/js/kimlong.js`, `apps/products/templatetags/localized_links.py` (thêm bộ lọc `messenger_url`) |
| App `core` | Không sửa. Ảnh hai tấm vé lấy qua `apps/products/templatetags/kimlong_images.py`, gọi lại `get_page_banner` của `core` |
| Mới, giao diện | `static/css/main/home-tranh.css` (bố cục banner, khung tranh), `home-sky.css` (nút và mây ở banner), `home-tang.css` (tầng 8 tới tầng 2), `static/css/kimlong-chan-trang.css`, `templates/blocks/lien_he_nhanh.html`, `phien_ban.html` |
| Mới, chuyển động | `static/js/sky/`: `sky.js` trời mây, `may-bay.js` và `bay.js` máy bay, `tang.js` hạc, diều, lụa, bóng, én, `roi.js` cảm giác rơi và thước, `hoa-rong.js` cá chép, `van.js` mây vàng, `luot-nhap.js` vẽ nháp trước các tầng, `tranh.js` khung tranh; `static/js/kimlong-men.js` thanh menu men rạn; `static/js/dragon/manh-vo.js` mảnh vỡ; `static/js/kimlong-thac.js` thác và hồ |
| Mới, ảnh | `static/img/sky/` (2,3 MB, tự dựng bằng mã lệnh, không dùng ảnh của người khác), `static/img/kimlong/vien-vay-men.svg`, hai file logo WebP |
| Mới, ảnh nội dung | `apps/products/seed_images/` (18 ảnh, 1,7 MB): 8 banner, 2 ảnh vé, 4 ảnh thẻ và 4 ảnh đầu trang của sản phẩm, đều cắt từ banner trên baolonginsurance.com.vn. Nạp bằng lệnh `seed_kimlong_images`, không ghi đè ảnh đã nhập trong Admin |
| Xoá | `static/js/dragon/breath.js`, `static/js/dragon/lab.html`, `static/js/kimlong-bless.js` (phun lửa, mạ vàng cũ) |
| Mới, tài liệu | `docs/PHIEN_BAN.md` |

Không đổi model, không có migration, không thêm gói Python.

### Đã kiểm tra trên trang mẫu

| Việc | Kết quả |
|---|---|
| Độ mượt khi lướt cả trang, card Intel UHD, 1477 × 826, tỉ lệ 125% | Trung bình 149 khung/giây, khung chậm nhất 36 ms (đo lại 26/12) |
| Sau khi bóp vào cột chung, cùng máy | Lướt cả trang 123 khung/giây, chậm nhất 36 ms; đo xen kẽ với bản trước thì ngang nhau (153 và 151). Đứng yên ở banner, máy bay, bồi thường, diều, chân trang: 165 |
| Mép trái và mép phải của từng phần, màn 1477 px, trên Chrome, Firefox và WebKit | Đều nằm trong khoảng 103 tới 1374 px; khinh khí cầu đung đưa nên lệch thêm tối đa 10 px |
| Máy bay lướt chậm và vệt khói mới, cùng máy | 164 khung/giây suốt vòng bay, khung chậm nhất 30 ms |
| Mặt hồ, cùng máy | Để yên 165 khung/giây; mười vòng sóng và ba con cá cùng lúc 156 đến 162 |
| Nhấn mặt hồ: chuột, chạm, chín lần liên tiếp, nhấn sát logo; bấm liên kết; bôi đen chữ | Đúng như thiết kế, không lỗi |
| Giả lập ba kiểu máy chậm: card yếu, trình duyệt khoá 30 khung/giây, máy bận việc khác | Card yếu thì hồ bớt nét và nhanh lên; hai kiểu còn lại trả về nét cũ sau khoảng 2 giây |
| Như trên, lần đầu tiên mở trang trên máy (trình duyệt trống) | Còn 4 lần khựng, lâu nhất 79 ms; bản đang chạy 6 lần, lâu nhất 127 ms. Lướt ngay lúc rồng đang bay: 7 lần, lâu nhất 85 ms; bản đang chạy 9 lần, 174 ms |
| Màn diễn mới, cùng máy | 50 khung/giây lúc vỡ men, 61 lúc bay tiếp, 157 lúc đứng yên. Bản phun lửa cũ: 59 lúc bay, 32 lúc phun. Trên card rời RTX 4050: 154 trở lên |
| Màn diễn mới, cỡ điện thoại, card Intel UHD | 58 / 69 / 157 khung/giây |
| Màn diễn trên máy chậm giả lập (8 khung/giây) | Rồng vẫn đáp sau 6,0 giây ở máy tính, 6,4 giây ở điện thoại. Trước khi sửa: 14,4 giây |
| Khung tranh | Chuột, chạm, bàn rê, nút, chấm, phím mũi tên, bấm dồn, dừng và chạy tiếp, Quay lại, không JavaScript, giảm chuyển động: đúng. Bấm thử cả 8 ảnh, ảnh nào cũng mở đúng trang |
| Admin tắt hết banner | Tiêu đề chữ tự hiện lại, menu vẫn vỡ men; máy tính, máy tính bảng, điện thoại đều đúng |
| Khách mở bảng menu, cuộn trang, hoặc bấm cho rồng bay lại | Thanh menu luôn hiện và bấm được |
| Cỡ điện thoại, giả lập máy yếu (CPU chậm 4 lần) | Trung bình 105 khung/giây, tầng nặng nhất 66 |
| Lúc rồng cất cánh, bộ nhớ đệm trống | 1,7 giây; bản đang chạy 1,6. Mạng 20 Mbit/giây: 3,0 giây; bản đang chạy 3,2 |
| Dữ liệu tải khi mở trang, tới lúc rồng đứng yên | Máy tính 5,5 MB, điện thoại 5,3 MB; trong đó mô hình rồng 3,7 MB có từ trước, ảnh các tầng trời 0,8 và 0,6 MB |
| Khách lướt ngay khi vừa mở trang | Trời hiện liền, mây hiện dần, không chớp trắng |
| Trình duyệt | Chrome, Firefox và WebKit (nhân của Safari, bản chạy trên Windows): đủ chín tầng, không lỗi. Riêng lúc hồ tự bớt nét thì không xem được trên bản WebKit này: canvas nào đổi cỡ cũng biến mất, kể cả trên trang trống |
| Cỡ màn hình | 2560, 1920, 1536, 1477, 1366, 1280, 1240, 1101, 1024, 844 (ngang), 768, 390, 320 px: không tràn ngang |
| Rồng trên màn dọc | 320 × 568, 360 × 740, 375 × 667, 390 × 844, 430 × 932, 768 × 1024, 834 × 1194, 1024 × 1366; tiếng Việt và tiếng Anh; xoay máy lúc rồng đang bay và đang đứng |
| Không có WebGL; giảm chuyển động; mở thẳng một mục; `/en/`, `/lien-he/`, `/tin-tuc/`, `/bctn/` | Hiển thị đúng |

**Chưa kiểm tra được:** điện thoại thật, Safari trên máy Apple. Có iPhone thì thử thêm: mở chân trang, xoay ngang máy, nhìn xem mặt hồ còn hiện không. Không có WebGL thì bên phải banner trống vì không có rồng (giống bản đang chạy).

**Lưu ý khi trình bày:** thư viện 3D và phông chữ đang tải từ máy chủ ngoài (jsDelivr, Google Fonts). Mở trang lần đầu trên máy hoặc mạng mới thì rồng có thể
hiện trễ vài giây; mở trước một lần là những lần sau nhanh. Muốn hết phụ thuộc thì chép các file đó vào `static/`, cần Kiệt đồng ý.

### Ghi chú về nội dung mẫu

- Ảnh bìa ba tin mới là ảnh mình dựng để có hình xem thử. Khi chạy thật, ảnh lấy từ Admin.
- Bốn sản phẩm nổi bật và hai tấm vé dùng ảnh cắt từ banner chính thức. Các sản phẩm khác vẫn dùng ảnh minh hoạ có sẵn trong dữ liệu mẫu của dự án.
- "Bảo hiểm cháy nổ bắt buộc" chưa có ảnh riêng trên trang chính thức nên đang mượn ảnh của bảo hiểm nhà tư nhân.
- Tám ảnh trong khung tranh là ảnh sản phẩm trên trang chính thức của Bảo Long, chữ trên ảnh đã in sẵn bằng tiếng Việt nên bản tiếng Anh vẫn thấy chữ Việt.

### Kết quả

**Khác với trang mẫu**

- PR 24 (BL-14) vào `develop` trong lúc chờ duyệt và thay câu "Bạn muốn bảo vệ điều gì?" ở banner bằng link "Hồ sơ năng lực". Giữ cả hai: câu hỏi về
  chỗ cũ như bản đã duyệt, link lên cạnh "Dành cho doanh nghiệp". Áng mây vàng cạnh đó dời xuống 42 px để không đè lên link.
- Banner có trong Admin nhưng chưa có ảnh thì bị bỏ qua. Trước đó khung tranh sẽ hiện trống trên máy mới cài.
- Ảnh trên Cloudinary được xin đúng cỡ khung: một banner từ 1,8 MB còn 188 KB.
- Thêm lệnh `seed_kimlong_images`, `seed_products` tự gọi ở cuối. Deploy lại không còn đổi ảnh sản phẩm nhập trong Admin về hình vẽ tạm.
- Đã bỏ bốn ảnh mây và vài luật CSS không còn dùng.

**Đã kiểm tra trên nhánh**

- `check` sạch, `makemigrations --check --dry-run` không có thay đổi, 97/97 test đạt (thêm 6 test mới).
- Cấu hình production: `check`, `collectstatic` (316 file), mở `/`, `/en/`, `/ho-so-nang-luc/`, `/bctn/` đều 200.
- Cơ sở dữ liệu trắng, chạy `migrate`, `seed_core_data`, `seed_products` hai lần: lần đầu nạp 18 ảnh, lần sau 0.
- Chrome: trang chủ ở 1920, 1477, 1280, 1101 và 390 px, tiếng Việt và tiếng Anh; đủ chín tầng ở 1477 và 390 px; sản phẩm, chi tiết sản phẩm, hồ sơ năng
  lực, liên hệ, báo cáo thường niên, ngăn Menu. Không tràn ngang, console không lỗi.
- Firefox và WebKit ở 1477 px: các tầng nằm đúng cột 7%, không tràn ngang.

**Chưa kiểm tra:** điện thoại thật và Safari thật.
