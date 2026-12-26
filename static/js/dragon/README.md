# Module rồng vàng Kim Long (Three.js) – vòng 10

Mở trang chủ là rồng vàng 3D tự bay một vòng ở banner. Cả màn diễn chưa tới 6 giây, không cần cuộn, khách bấm gì lúc đó cũng được:

1. Đứng dáng **"Long thăng"** bên phải khung tranh: chữ S lớn, đầu nhìn ngang về khung tranh, một tay nâng ngọc dưới cằm, một tay
   xoè móng, chót đuôi hất lên.
2. Cất cánh, **lướt ngang qua thanh menu**. Gió của rồng làm lớp men trắng của menu rạn chỉ vàng rồi vỡ dần đúng theo chỗ rồng đang bay,
   lộ ra tấm sơn mài xanh chữ vàng nằm bên dưới. Menu xanh hẳn sau khoảng 2,8 giây.
3. Vòng xuống ở mép trái, quay mặt về phía người xem, lướt dọc đáy banner rồi vòng lên mép phải, về đúng dáng nghỉ.
   Bốn chân **đạp mây theo nhịp**, vuốt xoè rồi cụp.
4. Nghỉ, thở, đầu khẽ nhìn theo con trỏ. Bấm vào rồng thì rồng bay thêm một vòng (chỉ có vệt gió và bụi vàng, menu đã xanh sẵn).

Màn dọc (điện thoại, máy tính bảng dựng đứng): rồng "hiện ra từ sương", đứng **sau** khung tranh. Vòng bay lướt thanh menu từ trái sang phải.

Không còn màn phun lửa (giảng viên góp ý 25/12/2026: chờ quá lâu).

Đầu rồng **không bao giờ chúi xuống**: hướng đầu bị chặn tối đa khoảng 8° dưới phương ngang. Đoạn bay đi xuống đặt trong
chiều sâu, tức rồng lao về phía người xem chứ không lao xuống đất.

## Nguồn gốc và ghi công

- **Ngoại hình, bộ xương, nhịp thở, studio**: module `kimlong-dragon` của giảng viên (13/12/2026), gồm `look.js`,
  `rig.js`, `idle.js`, `flight.js`, `studio.html` và mô hình.
- **Mô hình**: "Chinese Dragon", grab3d.com, giấy phép **CC0 1.0**. Bản nén meshopt do thầy tạo.
- **Nhóm N5 (BL-7) thêm**:
  - `engine.js`: dàn dựng màn diễn. `manh-vo.js`: mảnh men vỡ, vệt gió, bụi vàng. `fx.js`: làn sương của màn dọc. `mouth.js`: khuôn miệng.
  - `scripts/dragon/`: tính sẵn bộ xương, vùng màu, xương hàm, da chân sau và khớp ngón chân vào `models/dragon.glb`.
  - Trong `look.js`: chế độ bay theo vệt `frame.trail`, vóc rồng (`BULK`), gió bạt bờm, lượt vẽ độ sâu (`luotSau`), `bounds()`, `mouth()`.
  - Trong `rig.js`: xương hàm, khớp từng ngón chân sau, nhịp tay chân lúc bay (`HIND`, `ARM`).
  - Trong `idle.js`: nhịp thở khi nghỉ ở chế độ trail.

## Các file

| File | Vai trò |
|---|---|
| `engine.js` | **Đạo diễn**: renderer, camera, đo trang, chọn cỡ và chỗ đậu, dựng đường bay, đồng hồ màn diễn, giờ gió tới từng chỗ, phát sự kiện |
| `look.js` | **Ngoại hình** (hợp đồng `LOOK_API = 4`): nạp mô hình, vật liệu, dựng dáng theo `frame` mỗi khung hình |
| `mouth.js` | **Khuôn miệng**: cắt lưới theo nét môi, há 40°, dựng vòm họng, lưỡi, bốn nanh, viền môi vàng |
| `rig.js`, `idle.js` | Bộ xương (81 xương), nhịp tay chân lúc bay; nhịp thở khi nghỉ |
| `manh-vo.js` | **Mảnh men vỡ**: cắt ảnh thanh menu thành mảnh sứ có bề dày, rạn chỉ vàng, rơi, tan thành bụi vàng. Tính hết trong shader |
| `fx.js` | **Làn sương** của màn dọc. Màn ngang không dùng tới |
| `../kimlong-men.js` | Phần trang của thanh menu: chụp thanh menu trắng thành ảnh, đổi menu thật sang xanh, chữ loé vàng, kim tuyến |
| `flight.js` | Nhịp cất cánh – đáp của thầy. Chỉ `studio.html` dùng, màn diễn không dùng |
| `models/dragon.glb` | Mô hình đã tính sẵn (khoảng 3,8 MB, meshopt), `extras.kimlong.version = 4` |
| `studio.html` | Trang thử riêng của `look.js`: soi cận đầu, há miệng, gió bạt bờm, tua từng pha |

## Chạy thử

- **Qua Django**: mở trang chủ. Thêm `?kl-debug` để bật công cụ gỡ lỗi (xem cuối trang).
- **Soi riêng con rồng** (không cần Django):

  ```bash
  python -m http.server 8091 --directory static/js/dragon
  ```

  Rồi mở <http://localhost:8091/studio.html>. ES module không chạy khi mở file trực tiếp (`file://`). Three.js tải từ CDN nên máy cần
  có mạng. Trang thử tự gắn `?v=<thời điểm>` khi nạp file, nên sửa xong chỉ cần F5.

## Trang web cần có gì (engine đo các phần tử này)

| Chỗ | Ý nghĩa |
|---|---|
| `[data-dragon-hero]` | Khối banner. Rồng chỉ diễn khi banner nằm trong khung nhìn |
| `[data-dragon-stage]` > `canvas[data-dragon-canvas]` | Sân khấu WebGL phủ banner **và cả thanh menu**, nằm trên khung tranh, dưới các nút |
| `[data-dragon-khung]` | Khung tranh. Engine dựng một tấm vô hình đúng cỡ khung: đoạn rồng nào bay phía sau thì bị khung che, bay phía trước thì đè lên khung |
| `[data-dragon-perch]` | Ô chừa chỗ cho đầu rồng phía trên khung tranh. CSS chỉ hiện ô này ở màn dọc. Có ô thì rồng đứng dáng chữ S **sau** khung |
| `.kl-hero__title`, `.kl-hero__lead`, `.kl-chooser__q`, `.kl-hero__actions > *`, `.kl-chooser li` | Vật cản: bóng rồng lúc nghỉ không được đè lên **từng dòng** chữ / nút này |
| `[data-dragon-avoid]` | Vật cản thêm |
| `[data-kl-header]` | Thanh menu, chỗ lớp men vỡ |

Khung tranh lấy ảnh từ mục **Banner** trong Admin (`static/js/sky/tranh.js`, `static/css/main/home-tranh.css`). Admin chưa bật banner nào thì
trang tự hiện lại tiêu đề chữ và đoạn dẫn, engine coi tiêu đề là khung.

## Sự kiện và API

`engine.js` phát `document` → `CustomEvent('kl:dragon', { detail: { phase, … } })`:

| `phase` | Khi nào |
|---|---|
| `loading` | Đang nạp mô hình |
| `waiting` | Banner chưa nằm trong khung nhìn (mở trang giữa chừng) |
| `flight` | Bắt đầu bay. `detail.duration` = ms tới lúc đáp, `detail.men` = có làm vỡ lớp men hay không, `detail.replay` = true nếu do bấm vào rồng |
| `idle` | Đáp xong, nghỉ |
| `static` | Người xem bật giảm chuyển động: không diễn, vẽ một khung dáng nghỉ |
| `off` | Không có WebGL / lỗi nạp mô hình: sân khấu ẩn (`.is-off`) |

Ngoài ra: `kl:gio` `{ huong }` lúc gió thổi tới khung tranh (khung loé một vệt sáng cùng chiều gió), `kl:blessed` (do `kimlong-men.js` phát) khi
mảnh men cuối cùng đã tan.

Trạng thái trên `<html>`:

- `kl-show`: thanh menu đang khoác lớp men trắng, chờ rồng.
- `kl-duoi`: rồng đang bay, thanh menu nằm dưới rồng. Mở bảng menu hoặc cuộn trang thì bỏ ngay.
- `kl-blessed`: sơn mài xanh chữ vàng, giữ cả phiên ở mọi trang. Riêng trang chủ mỗi lần mở lại khoác men trắng để rồng diễn.
- `kl-men-tan`: lớp men tự tan (không có màn bay, hoặc khách cuộn trang trước khi rồng tới).

`window.kimLongDragon = { phase, state(), mouth(), replay() }`. `mouth()` → `{x, y, visible, dirX, dirY}`: toạ độ miệng rồng trên khung nhìn và hướng mõm.

`window.kimLongMen = { san(), che(), sang(), xong() }`: engine gọi lần lượt để chụp thanh menu, đổi sang xanh, làm chữ loé vàng, kết thúc.

## Hợp đồng `engine.js` ↔ `look.js` (LOOK_API = 4)

```js
export const LOOK_API = 4;
export function createDragonLook({ scene, renderer, isSmall, bulk, onReady, onError }) {
  return { build({ R, L, SEG, width, height }), pose(frame) /* → true khi đã vẽ */, mouth(outV3), bounds(box3, stride, map),
           warm(camera), motion, mesh, ready, rig, spine /* { sP, sT, sN } */, info /* { S_RUN, R_REF, meta } */ };
}
```

**Đơn vị:** 1 đơn vị thế giới = 1 px CSS ở `z = 0`. Camera nhìn theo trục −z, fov 30°. Gần người xem (`z > 0`) thì to
ra theo hệ số `m = camDist / (camDist − z)`.

Engine dùng **chế độ bay theo vệt** (`frame.trail`):

| Trường | Ý nghĩa |
|---|---|
| `frame.n` | Số đoạn thân (150) |
| `frame.scale` | Px trên một đơn vị mô hình, tức cỡ rồng |
| `trail.P`, `trail.D` | `Float64Array(3·(n+1))`: tâm thân từ chót đuôi tới cổ, và hướng **lưng** tại từng điểm. Engine lấy mẫu sẵn trên đường bay 3D |
| `trail.air` | Mức đang bay, 0 → 1. 0 là nghỉ: `idle.js` thở, `look.js` bớt sóng thân |
| `trail.wave`, `trail.lambda`, `trail.phase` | Sóng thân chạy từ cổ về đuôi: biên độ theo bán kính thân, bước sóng theo chiều dài thân, pha (rad) |
| `trail.gait` | Nhịp tay chân: `on` (mức đạp 0 → 1), `ph` (số chu kỳ đã qua), `split` (lệch pha hai chân sau), `arm` (lệch pha tay trước) |
| `trail.stance` | Tư thế bốn chân lúc nghỉ (quaternion của từng khớp, xem `STANCE` trong `engine.js`) |
| `trail.gaze`, `trail.gazeW`, `trail.neck` | Hướng nhìn mong muốn của đầu, trọng số, và phần thân được bẻ theo hướng nhìn |
| `trail.lift` | Độ ngẩng thêm của đầu |
| `trail.stretch`, `trail.warp` | Thân dài hơn mô hình gốc bao nhiêu lần, và giãn nhiều ít ở từng đoạn (`LONG` trong `engine.js`) |
| `frame.mouth.open` | 0 → 1. Chỉ hé tới 0,6 lúc quét ngang thanh menu, ngậm lại trước khi quay mặt ra phía người xem |
| `frame.fx.wind` | 0 → 1: bờm và râu bạt gió |
| `frame.time`, `dt`, `speed`, `reduceMotion`, `seek` | Đồng hồ và cờ |

Mọi thứ là **hàm của thời gian**: cùng một giây thì luôn ra cùng một dáng. Nhờ vậy `seek()` tua được tới bất kỳ khung nào.

`look.js` vẫn giữ hai chế độ của thầy: bay tự do (`frame.P`) và đậu / bay ngắn (`frame.perch`, dùng `flight.js`).

## Bộ xương và mô hình

| Chỉ số | Xương |
|---|---|
| 0 – 51 | Cột sống, 51 là đầu |
| 52 – 63 | Bốn chân, mỗi chân ba khớp: tay chống, tay cầm ngọc, chân sau trái, chân sau phải |
| 64 – 69 | Ngón của tay chống |
| 70 | Hàm dưới (`Jaw`) |
| 71 – 75, 76 – 80 | Năm ngón của từng chân sau |

Trọng số da nằm sẵn trong `models/dragon.glb`, không tính lúc mở trang. Muốn đổi thì sửa script rồi tính lại (chạy tay,
không chạy trên web):

- `scripts/dragon/bake-dragon.mjs`: chương trình chính, cách chạy ghi ở đầu file. Công cụ đặt ngoài dự án.
- `scripts/dragon/jaw.mjs`: chọn da của hàm dưới.
- `scripts/dragon/legs.mjs`: chia lại da hai chân sau (thân → đùi → ống chân → bàn chân → từng ngón).

Tính lại xong phải tăng `MODEL_VERSION` trong `look.js`. Đổi số hay thứ tự xương thì sửa cả `rig.js`.

## Toán quỹ đạo (tóm tắt, chi tiết ở đầu `engine.js`)

- **Đường bay**: spline Catmull–Rom hướng tâm (α = 0,5) qua các mốc tính từ khung banner, thanh menu và khung tranh đo thật. Các
  điểm được lấy mẫu lại đều mỗi 2 px chiều dài cung. Mốc nào quá gần mốc kế tiếp thì bỏ, tránh gấp khúc.
- **Hướng lưng**: khung truyền song song dọc đường bay (không xoắn), kéo nhẹ về "lưng hướng lên, hơi quay ra người xem".
  Trong vòng bay có cộng độ nghiêng vào tâm khúc lượn theo độ cong (`BANK`).
- **Thân đi đúng trên vệt của đầu**, như đoàn múa rồng chạy theo ngọc. Lúc nghỉ, thân nằm trên chính đoạn cuối đường bay
  nên về dáng không bị "nhảy".
- **Tốc độ**: tăng dần (tích phân smoothstep), rồi đều, rồi chậm dần về 0 đúng lúc đáp. Vận tốc liên tục.
- **Giờ gió**: `gioMenu()` tìm đoạn đường bay lướt dọc thanh menu rồi cho biết giây nào gió tới từng hoành độ. Mảnh men, chữ loé vàng và
  vệt sáng trên khung tranh đều chạy theo con số này nên luôn khớp với chỗ rồng đang bay, ở mọi cỡ màn hình.
- **Tay chân**: mỗi khớp đi theo đường cong tuần hoàn qua 8 mốc (`HIND`, `ARM` trong `rig.js`). Đạp mạnh lúc cất cánh và
  khi hông đang bốc lên, thả trôi khi lao xuống.
- **Sóng thân**: lưng–bụng cộng hai sườn với tần số một nửa. Đây là hai sóng của rắn bay *Chrysopelea*
  ([Yeaton và cs., Nature Physics 2020](https://www.nature.com/articles/s41567-020-0935-4)). Đường cong uốn kiểu
  serpenoid ([Hirose](https://www.jstage.jst.go.jp/article/sicetr1965/10/4/10_4_513/_article)).
- **Cỡ rồng và chỗ đậu**: lớn nhất có thể mà bóng rồng không đè khung tranh, chữ, nút, mép phải thẳng mép phải của banner. Sau đó kiểm
  lại bằng hộp bao của lưới thật (`look.bounds`): lệch thì dịch, vẫn chạm thì thu nhỏ 5%.

## Những điều nên giữ khi nâng cấp

1. Giữ tên xuất và chữ ký hàm ở trên. Đổi hợp đồng thì tăng `LOOK_API` (engine kiểm tra giá trị này).
2. **Hiệu năng**: không tạo `new` vector / ma trận / geometry trong `pose()`. Mô hình nên dưới 300 nghìn tam giác, texture
   tối đa 2048 px. Việc nặng (chia da, tính trục thân) để trong script tính sẵn, không để lúc mở trang. Lúc nghỉ rồng chỉ vẽ 15 lần/giây,
   30 khi đang đổi chân (`STIR` trong `engine.js`) hoặc trên điện thoại, cùng nhịp `kimLongBeat()` với các hoạt ảnh trang trí của trang.
3. **Lượt vẽ độ sâu** (`luotSau` trong `look.js`, chỉ trên máy tính): thân rồng tự che nhau rất nhiều, vẽ trước độ sâu thì card đồ hoạ khỏi
   tô những lớp khuất. Nhanh hơn khoảng 1,5 lần trên card Intel tích hợp mà hình giống hệt. Thêm hiệu ứng làm đổi vị trí đỉnh thì phải nằm trong
   `onBeforeCompile` của vật liệu thân, vì lượt này dùng lại đúng đoạn đó.
4. **Nền trong suốt**: canvas đè lên trang ngà, không đặt `scene.background`.
5. **Đầu không chúi xuống** (yêu cầu của thầy): giữ chặn góc đầu trong `onTrail()` của `look.js` (`HEAD_DIP`).
6. **Ít răng, không dữ; không phun lửa; cả màn diễn dưới 6 giây** (yêu cầu của thầy và của chủ đề bảo hiểm). Màn diễn đi theo giờ thật
   (`loop()` trong `engine.js`): máy yếu thì ít khung hình hơn, thời lượng không đổi.
7. **Không thêm thư viện** ngoài Three.js 0.170 (importmap `three`, `three/addons/`).
8. Mỗi file của rồng có `?v=` riêng trong importmap của `templates/main/home.html`: sửa file nào thì tăng số của file đó.
   Đổi model thì tăng `MODEL_VERSION` trong `look.js`.

## Gỡ lỗi (`?kl-debug`)

`window.__klDbg` (engine):

- `info()`: cỡ `k`, thời lượng `T`, lúc đáp `land`, khung tranh `khung`, khoảng đứng ở màn dọc `zone`.
- `seek(giây)`: dừng đồng hồ và vẽ đúng khung đó. `play()` / `pause()` để chạy tiếp hoặc dừng.
- `begin()`: bắt đầu dù banner chưa được báo là trong khung nhìn. `restart()`: diễn lại từ đầu. `replay()`: bay thêm một vòng.
- `track(dt)`: vệt đầu rồng trên màn hình. `fitTrace`: các lần thử cỡ / chỗ đậu. `gioMenu()`: giờ gió dọc thanh menu.
- `setRest(v)`: chỉnh dáng nghỉ trực tiếp. `restPts()`: các điểm của dáng nghỉ. `setLong(o)`: chỉnh độ dài từng đoạn thân.
- `quality`, `slowMs`: mức chất lượng đang dùng và nhịp khung hình trung bình (ms). Máy vẽ chậm thì `quality` xuống 0,78 rồi 0,62: canvas
  giữ nguyên cỡ, engine chỉ vẽ vào góc dưới bên trái rồi phóng lên bằng CSS. Đừng đổi cỡ canvas giữa màn diễn: có bản WebKit không hiện
  lại canvas đã đổi cỡ.
- `relayout()`, `render()`. Hằng số `POSE`, `STANCE`, `SHOW`, `REST`, `FLY`, `RISE`, `GAP`, `MIST`. Đối tượng `frame`, `trail`, `look`, `fx`,
  `men` (mảnh vỡ), `tamChe` (tấm che của khung tranh), `scene`, `camera`, `renderer`.

`window.__klTranh` (khung tranh): `toi(i)` lướt tới ảnh thứ i, `pos` vị trí đang vẽ, `dich` ảnh đích, `N` số ảnh.

Muốn xem lại màn mở đầu (menu trắng rồi vỡ): cuộn về đầu trang chủ rồi nhấn F5. Đang ở giữa trang mà tải lại thì menu tự đổi sang xanh, không vỡ.

Không có `?kl-debug` thì chỉ có ba biến toàn cục: `window.kimLongDragon`, `window.kimLongMen` và `window.kimLongBeat` (nhịp 30 lần/giây dùng chung, ở `../kimlong.js`).
