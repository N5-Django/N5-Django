"""Nạp dữ liệu mẫu cho app pages (Trang tĩnh, Giá trị cốt lõi, Lịch sử, Ban lãnh đạo, Giải thưởng)."""

import io

from django.conf import settings
from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from django.db import transaction
from PIL import Image, ImageDraw

from apps.pages.models import Award, CoreValue, HistoryMilestone, Leader, StaticPage

CLOUDINARY_PAGE_BANNERS = {
    'gioi-thieu': 'core/banners/banner-nha_l3agqv',
    'lich-su-hinh-thanh': 'core/banners/banner-binh-an_xz1bz1',
    'ban-lanh-dao': 'core/banners/banner-suc-khoe-cao-cap_vbwyda',
    'giai-thuong': 'core/banners/banner-du-lich_v7ctyh',
}


def _make_placeholder_png(color=(13, 43, 82)):
    img = Image.new('RGB', (960, 540), color)
    draw = ImageDraw.Draw(img)
    draw.rectangle([20, 20, 940, 520], outline=(212, 168, 79), width=4)
    buf = io.BytesIO()
    img.save(buf, format='PNG')
    return buf.getvalue()


LOOKUP_GUIDE_VI = """
<h3>Tra cứu giấy chứng nhận bảo hiểm</h3>
<ol>
<li>Chọn loại tra cứu: <strong>Xe cơ giới</strong> hoặc <strong>Con người</strong>.</li>
<li>Nhập <strong>số GCNBH</strong> in trên giấy chứng nhận bảo hiểm. Đây là thông tin bắt buộc.</li>
<li>Nhập thêm một thông tin. Với xe cơ giới: tên chủ xe, biển kiểm soát, số khung hoặc số máy. Với con người: tên người được bảo hiểm hoặc số định danh.</li>
<li>Bấm <strong>Tra cứu</strong>.</li>
</ol>
<h3>Thanh toán hợp đồng bảo hiểm</h3>
<ol>
<li>Nhập <strong>số hợp đồng</strong>.</li>
<li>Nhập <strong>mã số tra cứu</strong>.</li>
<li>Bấm <strong>Tra cứu</strong>, kiểm tra lại thông tin hợp đồng rồi làm theo hướng dẫn trên cổng.</li>
</ol>
<h3>Trước khi nhập thông tin</h3>
<p>Kiểm tra địa chỉ trang có đuôi <strong>baolonginsurance.com.vn</strong>. Nếu hệ thống báo không tìm thấy, hãy so lại từng ký tự với giấy chứng nhận hoặc hợp đồng.</p>
"""

LOOKUP_GUIDE_EN = """
<h3>Look up an insurance certificate</h3>
<ol>
<li>Choose what to look up: <strong>Xe cơ giới</strong> (motor) or <strong>Con người</strong> (personal).</li>
<li>Enter the <strong>certificate number</strong> (Số GCNBH) printed on your certificate. This is required.</li>
<li>Enter one more detail. Motor: owner’s name, plate number, chassis number or engine number. Personal: the insured person’s name or ID number.</li>
<li>Select <strong>Tra cứu</strong> (Look up).</li>
</ol>
<h3>Pay an insurance contract</h3>
<ol>
<li>Enter the <strong>contract number</strong> (Số hợp đồng).</li>
<li>Enter the <strong>lookup code</strong> (Mã số tra cứu).</li>
<li>Select <strong>Tra cứu</strong>, check the contract details, then follow the steps on the portal.</li>
</ol>
<h3>Before you enter your details</h3>
<p>Make sure the page address ends in <strong>baolonginsurance.com.vn</strong>. If nothing is found, compare every character with your certificate or contract.</p>
"""


class Command(BaseCommand):
    help = 'Khởi tạo dữ liệu mẫu Giới thiệu & Trang tĩnh (song ngữ VI/EN).'

    @transaction.atomic
    def handle(self, *args, **options):
        use_cloudinary = bool(getattr(settings, 'CLOUDINARY_URL', '').strip())

        pages = [
            (
                'gioi-thieu',
                StaticPage.PageType.ABOUT,
                'Giới thiệu chung về Bảo hiểm Bảo Long',
                'About Bao Long Insurance Corporation',
                'Thành lập từ năm 1995, Bảo Long là doanh nghiệp bảo hiểm phi nhân thọ uy tín hàng đầu Việt Nam.',
                'Founded in 1995, Bao Long is a leading non-life insurance corporation in Vietnam.',
                '<p>Tổng công ty Cổ phần Bảo hiểm Bảo Long (BLI) hoạt động với mạng lưới rộng khắp cả nước, cung cấp giải pháp bảo vệ toàn diện cho cá nhân và doanh nghiệp.</p>',
                '<p>Bao Long Insurance Corporation (BLI) operates a nationwide network, delivering comprehensive protection for individuals and enterprises.</p>',
                1,
            ),
            (
                'lich-su-hinh-thanh',
                StaticPage.PageType.HISTORY,
                'Lịch sử hình thành & Phát triển',
                'History & Milestones',
                'Hành trình gần 30 năm đồng hành và phát triển bền vững cùng khách hàng Việt Nam.',
                'Nearly 30 years of sustainable growth alongside Vietnamese customers.',
                '<p>Từ những ngày đầu thành lập năm 1995, Bảo Long không ngừng mở rộng quy mô vốn, mạng lưới chi nhánh và năng lực công nghệ.</p>',
                '<p>Since 1995, Bao Long has continuously expanded its capital base, branch network, and digital capabilities.</p>',
                2,
            ),
            (
                'ban-lanh-dao',
                StaticPage.PageType.LEADERSHIP,
                'Ban lãnh đạo Tổng công ty',
                'Board & Executive Leadership',
                'Đội ngũ lãnh đạo giàu kinh nghiệm trong lĩnh vực tài chính và bảo hiểm phi nhân thọ.',
                'Experienced leadership across finance and non-life insurance.',
                '<p>Hội đồng quản trị và Ban điều hành Bảo Long cam kết minh bạch, quản trị rủi ro chuẩn mực và lấy khách hàng làm trung tâm.</p>',
                '<p>Bao Long Board and Executive team are committed to transparency, sound risk governance, and customer-centricity.</p>',
                3,
            ),
            (
                'giai-thuong',
                StaticPage.PageType.AWARDS,
                'Giải thưởng & Danh hiệu',
                'Awards & Recognition',
                'Ghi nhận từ các tổ chức uy tín trong nước và quốc tế về chất lượng dịch vụ bảo hiểm.',
                'Recognized by domestic and international organizations for service quality.',
                '<p>Bảo Long vinh dự nhiều năm liền góp mặt trong nhóm doanh nghiệp bảo hiểm phi nhân thọ tiêu biểu tại Việt Nam.</p>',
                '<p>Bao Long has been honored for consecutive years among Vietnam’s prominent non-life insurers.</p>',
                4,
            ),
        ]
        for slug, page_type, title_vi, title_en, sum_vi, sum_en, content_vi, content_en, order in pages:
            page, _ = StaticPage.objects.update_or_create(
                slug=slug,
                defaults={
                    'page_type': page_type,
                    'title': title_vi,
                    'title_en': title_en,
                    'summary': sum_vi,
                    'summary_en': sum_en,
                    'content': content_vi,
                    'content_en': content_en,
                    'sort_order': order,
                    'is_published': True,
                },
            )
            if not page.banner_image:
                if use_cloudinary and slug in CLOUDINARY_PAGE_BANNERS:
                    page.banner_image = CLOUDINARY_PAGE_BANNERS[slug]
                    page.save(update_fields=['banner_image'])
                elif not use_cloudinary:
                    page.banner_image.save(f'{slug}.png', ContentFile(_make_placeholder_png()), save=True)

        # Hướng dẫn trên trang Cổng tra cứu (BL-6): chỉ tạo khi chưa có, để deploy không ghi đè bản đã sửa trong admin
        StaticPage.objects.get_or_create(
            slug='huong-dan-tra-cuu',
            defaults={
                'page_type': StaticPage.PageType.CUSTOM,
                'title': 'Hướng dẫn tra cứu',
                'title_en': 'Lookup guide',
                'summary': 'Hai cổng mở ở thẻ mới. Chuẩn bị sẵn các thông tin dưới đây trước khi bắt đầu.',
                'summary_en': 'Both portals open in a new tab. Have the details below ready before you start.',
                'content': LOOKUP_GUIDE_VI,
                'content_en': LOOKUP_GUIDE_EN,
                'sort_order': 5,
                'is_published': True,
            },
        )

        core_values = [
            ('Tận tâm', 'Dedicated', 'Đặt quyền lợi và trải nghiệm của khách hàng lên hàng đầu.', 'Customer interests and experience come first.', '🛡️', 1),
            ('Minh bạch', 'Transparent', 'Quy trình bồi thường và công bố thông tin rõ ràng, chuẩn xác.', 'Clear and accurate claim settlement and disclosure.', '⚖️', 2),
            ('Đổi mới', 'Innovative', 'Ứng dụng công nghệ số giúp phục vụ nhanh chóng mọi lúc mọi nơi.', 'Applying digital technology to serve faster anytime, anywhere.', '🚀', 3),
            ('Đồng hành', 'Reliable Partner', 'Sát cánh cùng cá nhân và doanh nghiệp vượt qua mọi rủi ro.', 'Standing beside individuals and businesses through every risk.', '🤝', 4),
        ]
        for title_vi, title_en, desc_vi, desc_en, icon, order in core_values:
            CoreValue.objects.update_or_create(
                title=title_vi,
                defaults={
                    'title_en': title_en,
                    'description': desc_vi,
                    'description_en': desc_en,
                    'icon': icon,
                    'sort_order': order,
                    'is_active': True,
                },
            )

        milestones = [
            (1995, 'Thành lập Công ty Bảo hiểm Nhà Rồng (tiền thân Bảo Long)', 'Founded Nha Rong Insurance (predecessor of Bao Long)', 'Đặt nền móng cho hành trình bảo hiểm phi nhân thọ phục vụ người Việt.', 'Laid the foundation for non-life insurance serving Vietnam.', 'core/banners/banner-nha_l3agqv', 1),
            (2012, 'Chuyển đổi mô hình Tổng công ty Cổ phần', 'Transformed into Joint Stock Corporation', 'Mở rộng mạng lưới chi nhánh và chuẩn hóa quản trị theo thông lệ quốc tế.', 'Expanded branch network and standardized corporate governance.', 'core/banners/banner-binh-an_xz1bz1', 2),
            (2025, 'Chuyển đổi số toàn diện & Nền tảng Kim Long', 'Comprehensive Digital Transformation', 'Hiện đại hóa toàn bộ dịch vụ trực tuyến cho khách hàng cá nhân và doanh nghiệp.', 'Modernized online services for personal and corporate clients.', 'core/banners/banner-suc-khoe-cao-cap_vbwyda', 3),
        ]
        for year, title_vi, title_en, desc_vi, desc_en, cloud_id, order in milestones:
            ms, _ = HistoryMilestone.objects.update_or_create(
                year=year,
                title=title_vi,
                defaults={
                    'title_en': title_en,
                    'description': desc_vi,
                    'description_en': desc_en,
                    'sort_order': order,
                    'is_active': True,
                },
            )
            if not ms.image:
                if use_cloudinary:
                    ms.image = cloud_id
                    ms.save(update_fields=['image'])
                else:
                    ms.image.save(f'milestone-{year}.png', ContentFile(_make_placeholder_png()), save=True)

        leaders = [
            ('Nguyễn Minh Quân', 'Chủ tịch Hội đồng Quản trị', 'Chairman of the Board', Leader.Group.BOD, 'Hơn 20 năm kinh nghiệm điều hành trong lĩnh vực tài chính - bảo hiểm.', 1),
            ('Trần Thị Thanh Hương', 'Tổng Giám đốc', 'Chief Executive Officer', Leader.Group.EXEC, 'Trực tiếp điều hành chiến lược tăng trưởng và chuyển đổi số toàn hệ thống.', 2),
            ('Lê Hoàng Nam', 'Trưởng Ban Kiểm soát', 'Head of Supervisory Board', Leader.Group.SUPERVISORY, 'Giám sát tuân thủ, kiểm toán nội bộ và quản trị rủi ro doanh nghiệp.', 3),
        ]
        for name, pos_vi, pos_en, group, bio, order in leaders:
            Leader.objects.update_or_create(
                full_name=name,
                defaults={
                    'position': pos_vi,
                    'position_en': pos_en,
                    'group': group,
                    'bio': bio,
                    'bio_en': bio,
                    'sort_order': order,
                    'is_active': True,
                },
            )

        awards = [
            (2025, 'Top 10 Doanh nghiệp Bảo hiểm Phi nhân thọ Uy tín', 'Top 10 Reputable Non-life Insurers', 'Vietnam Report', 'core/banners/banner-suc-khoe-toan-dien_xm6uca', 1),
            (2024, 'Thương hiệu Mạnh Việt Nam - Dịch vụ Khách hàng Xuất sắc', 'Strong Brand Vietnam - Customer Excellence', 'VnEconomy', 'core/banners/banner-xe-o-to_wpntjj', 2),
        ]
        for year, title_vi, title_en, org, cloud_id, order in awards:
            aw, _ = Award.objects.update_or_create(
                year=year,
                title=title_vi,
                defaults={
                    'title_en': title_en,
                    'organization': org,
                    'organization_en': org,
                    'sort_order': order,
                    'is_active': True,
                },
            )
            if not aw.image:
                if use_cloudinary:
                    aw.image = cloud_id
                    aw.save(update_fields=['image'])
                else:
                    aw.image.save(f'award-{year}.png', ContentFile(_make_placeholder_png()), save=True)

        self.stdout.write(self.style.SUCCESS('Đã đồng bộ dữ liệu mẫu app pages (song ngữ VI/EN) thành công.'))
