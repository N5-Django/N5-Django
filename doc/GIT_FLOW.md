# Git Flow – Đồ án Website Bảo Long

Đồ án Django nâng cao – Website Tổng công ty Cổ phần Bảo hiểm Bảo Long.
Cơ sở chia nhánh: file đặc tả `Dac_ta_chuc_nang_website_Bao_Long.docx` (12 app Django ở mục 3.2).

---

## 1. Tổng quan luồng

```
main  ←  develop  ←  feature/<module>  ←  <module>-<issue>-<mô-tả>
 ▲          ▲              ▲                       ▲
 │          │              │                       └─ nhánh con: 1 issue = 1 nhánh
 │          │              └─ nhánh chính của module (7 nhánh)
 │          └─ nhánh tích hợp
 └─ bản ổn định (demo / nộp bài)
```

```mermaid
gitGraph
    commit id: "init"
    branch develop
    checkout develop
    branch feature/products
    checkout feature/products
    branch products-12-category-model
    commit id: "feat: model"
    checkout feature/products
    merge products-12-category-model
    checkout develop
    merge feature/products
    checkout main
    merge develop tag: "v1.0"
```

**Các bước:**

1. Trưởng nhóm tạo **Issue** và giao cho một người.
2. Người nhận tách **nhánh con** từ nhánh chính của module.
3. Làm xong → mở **PR từ nhánh con vào nhánh chính** của module.
4. Module hoàn thành → PR `feature/<module>` vào `develop`.
5. `develop` đã test ổn định → PR `develop` vào `main`.

---

## 2. Cấu trúc nhánh

### 2.1. Hai nhánh dài hạn

| Nhánh | Vai trò | Ai được merge |
|---|---|---|
| `main` | Bản ổn định, dùng để demo và nộp bài | Trưởng nhóm, qua PR từ `develop` |
| `develop` | Nhánh tích hợp các module | Trưởng nhóm, qua PR từ `feature/*` |

Không commit trực tiếp vào `main` và `develop`.

### 2.2. Bảy nhánh chính theo module (tách từ `develop`)

| Nhánh | App / Model | Mã chức năng (đặc tả) |
|---|---|---|
| `feature/core-common` | SiteSetting, Menu, Banner, PageBanner, CTABlock, FooterLink, SocialLink, FAQ, MediaFile, đa ngôn ngữ, phân quyền | A, B.1 |
| `feature/pages-about` | StaticPage, CoreValue, HistoryMilestone, Leader, Department, Award | C, D |
| `feature/products` | ProductCategory, Product, ProductTab, ProductFAQ, ProductDocument, ProductAnnouncement | E, B.2, B.3 |
| `feature/news-investors` | NewsCategory, Article, InvestorDocType, InvestorDocument | F, K |
| `feature/claims-contact` | ClaimType, ClaimDocument, ClaimRequest, Department, ContactRequest, Policy | G, L |
| `feature/careers-network` | Region, Job, AgentPageSection, AgentApplication, Country, Province, Ward, Branch | H, I, J |
| `feature/lookup` | Certificate, Contract, Payment (tùy chọn, mô phỏng cổng tra cứu) | O |

**Ghi chú**

- Làm `feature/core-common` trước vì các app khác phụ thuộc vào nó (đa ngôn ngữ, media, FAQ dùng chung, phân quyền).
- `careers-network` dùng chung dữ liệu Tỉnh/Thành – Quận/Huyện cho form đăng ký đại lý và tìm điểm giao dịch, nên gộp một nhánh để tránh trùng model và xung đột migration.
- Nhóm 3–4 người có thể gộp còn 4 nhánh: `core-common`, `pages-about + news-investors`, `products`, `claims-contact + careers-network (+ lookup)`.
- Nếu không mô phỏng cổng tra cứu (mục 2.15 đặc tả) thì bỏ `feature/lookup`.

### 2.3. Nhánh con (theo issue)

Git không cho tồn tại cùng lúc `feature/products` và `feature/products/12-xxx`, vì nhánh trước chiếm mất "thư mục" của nhánh sau. Vì vậy nhánh con **không đặt dưới tiền tố `feature/`**.

Quy ước đặt tên:

```
<module>-<số issue>-<mô-tả-ngắn-không-dấu>
```

Ví dụ:

```
products-12-category-model
products-13-product-admin-inline
pages-about-5-leader-admin
```

---

## 3. Thiết lập ban đầu (làm một lần)

```bash
# 1. Nhánh dài hạn
git checkout -b main            # nếu chưa có
git checkout -b develop main

# 2. Bảy nhánh module từ develop
for b in core-common pages-about products news-investors claims-contact careers-network lookup; do
  git branch feature/$b develop
done

# 3. Đẩy lên remote
git push -u origin main develop
for b in core-common pages-about products news-investors claims-contact careers-network lookup; do
  git push -u origin feature/$b
done
```

Trên GitHub: đặt `develop` làm **nhánh mặc định** và bật bảo vệ nhánh (Settings → Branches) cho `main` và `develop` (bắt buộc PR, ít nhất 1 review).

---

## 4. Quy trình làm một việc

```bash
# Bắt đầu issue #12
git checkout feature/products
git pull origin feature/products
git checkout -b products-12-category-model

# Làm việc, commit
git add .
git commit -m "feat(products): model ProductCategory dạng cây"

# Cập nhật nhánh chính về trước khi mở PR
git pull origin feature/products      # xử lý xung đột nếu có

# Đẩy lên và mở PR vào feature/products
git push -u origin products-12-category-model
```

---

## 5. Quy ước commit

Dạng `loại(module): mô tả ngắn`.

| Loại | Dùng cho |
|---|---|
| `feat` | Thêm tính năng |
| `fix` | Sửa lỗi |
| `docs` | Tài liệu |
| `refactor` | Sửa cấu trúc code, không đổi hành vi |
| `chore` | Việc vặt (cấu hình, dependency) |

Ví dụ: `feat(pages-about): thêm Admin quản lý Leader`.

---

## 6. Viết Issue (giao việc)

### 6.1. Quy tắc

- Mỗi issue là một việc nhỏ, làm xong trong 1–2 ngày. Việc lớn thì tách ra (không viết "Làm module sản phẩm", mà tách thành "Model ProductCategory dạng cây", "Admin Product có inline Tab/FAQ/Tài liệu"...).
- Tiêu đề: `[module] Mô tả ngắn (mã chức năng)`, ví dụ `[products] Model ProductCategory dạng cây (E.1, E.3)`.
- Luôn ghi **mã chức năng trong đặc tả**.
- Gán đúng 1 người nhận và 1 label module.
- Tiêu chí hoàn thành phải kiểm tra được.

### 6.2. Mẫu Issue tính năng

Lưu vào `.github/ISSUE_TEMPLATE/feature.md`:

```markdown
---
name: Tính năng
about: Giao một chức năng theo đặc tả
title: "[module] "
labels: enhancement
---

## Việc cần làm
<1–2 câu mô tả>

## Mã chức năng (đặc tả)
E.1, E.3

## Nhánh chính: `feature/products`
## Người nhận: @ten

## Checklist
- [ ] Model + migration
- [ ] Đăng ký Django Admin
- [ ] Hỗ trợ song ngữ VN/EN

## Xong khi
- [ ] Thêm/sửa/xóa được trong Admin
- [ ] `manage.py check` và `makemigrations --check` không lỗi

## Phụ thuộc (nếu có)
Phụ thuộc: #3
```

### 6.3. Mẫu Issue lỗi

Lưu vào `.github/ISSUE_TEMPLATE/bug.md`:

```markdown
---
name: Lỗi
about: Báo lỗi
title: "[bug] "
labels: bug
---

## Mô tả lỗi
<Chuyện gì xảy ra, so với kỳ vọng.>

## Cách tái hiện
1. Vào Admin > Sản phẩm > Thêm mới
2. ...
3. Bấm Lưu

## Thực tế / Mong đợi
- Thực tế: lỗi 500, IntegrityError: slug
- Mong đợi: tự sinh slug không trùng

## Môi trường
Python x.x, Django x.x, DB: SQLite/PostgreSQL

## Ảnh / log
<dán ảnh hoặc traceback>
```

---

## 7. Viết Pull Request (nộp việc)

### 7.1. Quy tắc

- **Base branch là nhánh chính của module** (ví dụ `feature/products`), không phải `main` hay `develop`.
- Tiêu đề theo quy ước commit, ví dụ `feat(products): model ProductCategory dạng cây`.
- Mỗi PR chỉ làm **một issue**, nhỏ (dưới khoảng 400 dòng thay đổi).
- Ghi `Closes #12` trong mô tả.
- Trước khi mở PR: pull nhánh chính về, xử lý xung đột, chạy lại migration.
- Tự review diff trước khi gửi, xóa code và `print` thừa.

### 7.2. Mẫu PR

Lưu vào `.github/PULL_REQUEST_TEMPLATE.md`:

```markdown
Closes #

## Đã làm
-
-

## Cách kiểm tra
1.

## Ảnh chụp (nếu có giao diện)

## Checklist
- [ ] Base là nhánh chính của module (không phải main/develop)
- [ ] Đã pull nhánh chính về và không còn xung đột
- [ ] Migration mới, không sửa migration cũ đã merge
- [ ] `manage.py check` pass
- [ ] Model đã đăng ký Admin, có `__str__`, `verbose_name` tiếng Việt
- [ ] Trường hiển thị cho người dùng hỗ trợ song ngữ VN/EN
- [ ] Không commit .env, db.sqlite3, media/, SECRET_KEY

## Lưu ý cho người review
<Chỗ cần soi kỹ, quyết định thiết kế đáng bàn.>
```

---

## 8. Review và merge

### 8.1. Ai duyệt

| PR | Người duyệt |
|---|---|
| Nhánh con → `feature/<module>` | Người giữ nhánh module đó (hoặc trưởng nhóm) |
| `feature/<module>` → `develop` | Trưởng nhóm, có ít nhất 1 người khác xem qua |
| `develop` → `main` | Trưởng nhóm, sau khi test toàn bộ |

### 8.2. Người duyệt kiểm tra theo thứ tự

1. PR có đúng một issue và đúng base branch không.
2. Migration có xung đột hoặc lệch với app khác không.
3. Chạy thử Admin: thêm/sửa/xóa được không.
4. Có lộ file nhạy cảm (`.env`, `db.sqlite3`, `SECRET_KEY`) không.
5. Đã đạt các mục "Xong khi" của issue chưa.

Dùng "Request changes" khi có lỗi chặn merge, "Approve" khi chỉ còn góp ý nhỏ.

### 8.3. Cách merge

- Dùng **Squash and merge** để mỗi issue là một commit gọn trên nhánh chính.
- `Closes #12` chỉ tự đóng issue khi PR merge vào **nhánh mặc định** của repo. Vì PR vào `feature/*`, hãy đặt `develop` làm nhánh mặc định hoặc đóng issue thủ công.
- Sau khi merge, xóa nhánh con.

---

## 9. Lưu ý riêng cho Django

- Mỗi người chỉ sửa trong app của mình; cần đụng app khác thì báo nhóm trước.
- Trước khi chạy `makemigrations`, luôn pull nhánh chính của module về.
- Không sửa migration cũ đã merge; muốn đổi thì tạo migration mới.
- Nếu hai người cùng tạo migration trùng số, người merge sau chạy `python manage.py makemigrations --merge` rồi commit riêng.
- Không commit `db.sqlite3`, `media/`, `.env`; dùng fixture (`dumpdata` / `loaddata`) cho dữ liệu mẫu.
- `.gitignore` tối thiểu: `venv/`, `__pycache__/`, `*.pyc`, `db.sqlite3`, `media/`, `staticfiles/`, `.env`, `.idea/`, `.vscode/`.

---

## 10. Phát hành

```bash
# Khi develop đã ổn định: mở PR develop → main, merge xong thì gắn tag
git checkout main
git pull origin main
git tag -a v1.0 -m "Bản nộp đồ án"
git push origin v1.0
```

---

## Phụ lục. Prompt nhờ AI tạo sẵn nhánh và file mẫu

```
Bạn là trợ lý DevOps/Git. Hãy thiết lập cấu trúc nhánh git và các file quy ước cho đồ án Django
"Website Tổng công ty Cổ phần Bảo hiểm Bảo Long" trong repo hiện tại.

BƯỚC 1 – Kiểm tra
- Chạy `git status`, `git branch -a`, `git remote -v`.
- Nếu chưa có commit nào: tạo `.gitignore` chuẩn cho Django và `README.md` ngắn, rồi commit
  "chore: init repository".
- Nếu working tree có thay đổi chưa commit thì DỪNG và báo lại, không tự ý commit hay stash.

BƯỚC 2 – Hai nhánh dài hạn
- `main` (đổi tên nhánh hiện tại thành main nếu cần) và `develop` tách từ `main`.

BƯỚC 3 – Bảy nhánh module, tất cả tách từ `develop`
feature/core-common, feature/pages-about, feature/products, feature/news-investors,
feature/claims-contact, feature/careers-network, feature/lookup

BƯỚC 4 – File quy ước (commit trên `develop`)
- .github/ISSUE_TEMPLATE/feature.md và bug.md
- .github/PULL_REQUEST_TEMPLATE.md
- CONTRIBUTING.md: luồng main ← develop ← feature/<module> ← nhánh con; nhánh con đặt tên
  <module>-<số issue>-<mô-tả> và KHÔNG đặt dưới tiền tố feature/; PR nhánh con vào nhánh
  chính của module; Squash and merge; không commit trực tiếp vào main/develop; commit theo
  feat/fix/docs/chore/refactor; pull trước khi makemigrations.

BƯỚC 5 – Đẩy lên remote (chỉ khi đã có `origin`)
- `git push -u origin main develop` và push cả 7 nhánh feature. Chưa có remote thì bỏ qua và nói rõ.

KẾT QUẢ CẦN BÁO LẠI
- In `git branch -a`, liệt kê lệnh đã chạy và bước bị bỏ qua (kèm lý do), cuối cùng checkout về `develop`.
- Không dùng `--force`, không xóa nhánh hay commit có sẵn.
```
