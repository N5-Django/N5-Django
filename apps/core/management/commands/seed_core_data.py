from pathlib import Path

from django.conf import settings
from django.core.files import File
from django.core.management.base import BaseCommand

from apps.core.models import Banner, CTABlock, FAQ, MenuItem, PageBanner, SiteSetting

CLOUDINARY_LOGO_IDS = {
    'logo': 'core/logo/logo_koer5y',
    'logo_white': 'core/logo/logo-vang-kim_jw9i41',
    'favicon': 'core/logo/favicon_i2wgml',
}

CLOUDINARY_BANNER_IDS = {
    'banner-nha.jpg': 'core/banners/banner-nha_l3agqv',
    'banner-suc-khoe-toan-dien.jpg': 'core/banners/banner-suc-khoe-toan-dien_xm6uca',
    'banner-xe-o-to.jpg': 'core/banners/banner-xe-o-to_wpntjj',
    'banner-du-lich.jpg': 'core/banners/banner-du-lich_v7ctyh',
    'banner-suc-khoe-cao-cap.jpg': 'core/banners/banner-suc-khoe-cao-cap_vbwyda',
    'banner-binh-an.jpg': 'core/banners/banner-binh-an_xz1bz1',
    'banner-hang-hoa.jpg': 'core/banners/banner-hang-hoa_jg01sh',
    'banner-xe-may.jpg': 'core/banners/banner-xe-may_qwsngx',
}


class Command(BaseCommand):
    help = 'Khởi tạo dữ liệu mẫu chuẩn Bảo Long (SiteSetting, MenuItem, Banner, FAQ, PageBanner, CTABlock).'

    def add_arguments(self, parser):
        parser.add_argument(
            '--media-dir',
            type=str,
            default='',
            help='Đường dẫn tới thư mục Media_Upload_Cloudinary để đính kèm logo và banner.',
        )

    def handle(self, *args, **options):
        site = SiteSetting.get_solo()
        site.company_name = 'Tổng công ty Cổ phần Bảo hiểm Bảo Long'
        site.company_name_en = 'Bao Long Insurance Corporation'
        site.short_name = 'Bảo Long'
        site.short_name_en = 'Bao Long'
        site.slogan = 'An tâm vững bước cùng Bảo hiểm Bảo Long'
        site.slogan_en = 'Peace of mind with Bao Long Insurance'
        site.hotline = '1900 545517'
        site.email = 'info@baohiembaolong.vn'
        site.address = '185 Điện Biên Phủ, Phường Tân Định, TP. Hồ Chí Minh'
        site.address_en = '185 Dien Bien Phu, Tan Dinh Ward, Ho Chi Minh City'
        site.working_hours = 'Thứ 2 - Thứ 6: 08:00 - 17:00'
        site.working_hours_en = 'Mon - Fri: 08:00 - 17:00'
        site.footer_copyright = 'Copyright © 2022 Bao Long Insurance.'
        site.footer_copyright_en = 'Copyright © 2022 Bao Long Insurance.'
        site.save()

        # Menu Header 11 mục chuẩn baolonginsurance.com.vn (song ngữ VI/EN)
        header_specs = [
            ('Trang chủ', 'Home', '/', 1, []),
            ('Giới thiệu', 'About Us', '/gioi-thieu', 2, []),
            ('Sản phẩm', 'Products', '/san-pham', 3, [
                ('Sản phẩm doanh nghiệp', 'Corporate Products', '/san-pham/doanh-nghiep/', 1),
                ('Sản phẩm cá nhân', 'Personal Products', '/san-pham/ca-nhan/', 2),
                ('Sản phẩm trên môi trường mạng', 'Digital Products', '/san-pham/san-pham-tren-moi-truong-mang/', 3),
                ('Công bố sản phẩm mới', 'New Product Announcements', '/san-pham/cong-bo-san-pham-moi/', 4),
            ]),
            ('Nhà đầu tư', 'Investors', '/quan-he-co-dong/', 4, []),
            ('Bồi thường', 'Claims', '/boi-thuong', 5, [
                ('Bảo hiểm Sức khỏe, Du lịch', 'Health & Travel Insurance', '/boi-thuong/suc-khoe-du-lich', 1),
                ('Bảo hiểm Xe cơ giới', 'Motor Insurance', '/boi-thuong/xe-co-gioi', 2),
                ('Bảo hiểm Hàng hóa', 'Cargo Insurance', '/boi-thuong/hang-hoa', 3),
                ('Bảo hiểm Tàu thuyền', 'Marine Hull Insurance', '/boi-thuong/tau-thuyen', 4),
                ('Bảo hiểm Tài sản Kỹ thuật', 'Property & Engineering', '/boi-thuong/tai-san-ky-thuat', 5),
            ]),
            ('Tuyển dụng - Đại lý', 'Careers & Agents', '/tuyen-dung-dai-ly', 6, [
                ('Tuyển dụng', 'Careers', '/tuyen-dung-dai-ly/tuyen-dung', 1),
                ('Đại lý', 'Agents', '/tuyen-dung-dai-ly/dai-ly', 2),
            ]),
            ('Tin tức - Sự kiện', 'News & Events', '/tin-tuc', 7, [
                ('Tin nổi bật', 'Featured News', '/tin-tuc/', 1),
                ('Tin hoạt động', 'Activities', '/tin-tuc/?chuyen_muc=su-kien-cong-dong', 2),
                ('Tin công ty', 'Company News', '/tin-tuc/?chuyen_muc=tin-bao-long', 3),
                ('Tin tức cổ đông', 'Shareholder News', '/quan-he-co-dong/', 4),
            ]),
            ('Cổng tra cứu', 'Lookup Portal', '/tra-cuu/', 8, [
                ('Tra cứu thông tin', 'Policy Lookup', 'https://tracuu.baolonginsurance.com.vn', 1),
                ('Tra cứu thanh toán', 'Payment Lookup', 'https://thanhtoan.baolonginsurance.com.vn', 2),
            ]),
            ('Mạng lưới', 'Network', '/mang-luoi', 9, []),
            ('Liên hệ', 'Contact', '/lien-he', 10, []),
            ('Chính sách', 'Policies', '/chinh-sach/', 11, []),
        ]
        for title_vi, title_en, url, order, children in header_specs:
            parent_item, _ = MenuItem.objects.update_or_create(
                title=title_vi,
                position=MenuItem.Position.HEADER,
                parent=None,
                defaults={
                    'title_en': title_en,
                    'url': url,
                    'sort_order': order,
                    'open_in_new_tab': url.startswith('http'),
                },
            )
            for c_vi, c_en, c_url, c_order in children:
                MenuItem.objects.update_or_create(
                    title=c_vi,
                    position=MenuItem.Position.HEADER,
                    parent=parent_item,
                    defaults={
                        'title_en': c_en,
                        'url': c_url,
                        'sort_order': c_order,
                        'open_in_new_tab': c_url.startswith('http'),
                    },
                )

        # FAQ song ngữ
        FAQ.objects.update_or_create(
            question='Làm thế nào để yêu cầu bồi thường bảo hiểm Bảo Long?',
            defaults={
                'question_en': 'How do I submit an insurance claim with Bao Long?',
                'category': FAQ.Category.CLAIM,
                'answer': 'Quý khách vui lòng gọi Hotline 1900 545517 hoặc nộp hồ sơ trực tuyến tại mục Bồi thường.',
                'answer_en': 'Please call our 24/7 Hotline 1900 545517 or submit your claim online under the Claims section.',
                'sort_order': 1,
                'is_featured': True,
            },
        )
        FAQ.objects.update_or_create(
            question='Tôi có thể tra cứu mạng lưới chi nhánh Bảo Long ở đâu?',
            defaults={
                'question_en': 'Where can I find Bao Long branches and offices?',
                'category': FAQ.Category.GENERAL,
                'answer': 'Truy cập mục Mạng lưới trên thanh điều hướng để tìm chi nhánh và phòng giao dịch gần nhất.',
                'answer_en': 'Visit the Network menu to locate the nearest Bao Long branch or transaction office.',
                'sort_order': 2,
                'is_featured': True,
            },
        )

        # CTA & PageBanner song ngữ
        CTABlock.objects.update_or_create(
            block_key='home_consult',
            defaults={
                'title': 'Cần tư vấn gói bảo hiểm phù hợp?',
                'title_en': 'Need advice on the right insurance plan?',
                'description': 'Đội ngũ chuyên viên Bảo Long sẵn sàng hỗ trợ 24/7 qua hotline 1900 545517.',
                'description_en': 'Our Bao Long specialists are ready to support you 24/7 via hotline 1900 545517.',
                'primary_label': 'Đăng ký tư vấn',
                'primary_label_en': 'Request Consultation',
                'primary_url': '/lien-he/',
                'secondary_label': 'Xem sản phẩm',
                'secondary_label_en': 'Explore Products',
                'secondary_url': '/san-pham/',
            },
        )
        PageBanner.objects.update_or_create(
            page_key='bctn',
            defaults={
                'title': 'Bước vào kỉ nguyên mới',
                'title_en': 'Stepping into a New Era',
                'subtitle': 'Minh bạch quản trị — Phát triển bền vững cùng Tổng công ty Cổ phần Bảo hiểm Bảo Long.',
                'subtitle_en': 'Transparent Governance — Sustainable Growth with Bao Long Insurance Corporation.',
            },
        )

        # Trang Cổng tra cứu (BL-6): chỉ tạo khi chưa có, để deploy không ghi đè nội dung đã sửa trong admin
        PageBanner.objects.get_or_create(
            page_key='lookup',
            defaults={
                'title': 'Cổng tra cứu Bảo Long',
                'title_en': 'Bao Long Lookup Portal',
                'subtitle': 'Tra cứu giấy chứng nhận bảo hiểm và thanh toán hợp đồng bảo hiểm trực tuyến.',
                'subtitle_en': 'Look up your insurance certificate and pay your insurance contract online.',
            },
        )
        lookup_cards = [
            (
                'lookup_info',
                'Tra cứu giấy chứng nhận bảo hiểm',
                'Look up an insurance certificate',
                'Dành cho bảo hiểm xe cơ giới và bảo hiểm con người. Bạn cần số giấy chứng nhận bảo hiểm (GCNBH) và một thông tin của xe hoặc người được bảo hiểm.',
                'For motor and personal insurance. You need the certificate number and one detail of the vehicle or the insured person.',
                'Mở cổng tra cứu',
                'Open the lookup portal',
                'https://tracuu.baolonginsurance.com.vn',
            ),
            (
                'lookup_payment',
                'Thanh toán hợp đồng bảo hiểm',
                'Pay an insurance contract',
                'Tìm hợp đồng và thanh toán phí bảo hiểm trực tuyến. Bạn cần số hợp đồng và mã số tra cứu.',
                'Find your contract and pay the premium online. You need the contract number and the lookup code.',
                'Mở cổng thanh toán',
                'Open the payment portal',
                'https://thanhtoan.baolonginsurance.com.vn',
            ),
        ]
        # Trang Sản phẩm trên môi trường mạng, Công bố sản phẩm mới (BL-7): chỉ tạo khi chưa có
        product_banners = [
            (
                'digital-products',
                'Sản phẩm trên môi trường mạng',
                'Insurance products online',
                'Chọn gói bảo hiểm, giao dịch điện tử và xem điều khoản ngay trên website Bảo Long.',
                'Choose a plan, complete the transaction and read the terms on the Bao Long website.',
            ),
            (
                'new-products',
                'Công bố sản phẩm mới',
                'New product announcements',
                'Các sản phẩm, quy tắc và điều khoản bảo hiểm Bảo Long vừa công bố.',
                'Insurance products, rules and terms recently announced by Bao Long.',
            ),
        ]
        for key, title_vi, title_en, sub_vi, sub_en in product_banners:
            PageBanner.objects.get_or_create(
                page_key=key,
                defaults={'title': title_vi, 'title_en': title_en, 'subtitle': sub_vi, 'subtitle_en': sub_en},
            )
        digital_pillars = [
            (
                'digital_supply',
                'Cung cấp sản phẩm online & đối tác TMĐT',
                'Online products and e-commerce partners',
                'Phân phối trực tuyến các gói bảo hiểm qua website Bảo Long và các đối tác thương mại điện tử.',
                'Insurance plans sold online through the Bao Long website and e-commerce partners.',
                'Xem kênh cung cấp',
                'See where to buy',
                '/trang/cung-cap-san-pham-online/',
            ),
            (
                'digital_process',
                'Quy trình kinh doanh trên môi trường mạng',
                'How buying online works',
                'Chọn gói bảo hiểm, kê khai thông tin, thanh toán trực tuyến và nhận giấy chứng nhận bảo hiểm điện tử.',
                'Choose a plan, enter your details, pay online and receive an electronic insurance certificate.',
                'Xem quy trình',
                'See the steps',
                '/trang/quy-trinh-kinh-doanh-tren-moi-truong-mang/',
            ),
            (
                'digital_terms',
                'Điều khoản cung cấp sản phẩm online',
                'Terms for online products',
                'Quyền và trách nhiệm của hai bên khi giao dịch điện tử, cách bảo mật thông tin và hỗ trợ khách hàng.',
                'Rights and responsibilities in electronic transactions, data protection and customer support.',
                'Đọc điều khoản',
                'Read the terms',
                '/trang/dieu-khoan-cung-cap-san-pham-online/',
            ),
        ]
        for key, title_vi, title_en, desc_vi, desc_en, label_vi, label_en, url in lookup_cards + digital_pillars:
            CTABlock.objects.get_or_create(
                block_key=key,
                defaults={
                    'title': title_vi,
                    'title_en': title_en,
                    'description': desc_vi,
                    'description_en': desc_en,
                    'primary_label': label_vi,
                    'primary_label_en': label_en,
                    'primary_url': url,
                },
            )

        # Cập nhật bản dịch tiếng Anh cho các Banner hiện có
        banner_en_map = {
            'Bảo hiểm Nhà tư nhân': ('Homeowners Insurance', 'Protect your home against fire and natural disasters.'),
            'Bảo hiểm Sức khỏe Toàn diện': ('Comprehensive Health Insurance', 'Complete health protection for you and your family.'),
            'Bảo hiểm Xe Ô tô Bảo Long': ('Auto Insurance', 'Peace of mind on every journey with fast roadside assistance.'),
            'Bảo hiểm Du lịch Quốc tế & Nội địa': ('Travel Insurance', 'Explore the world with comprehensive travel protection.'),
            'Bảo hiểm Sức khỏe Cao cấp': ('Premier Health Insurance', 'Priority healthcare at leading partner hospitals.'),
            'Bảo hiểm Bình An': ('Personal Accident Insurance', 'Strong financial protection for your family against unexpected events.'),
            'Bảo hiểm Hàng hóa Xuất nhập khẩu': ('Cargo Insurance', 'Protect your supply chain across all transport routes.'),
            'Bảo hiểm Xe máy': ('Motorcycle Insurance', 'Simple procedures, affordable premiums, nationwide protection.'),
        }
        for title_vi, (title_en, sub_en) in banner_en_map.items():
            Banner.objects.filter(title=title_vi).update(
                title_en=title_en,
                subtitle_en=sub_en,
                cta_label_en='Learn more',
            )

        # Đính kèm logo/banner: ưu tiên --media-dir nếu có, ngược lại gắn sẵn public_id Cloudinary
        media_dir_str = (options.get('media_dir') or '').strip()
        media_dir = Path(media_dir_str) if media_dir_str else None
        use_cloudinary = bool(getattr(settings, 'CLOUDINARY_URL', '').strip())

        if media_dir:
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
        elif use_cloudinary:
            updated_fields = []
            for field_name, public_id in CLOUDINARY_LOGO_IDS.items():
                if not getattr(site, field_name):
                    setattr(site, field_name, public_id)
                    updated_fields.append(field_name)
            if updated_fields:
                site.save(update_fields=updated_fields)

        banner_specs = [
            (Banner.Placement.HOME_HERO, 'Bảo hiểm Nhà tư nhân', 'Che chở tổ ấm trước rủi ro cháy nổ, thiên tai.', 'banner-nha.jpg', 0),
            (Banner.Placement.HOME_HERO, 'Bảo hiểm Sức khỏe Toàn diện', 'Bảo vệ toàn diện cho bạn và gia đình trước mọi rủi ro.', 'banner-suc-khoe-toan-dien.jpg', 1),
            (Banner.Placement.HOME_HERO, 'Bảo hiểm Xe Ô tô Bảo Long', 'An tâm trên mọi hành trình với dịch vụ cứu hộ và bồi thường nhanh chóng.', 'banner-xe-o-to.jpg', 2),
            (Banner.Placement.HOME_HERO, 'Bảo hiểm Du lịch Quốc tế & Nội địa', 'Tự tin khám phá thế giới với gói bảo vệ hành trình toàn diện.', 'banner-du-lich.jpg', 3),
            (Banner.Placement.HOME_PROMO, 'Bảo hiểm Sức khỏe Cao cấp', 'Đặc quyền chăm sóc y tế tại hệ thống bệnh viện hàng đầu.', 'banner-suc-khoe-cao-cap.jpg', 1),
            (Banner.Placement.HOME_PROMO, 'Bảo hiểm Bình An', 'Điểm tựa tài chính vững chắc cho gia đình trước biến cố.', 'banner-binh-an.jpg', 2),
            (Banner.Placement.HOME_PROMO, 'Bảo hiểm Hàng hóa Xuất nhập khẩu', 'Bảo vệ chuỗi cung ứng doanh nghiệp trên mọi tuyến vận tải.', 'banner-hang-hoa.jpg', 3),
            (Banner.Placement.HOME_PROMO, 'Bảo hiểm Xe máy', 'Thủ tục nhanh gọn, chi phí hợp lý, bảo vệ mọi nẻo đường.', 'banner-xe-may.jpg', 4),
        ]
        for placement, title, subtitle, filename, order in banner_specs:
            title_en, sub_en = banner_en_map.get(title, (title, subtitle))
            banner, created = Banner.objects.get_or_create(
                title=title,
                placement=placement,
                defaults={
                    'title_en': title_en,
                    'subtitle': subtitle,
                    'subtitle_en': sub_en,
                    'cta_label': 'Tìm hiểu ngay',
                    'cta_label_en': 'Learn more',
                    'cta_url': '/san-pham/',
                    'sort_order': order,
                },
            )
            if created or not banner.image:
                img_path = (media_dir / 'banners' / filename) if media_dir else None
                if img_path and img_path.is_file():
                    with img_path.open('rb') as f:
                        banner.image.save(filename, File(f), save=True)
                elif use_cloudinary and filename in CLOUDINARY_BANNER_IDS:
                    banner.image = CLOUDINARY_BANNER_IDS[filename]
                    banner.save(update_fields=['image'])

        self.stdout.write(self.style.SUCCESS('Đã đồng bộ dữ liệu mẫu Bảo Long (song ngữ VI/EN) thành công.'))
