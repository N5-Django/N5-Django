# Kế hoạch: Thiết kế lại toàn bộ web Bảo Long – ngôn ngữ "Kim Long" (rồng vàng 3D)

> Trạng thái: **CHỜ DUYỆT** (chưa viết code). Người đề xuất: Nguyễn Anh Đô (AI hỗ trợ). Ngày: 11/12/2026.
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

