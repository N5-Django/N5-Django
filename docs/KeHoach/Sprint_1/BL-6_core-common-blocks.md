# Kế hoạch triển khai BL-6: Hoàn thiện Header/Footer, Mega-menu, FAQ & CTA Block dùng chung (`MOD-01 core`)

- **Jira:** `BL-6`
- **Nhánh:** `core-BL-6-common-blocks` (tách từ `feature/core-common`)
- **Mục tiêu:** Hoàn thiện các thành phần dùng chung của `apps/core` để các module khác kế thừa giao diện và block chuẩn:
  1. Bổ sung model dùng chung:
     - `FAQ` (câu hỏi thường gặp dùng chung, phân nhóm `general`, `claim`, `product`, `investor`, hỗ trợ `vi`/`en` qua `django-modeltranslation`).
     - `PageBanner` (banner đầu trang con theo `page_key`, có ảnh/tiêu đề/mô tả ngắn).
     - `CTABlock` (khối kêu gọi hành động dùng chung theo `block_key`, có tiêu đề, nội dung ngắn, nút CTA chính/phụ).
  2. Đăng ký Admin (`TranslationAdmin`) với `verbose_name` tiếng Việt và `__str__` rõ ràng.
  3. Cập nhật `apps/core/selectors.py` (`get_faqs`, `get_page_banner`, `get_cta_block`) và `apps/core/context_processors.py`.
  4. Hoàn thiện giao diện nền tảng & block dùng chung:
     - `static/css/tokens.css`, `static/css/base.css`: CSS tokens chuẩn (màu sắc Bảo Long, typography, spacing, layout responsive, mega-menu, accordion FAQ, CTA block, footer).
     - `templates/blocks/header.html` (Topbar hotline/chuyển ngôn ngữ `vi`/`en` + Navbar + Mega-menu 3 cấp responsive).
     - `templates/blocks/footer.html` (Thông tin trụ sở, 2 cột menu footer, mạng xã hội, bản quyền).
     - `templates/blocks/hero_slider.html`, `templates/blocks/page_banner.html`, `templates/blocks/cta_block.html`, `templates/blocks/faq_accordion.html`.
     - Cập nhật `templates/main/base.html`, `templates/main/home.html` và `templates/bctn/base.html`, `templates/bctn/home.html` (microsite Báo cáo thường niên).
  5. Bổ sung unit tests trong `apps/core/tests.py` cho `FAQ`, `PageBanner`, `CTABlock`, selectors, header/footer/language switcher và microsite BCTN.
  6. **Áp dụng bộ nhận diện & tài nguyên Bảo Long chính thức** (đã thu thập từ `baolonginsurance.com.vn` vào `Media_Upload_Cloudinary/`):
     - **Màu sắc thương hiệu (`static/css/tokens.css`):** Áp dụng cặp màu trích xuất từ `logo.png` — Xanh dương Bảo Long (`--bl-primary: #0860b0`, `--bl-primary-dark: #054480`) và Vàng kim Bảo Long (`--bl-accent: #e8a818`, `--bl-accent-dark: #c78d0e`).
     - **Logo, Favicon & Banner (`Cloudinary` / `SiteSetting` / `Banner`):**
       - Upload `logo.png`, `logo-vang-kim.png`, `favicon.ico` và 8 ảnh banner (`banner-nha.jpg`, `banner-suc-khoe-cao-cap.jpg`, `banner-xe-o-to.jpg`, `banner-suc-khoe-toan-dien.jpg`, `banner-binh-an.jpg`, `banner-du-lich.jpg`, `banner-hang-hoa.jpg`, `banner-xe-may.jpg`) lên Cloudinary (hoặc `media/` cục bộ).
       - Cập nhật `templates/blocks/hero_slider.html` và `static/css/base.css` để hiển thị ảnh nền/slide banner từ `Banner.image` kết hợp CTA nổi bật.
       - Bổ sung lệnh `seed_core_data` (hoặc nhập qua Django Admin) để đồng bộ thông tin trụ sở, hotline (`1900 54 55 17`), logo, menu mẫu, banner, FAQ và CTA cho cả nhóm.

## Danh sách file dự kiến thay đổi
- `docs/KeHoach/Sprint_1/BL-6_core-common-blocks.md`
- `apps/core/models.py`, `apps/core/translation.py`, `apps/core/admin.py`, `apps/core/migrations/0002_*.py`
- `apps/core/selectors.py`, `apps/core/views.py`, `apps/core/tests.py`
- `static/css/tokens.css`, `static/css/base.css`
- `templates/blocks/header.html`, `templates/blocks/footer.html`, `templates/blocks/hero_slider.html`, `templates/blocks/page_banner.html`, `templates/blocks/cta_block.html`, `templates/blocks/faq_accordion.html`
- `templates/main/base.html`, `templates/main/home.html`, `templates/bctn/base.html`, `templates/bctn/home.html`

## Kiểm tra
- `python manage.py makemigrations` & `python manage.py migrate`
- `python manage.py check`
- `python manage.py makemigrations --check --dry-run`
- `python manage.py test`
