# Quy ước làm việc — Website Tổng công ty Cổ phần Bảo hiểm Bảo Long

Tài liệu này quy định cách phối hợp, quản lý nhánh Git và quy tắc phát triển cho đồ án Django **Website Tổng công ty Cổ phần Bảo hiểm Bảo Long**.

---

## 1. Cấu trúc nhánh Git

- **`main`**: Nhánh ổn định (production/release). **Chỉ merge từ `develop` vào `main` khi đã test xong toàn bộ.**
- **`develop`**: Nhánh tích hợp chính. Tất cả các nhánh tính năng đều tách từ `develop` và merge ngược lại vào `develop`.
- **Các nhánh tính năng (`feature/*`)**:
  1. `feature/core-common`: `SiteSetting`, `Menu`, `Banner`, `PageBanner`, `CTABlock`, `FooterLink`, `SocialLink`, `FAQ`, `MediaFile`, đa ngôn ngữ, phân quyền *(nên làm trước vì các app khác phụ thuộc vào nó)*.
  2. `feature/pages-about`: `StaticPage`, `CoreValue`, `HistoryMilestone`, `Leader`, `Department`, `Award`.
  3. `feature/products`: `ProductCategory`, `Product`, `ProductTab`, `ProductFAQ`, `ProductDocument`, `ProductAnnouncement`.
  4. `feature/news-investors`: `NewsCategory`, `Article`, `InvestorDocType`, `InvestorDocument`.
  5. `feature/claims-contact`: `ClaimType`, `ClaimDocument`, `ClaimRequest`, `Department`, `ContactRequest`, `Policy`.
  6. `feature/careers-network`: `Region`, `Job`, `AgentPageSection`, `AgentApplication`, `Country`, `Province`, `Ward`, `Branch`.
  7. `feature/lookup`: `Certificate`, `Contract`, `Payment`.

---

## 2. Quy tắc Git & Pull Request

- **Không commit trực tiếp** vào `main` và `develop`.
- Mọi thay đổi đều phải thực hiện trên nhánh tính năng tương ứng và đi qua **Pull Request (PR)** vào `develop`.
- Chỉ merge `develop` vào `main` khi đã kiểm thử (test) xong.
- Nên triển khai **`feature/core-common` trước tiên** vì các app khác phụ thuộc vào các model, cấu hình chung, đa ngôn ngữ và phân quyền từ app này.

---

## 3. Quy ước Commit Message

Sử dụng tiền tố chuẩn:
- `feat:` — Thêm tính năng mới (VD: `feat: thêm model Product và ProductCategory`)
- `fix:` — Sửa lỗi (VD: `fix: sửa lỗi hiển thị PageBanner trên mobile`)
- `docs:` — Cập nhật tài liệu (VD: `docs: cập nhật hướng dẫn cài đặt`)
- `chore:` — Cấu hình, cài thư viện, dọn dẹp (VD: `chore: cập nhật requirements.txt`)
- `refactor:` — Tái cấu trúc code không làm thay đổi hành vi (VD: `refactor: tách logic tìm kiếm chi nhánh`)

---

## 4. Quy tắc Django & Tránh xung đột Migration

- **Mỗi nhánh chỉ sửa app của mình**, hạn chế tối đa sửa chéo file của app khác hoặc file cấu hình dùng chung nếu không cần thiết.
- **Trước khi chạy `python manage.py makemigrations`**, bắt buộc phải đồng bộ code mới nhất từ `develop` để tránh xung đột số thứ tự migration:
  ```bash
  git pull origin develop
  ```
- Không commit các file môi trường/dữ liệu cá nhân: `.env`, `db.sqlite3`, `venv/`, `__pycache__/`, `media/`, `staticfiles/`.

