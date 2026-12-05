from pathlib import Path

from django.core.files import File
from django.core.management.base import BaseCommand

from apps.core.models import Banner, CTABlock, FAQ, MenuItem, PageBanner, SiteSetting


class Command(BaseCommand):
    help = 'Khởi tạo dữ liệu mẫu chuẩn Bảo Long (SiteSetting, MenuItem, Banner, FAQ, PageBanner, CTABlock).'

    def add_arguments(self, parser):
        parser.add_argument(
            '--media-dir',
            type=str,
            default='',
            help='Đường dẫn tới thư mục Media_Upload_Cloudinary để đính kèm logo và banner (sẽ đẩy lên Cloudinary nếu đã cấu hình CLOUDINARY_URL).',
        )

    def handle(self, *args, **options):
        site = SiteSetting.get_solo()
        site.company_name = 'Tổng công ty Cổ phần Bảo hiểm Bảo Long'
        site.short_name = 'Bảo Long'
        site.slogan = 'An tâm vững bước cùng Bảo hiểm Bảo Long'
        site.hotline = '1900 54 55 17'
        site.email = 'info@baolonginsurance.com.vn'
        site.address = '185 Điện Biên Phủ, Phường Đa Kao, Quận 1, TP. Hồ Chí Minh'
        site.working_hours = 'Thứ 2 - Thứ 6: 08:00 - 17:00'
        site.footer_copyright = '© Tổng công ty Cổ phần Bảo hiểm Bảo Long'
        site.save()

        # Menu Header 11 mục chuẩn baolonginsurance.com.vn
        header_specs = [
            ('Trang chủ', '/', 1, []),
            ('Giới thiệu', '/gioi-thieu', 2, []),
            ('Sản phẩm', '/san-pham', 3, [
                ('Sản phẩm doanh nghiệp', '/san-pham/san-pham-doanh-nghiep', 1),
                ('Sản phẩm cá nhân', '/san-pham/san-pham-ca-nhan', 2),
                ('Sản phẩm trên môi trường mạng', '/san-pham/san-pham-tren-moi-truong-mang', 3),
                ('Công bố sản phẩm mới', '/san-pham/cong-bo-san-pham-moi', 4),
            ]),
            ('Nhà đầu tư', '/nha-dau-tu', 4, []),
            ('Bồi thường', '/boi-thuong', 5, [
                ('Bảo hiểm Sức khỏe, Du lịch', '/boi-thuong/suc-khoe-du-lich', 1),
                ('Bảo hiểm Xe cơ giới', '/boi-thuong/xe-co-gioi', 2),
                ('Bảo hiểm Hàng hóa', '/boi-thuong/hang-hoa', 3),
                ('Bảo hiểm Tàu thuyền', '/boi-thuong/tau-thuyen', 4),
                ('Bảo hiểm Tài sản Kỹ thuật', '/boi-thuong/tai-san-ky-thuat', 5),
            ]),
            ('Tuyển dụng - Đại lý', '/tuyen-dung-dai-ly', 6, [
                ('Tuyển dụng', '/tuyen-dung-dai-ly/tuyen-dung', 1),
                ('Đại lý', '/tuyen-dung-dai-ly/dai-ly', 2),
            ]),
            ('Mạng lưới', '/mang-luoi', 7, []),
            ('Tin tức - Sự kiện', '/tin-tuc', 8, [
                ('Tin nổi bật', '/tin-tuc/tin-noi-bat', 1),
                ('Tin hoạt động', '/tin-tuc/tin-hoat-dong', 2),
                ('Tin công ty', '/tin-tuc/tin-cong-ty', 3),
                ('Tin tức cổ đông', '/tin-tuc/tin-tuc-co-dong', 4),
            ]),
            ('Liên hệ', '/lien-he', 9, []),
            ('Cổng tra cứu', '/tra-cuu', 10, [
                ('Tra cứu thông tin', '/tra-cuu/thong-tin', 1),
                ('Tra cứu thanh toán', '/tra-cuu/thanh-toan', 2),
            ]),
            ('Chính sách', '/chinh-sach', 11, []),
        ]
        for title, url, order, children in header_specs:
            parent_item, _ = MenuItem.objects.get_or_create(
                title=title,
                position=MenuItem.Position.HEADER,
                parent=None,
                defaults={'url': url, 'sort_order': order},
            )
            for c_title, c_url, c_order in children:
                MenuItem.objects.get_or_create(
                    title=c_title,
                    position=MenuItem.Position.HEADER,
                    parent=parent_item,
                    defaults={'url': c_url, 'sort_order': c_order},
                )

        # Menu Footer
        MenuItem.objects.get_or_create(
            title='Về Bảo Long',
            position=MenuItem.Position.FOOTER_COL1,
            parent=None,
            defaults={'url': '/gioi-thieu/', 'sort_order': 1},
        )
        MenuItem.objects.get_or_create(
            title='Quan hệ cổ đông',
            position=MenuItem.Position.FOOTER_COL1,
            parent=None,
            defaults={'url': '/nha-dau-tu/', 'sort_order': 2},
        )
        MenuItem.objects.get_or_create(
            title='Hướng dẫn bồi thường',
            position=MenuItem.Position.FOOTER_COL2,
            parent=None,
            defaults={'url': '/boi-thuong/', 'sort_order': 1},
        )
        MenuItem.objects.get_or_create(
            title='Mạng lưới chi nhánh',
            position=MenuItem.Position.FOOTER_COL2,
            parent=None,
            defaults={'url': '/mang-luoi/', 'sort_order': 2},
        )

        # FAQ nổi bật
        FAQ.objects.get_or_create(
            question='Làm thế nào để yêu cầu bồi thường bảo hiểm Bảo Long?',
            defaults={
                'category': FAQ.Category.CLAIM,
                'answer': 'Quý khách vui lòng gọi Hotline 1900 54 55 17 hoặc nộp hồ sơ trực tuyến tại mục Bồi thường.',
                'sort_order': 1,
                'is_featured': True,
            },
        )
        FAQ.objects.get_or_create(
            question='Tôi có thể tra cứu mạng lưới chi nhánh Bảo Long ở đâu?',
            defaults={
                'category': FAQ.Category.GENERAL,
                'answer': 'Truy cập mục Mạng lưới trên thanh điều hướng để tìm chi nhánh và phòng giao dịch gần nhất.',
                'sort_order': 2,
                'is_featured': True,
            },
        )

        # CTA & PageBanner
        CTABlock.objects.get_or_create(
            block_key='home_consult',
            defaults={
                'title': 'Cần tư vấn gói bảo hiểm phù hợp?',
                'description': 'Đội ngũ chuyên viên Bảo Long sẵn sàng hỗ trợ 24/7 qua hotline 1900 54 55 17.',
                'primary_label': 'Đăng ký tư vấn',
                'primary_url': '/lien-he/',
                'secondary_label': 'Xem sản phẩm',
                'secondary_url': '/san-pham/',
            },
        )
        PageBanner.objects.get_or_create(
            page_key='bctn',
            defaults={
                'title': 'Báo cáo thường niên 2025',
                'subtitle': 'Minh bạch quản trị — Bền vững phát triển cùng Tổng công ty Cổ phần Bảo hiểm Bảo Long.',
            },
        )

        # Đính kèm logo/banner nếu có --media-dir
        media_dir_str = (options.get('media_dir') or '').strip()
        if media_dir_str:
            media_dir = Path(media_dir_str)
            logo_path = media_dir / 'logo' / 'logo.png'
            logo_white_path = media_dir / 'logo' / 'logo-vang-kim.png'
            favicon_path = media_dir / 'logo' / 'favicon.ico'
            if logo_path.is_file() and not site.logo:
                with logo_path.open('rb') as f:
                    site.logo.save('logo.png', File(f), save=True)
            if logo_white_path.is_file() and not site.logo_white:
                with logo_white_path.open('rb') as f:
                    site.logo_white.save('logo-vang-kim.png', File(f), save=True)
            if favicon_path.is_file() and not site.favicon:
                with favicon_path.open('rb') as f:
                    site.favicon.save('favicon.ico', File(f), save=True)

            banner_specs = [
                (Banner.Placement.HOME_HERO, 'Bảo hiểm Sức khỏe Toàn diện', 'Bảo vệ toàn diện cho bạn và gia đình trước mọi rủi ro.', 'banner-suc-khoe-toan-dien.jpg', 1),
                (Banner.Placement.HOME_HERO, 'Bảo hiểm Xe Ô tô Bảo Long', 'An tâm trên mọi hành trình với dịch vụ cứu hộ và bồi thường nhanh chóng.', 'banner-xe-o-to.jpg', 2),
                (Banner.Placement.HOME_HERO, 'Bảo hiểm Nhà tư nhân', 'Che chở tổ ấm trước rủi ro cháy nổ, thiên tai.', 'banner-nha.jpg', 3),
                (Banner.Placement.HOME_HERO, 'Bảo hiểm Du lịch Quốc tế & Nội địa', 'Tự tin khám phá thế giới với gói bảo vệ hành trình toàn diện.', 'banner-du-lich.jpg', 4),
                (Banner.Placement.HOME_PROMO, 'Bảo hiểm Sức khỏe Cao cấp', 'Đặc quyền chăm sóc y tế tại hệ thống bệnh viện hàng đầu.', 'banner-suc-khoe-cao-cap.jpg', 1),
                (Banner.Placement.HOME_PROMO, 'Bảo hiểm Bình An', 'Điểm tựa tài chính vững chắc cho gia đình trước biến cố.', 'banner-binh-an.jpg', 2),
                (Banner.Placement.HOME_PROMO, 'Bảo hiểm Hàng hóa Xuất nhập khẩu', 'Bảo vệ chuỗi cung ứng doanh nghiệp trên mọi tuyến vận tải.', 'banner-hang-hoa.jpg', 3),
                (Banner.Placement.HOME_PROMO, 'Bảo hiểm Xe máy', 'Thủ tục nhanh gọn, chi phí hợp lý, bảo vệ mọi nẻo đường.', 'banner-xe-may.jpg', 4),
            ]
            for placement, title, subtitle, filename, order in banner_specs:
                img_path = media_dir / 'banners' / filename
                if img_path.is_file():
                    banner, created = Banner.objects.get_or_create(
                        title=title,
                        placement=placement,
                        defaults={
                            'subtitle': subtitle,
                            'cta_label': 'Tìm hiểu ngay',
                            'cta_url': '/san-pham/',
                            'sort_order': order,
                        },
                    )
                    if created or not banner.image:
                        with img_path.open('rb') as f:
                            banner.image.save(filename, File(f), save=True)

        self.stdout.write(self.style.SUCCESS('Đã đồng bộ dữ liệu mẫu Bảo Long thành công.'))
