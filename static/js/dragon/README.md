# Module rồng vàng Kim Long (Three.js) – vòng 8c

Mở trang chủ là rồng vàng 3D tự diễn một lần ở banner (khoảng 11 giây, không cần cuộn):

1. Nghỉ ở dáng **"Long thăng"** bên cột phải: chữ S lớn, đầu nhìn về tiêu đề, móng trước giữ ngọc.
2. Bay **một vòng quanh banner**: lướt trên tiêu đề sang trái, vòng xuống ở mép trái, quay mặt về phía người xem,
   lướt dọc đáy banner rồi vòng lên mép phải, về đúng dáng nghỉ.
3. **Tụ khí**: sóng sáng và quả cầu năng lượng chạy dọc thân lên miệng, đầu ngoảnh về tiêu đề.
4. **Há miệng phun**: `kimlong-bless.js` mạ vàng thanh điều hướng và **dát vàng tiêu đề**. Một mép sáng quét từ phía rồng,
   chữ navy hoá vàng ròng và giữ nguyên.
5. Nghỉ, thở. Bấm vào rồng thì rồng tụ khí và phun lại.

Đầu rồng **không bao giờ chúi xuống**: hướng đầu bị chặn tối đa khoảng 8° dưới phương ngang. Đoạn bay đi xuống đặt trong
chiều sâu, tức rồng lao về phía người xem chứ không lao xuống đất.

## Nguồn gốc và ghi công

- **Ngoại hình, bộ xương, nhịp thở, studio**: module `kimlong-dragon` của giảng viên (13/12/2026), gồm `look.js`,
  `rig.js`, `idle.js`, `flight.js`, `studio.html` và mô hình.
- **Mô hình**: "Chinese Dragon", grab3d.com, giấy phép **CC0 1.0**. Bản nén meshopt do thầy tạo.
- **Nhóm N5 (BL-7) thêm**:
  - `engine.js`: dàn dựng màn diễn.
  - `scripts/dragon/bake-dragon.mjs` và `jaw.mjs`: tính sẵn bộ xương, vùng màu, xương hàm vào `models/dragon.glb`.
  - Trong `look.js`: há miệng, tụ khí, chế độ bay theo vệt `frame.trail`, `bounds()`, `mouth()`.
  - Trong `idle.js`: nhịp thở khi nghỉ ở chế độ trail.

## Các file

| File | Vai trò |
|---|---|
| `engine.js` | **Đạo diễn**: renderer, camera, đo trang, chọn cỡ và chỗ đậu, dựng đường bay, đồng hồ màn diễn, tụ khí, phát sự kiện |
| `look.js` | **Ngoại hình** (hợp đồng `LOOK_API = 3`): nạp mô hình, vật liệu, dựng dáng theo `frame` mỗi khung hình |
| `rig.js`, `idle.js` | Bộ xương (71 xương và xương hàm) và nhịp thở / gợn thân khi nghỉ |
| `flight.js` | Nhịp cất cánh – đáp của thầy. Chỉ `studio.html` dùng, màn diễn không dùng |
| `models/dragon.glb` | Mô hình đã tính sẵn (khoảng 3,8 MB, meshopt) |
| `studio.html` | Soi cận đầu, há miệng, tụ năng lượng, tua từng pha (chỉ dùng `look.js`) |
| `lab.html` | Dựng lại banner trang chủ bằng đúng CSS/JS của website để xem trọn màn diễn mà không cần Django |
| `../kimlong-bless.js` | Ánh vàng: mạ vàng navbar, dát vàng tiêu đề (nghe sự kiện của engine) |

## Chạy thử

- **Qua Django**: mở trang chủ. Thêm `?kl-debug` để bật công cụ gỡ lỗi (xem cuối trang).
- **Không cần Django** (`lab.html` dùng `../../css` và `../kimlong*.js` nên phải phục vụ từ thư mục `static/`):

  ```bash
  cd static
  python -m http.server 8080
  ```

  Rồi mở <http://localhost:8080/js/dragon/lab.html?kl-debug> và <http://localhost:8080/js/dragon/studio.html>.

  ES module không chạy khi mở file trực tiếp (`file://`). Three.js, GSAP và font tải từ CDN nên máy cần có mạng. Hai trang
  thử tự gắn `?v=<thời điểm>` khi nạp file, nên sửa xong chỉ cần F5.

## Trang web cần có gì (engine đo các phần tử này)

| Chỗ | Ý nghĩa |
|---|---|
| `[data-dragon-hero]` | Khối banner. Rồng chỉ diễn khi banner nằm trong khung nhìn |
| `[data-dragon-stage]` > `canvas[data-dragon-canvas]` | Sân khấu WebGL phủ banner, nằm dưới chữ |
| `[data-dragon-perch]` | Ô đậu phía trên tiêu đề. CSS chỉ hiện ô này ở màn ≤ 900 px. Có ô thì rồng nghỉ dáng "Bàn long" trong ô |
| `.kl-hero__title` (`.kl-split-word`), `.kl-hero__lead`, `.kl-chooser__q`, `.kl-hero__actions > *`, `.kl-chooser li` | Vật cản: bóng rồng lúc nghỉ không được đè lên **từng dòng** chữ / nút này. Các mốc của vòng bay cũng tính theo khung chữ |
| `[data-dragon-avoid]` | Vật cản thêm (vd. cụm nút gọi/Zalo nổi `.kl-quick`) |
| `[data-kl-quick-clear]` | (kimlong.js) Nút gọi/Zalo nổi mờ đi khi đè lên nút bấm trong vùng này, cuộn qua là hiện lại |

## Sự kiện và API

`engine.js` phát `document` → `CustomEvent('kl:dragon', { detail: { phase, … } })`:

| `phase` | Khi nào |
|---|---|
| `waiting` | Banner chưa nằm trong khung nhìn (mở trang giữa chừng) |
| `flight` | Bắt đầu màn diễn (`detail.duration` = ms tới lúc đáp) |
| `charge` | Đáp xong, bắt đầu tụ khí (`detail.replay` = true nếu do bấm vào rồng) |
| `breath` | Há miệng phun (`detail.duration` = ms phun). `kimlong-bless.js` chạy hiệu ứng ánh vàng |
| `idle` | Phun xong, nghỉ |
| `static` | Người xem bật giảm chuyển động: không diễn, vẽ một khung dáng nghỉ |
| `off` | Không có WebGL / lỗi nạp mô hình: sân khấu ẩn (`.is-off`) |

`kimlong-bless.js` phát `kl:blessed` khi đã mạ vàng xong. Hai mốc giữ trạng thái:
`html.kl-blessed` (navbar vàng cả phiên, mọi trang) và `.kl-hero__title.is-blessed` (tiêu đề vàng).

`window.kimLongDragon = { phase, state(), mouth(), replay() }`. `mouth()` trả về `{x, y, visible, dirX, dirY}`
(toạ độ viewport của miệng rồng và hướng mõm trên màn hình). Luồng kim tuyến bay ra từ đây.

## Hợp đồng `engine.js` ↔ `look.js` (LOOK_API = 3)

```js
export const LOOK_API = 3;
export function createDragonLook({ scene, renderer, isSmall, onReady, onError }) {
  return { build({ R, L, SEG, width, height }), pose(frame) /* → true khi đã vẽ */, mouth(outV3), bounds(box3, stride, map),
           warm(camera), motion, mesh, ready, spine /* { sP, sT, sN } */, info /* { S_RUN, R_REF, meta } */ };
}
```

**Đơn vị:** 1 đơn vị thế giới = 1 px CSS ở `z = 0`. Camera nhìn theo trục −z, fov 30°. Gần người xem (`z > 0`) thì to
ra theo hệ số `m = camDist / (camDist − z)`.

Engine dùng **chế độ bay theo vệt** (`frame.trail`):

| Trường | Ý nghĩa |
|---|---|
| `frame.n` | Số đoạn thân (150) |
| `frame.scale` | Px trên một đơn vị mô hình, tức cỡ rồng |
| `frame.trail.P`, `frame.trail.D` | `Float64Array(3·(n+1))`: tâm thân từ chót đuôi tới cổ, và hướng **lưng** tại từng điểm. Engine lấy mẫu sẵn trên đường bay 3D |
| `trail.air` | Mức đang bay, 0 → 1. 0 là nghỉ: `idle.js` thở, `look.js` bớt sóng thân |
| `trail.wave`, `trail.lambda`, `trail.phase` | Sóng thân chạy từ cổ về đuôi: biên độ theo bán kính thân, bước sóng theo chiều dài thân, pha (rad) |
| `trail.gaze`, `trail.gazeW` | Hướng nhìn mong muốn của đầu và trọng số (đầu ngoảnh về tiêu đề lúc tụ khí) |
| `trail.lift` | Độ ngẩng thêm của đầu |
| `trail.stretch` | Thân dài hơn mô hình gốc bao nhiêu lần (1,2: đốt giãn đều, dáng thon) |
| `frame.mouth` | `{ open, glow, orb }`, mỗi trường 0 → 1 |
| `frame.charge` | `{ level, pos (0 đuôi → 1 gáy), aura, stream, ball }`, mỗi trường 0 → 1 |
| `frame.time`, `dt`, `speed`, `reduceMotion`, `seek` | Đồng hồ và cờ |

`look.js` vẫn giữ hai chế độ của thầy: bay tự do (`frame.P`) và đậu / bay ngắn (`frame.perch`, dùng `flight.js`).

## Toán quỹ đạo (tóm tắt – chi tiết ở đầu `engine.js`)

- **Đường bay**: spline Catmull–Rom hướng tâm (α = 0,5) qua các mốc tính từ khung banner và từng dòng chữ đo thật. Các
  điểm được lấy mẫu lại đều mỗi 2 px chiều dài cung. Mốc nào quá gần mốc kế tiếp thì bỏ, tránh gấp khúc.
- **Hướng lưng**: khung truyền song song dọc đường bay (không xoắn), kéo nhẹ về "lưng hướng lên, hơi quay ra người xem".
  Trong vòng bay có cộng độ nghiêng vào tâm khúc lượn theo độ cong (`BANK`).
- **Thân đi đúng trên vệt của đầu**, như đoàn múa rồng chạy theo ngọc. Lúc nghỉ, thân nằm trên chính đoạn cuối đường bay
  nên về dáng không bị "nhảy".
- **Tốc độ**: tăng dần (tích phân smoothstep), rồi đều, rồi chậm dần về 0 đúng lúc đáp. Vận tốc liên tục.
- **Sóng thân**: lưng–bụng cộng hai sườn với tần số một nửa. Đây là hai sóng của rắn bay *Chrysopelea*
  ([Yeaton và cs., Nature Physics 2020](https://www.nature.com/articles/s41567-020-0935-4)). Đường cong uốn kiểu
  serpenoid ([Hirose](https://www.jstage.jst.go.jp/article/sicetr1965/10/4/10_4_513/_article)).
- **Cỡ rồng và chỗ đậu**: lớn nhất có thể mà bóng rồng không đè chữ, sát mép phải. Sau đó kiểm lại bằng hộp bao của lưới
  thật (`look.bounds`): lệch thì dịch, vẫn chạm thì thu nhỏ 5%.

## Những điều nên giữ khi nâng cấp

1. Giữ tên xuất và chữ ký hàm ở trên. Đổi hợp đồng thì tăng `LOOK_API` (engine kiểm tra giá trị này).
2. **Hiệu năng**: không tạo `new` vector / ma trận / geometry trong `pose()`. Mô hình nên dưới 300 nghìn tam giác, texture
   tối đa 2048 px.
3. **Nền trong suốt**: canvas đè lên trang ngà, không đặt `scene.background`.
4. **Đầu không chúi xuống** (yêu cầu của thầy): giữ chặn góc đầu trong `onTrail()` của `look.js` (`HEAD_DIP`).
5. **Không thêm thư viện** ngoài Three.js 0.170 (importmap `three`, `three/addons/`).
6. Đổi `look.js` / `engine.js` thì tăng `?v=` trong `templates/main/home.html`. Đổi model thì tăng `MODEL_VERSION` trong
   `look.js`. `idle.js` / `rig.js` được nhập không kèm `?v=`; WhiteNoise chỉ cho trình duyệt giữ 60 giây.

## Gỡ lỗi (`?kl-debug`)

`window.__klDbg` (engine):

- `info()`: cỡ `k`, thời lượng `T`, lúc đáp `land`, tổng `total`, ô đậu.
- `seek(giây)`: dừng đồng hồ và vẽ đúng khung đó. `play()` / `pause()` để chạy tiếp hoặc dừng.
- `begin()`: bắt đầu dù banner chưa được báo là trong khung nhìn. `restart()`: diễn lại từ đầu. `replay()`: tụ khí và phun lại.
- `track(dt)`: vệt đầu rồng trên màn hình. `fitTrace`: các lần thử cỡ / chỗ đậu.
- `setRest('tall' | 'wide', v)`: chỉnh dáng nghỉ trực tiếp. `restPts()`: các điểm của dáng nghỉ.
- `relayout()`, `render()`. Hằng số `POSE`, `SHOW`, `REST`, `FLY`, `RITE`. Đối tượng `frame`, `trail`, `look`, `scene`, `camera`, `renderer`.

`window.__klBless` (ánh vàng):

- `slow`: hệ số thời gian màn phun (0,1 = chậm 10 lần, 0 = dừng hình).
- `stream(ms)`: phun lại ngay.
- `reset()`: trả tiêu đề về navy.
- `blessAll()`: mạ vàng ngay.

Không có `?kl-debug` thì không có biến toàn cục nào ngoài `window.kimLongDragon`.
