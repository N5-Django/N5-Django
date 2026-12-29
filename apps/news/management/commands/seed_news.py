"""Nạp dữ liệu mẫu cho app news (Chuyên mục, Bài viết song ngữ & Loại tài liệu NĐT)."""

import io
from datetime import date, datetime, time, timedelta

from django.conf import settings
from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone
from PIL import Image, ImageDraw

from apps.news.models import Article, InvestorDocType, NewsCategory
from apps.news.selectors import PRODUCT_ANNOUNCEMENT_SLUG

CLOUDINARY_NEWS_THUMBS = {
    'bao-long-ra-mat-nen-tang-so-kim-long': 'core/banners/banner-suc-khoe-cao-cap_vbwyda',
    'uu-dai-bao-hiem-vat-chat-xe-o-to-2026': 'core/banners/banner-xe-o-to_wpntjj',
    'chuong-trinh-an-sinh-cong-dong-bao-long': 'core/banners/banner-binh-an_xz1bz1',
    'bao-long-dong-hanh-cung-doanh-nghiep-xnk': 'core/banners/banner-hang-hoa_jg01sh',
}


# Tin công bố sản phẩm mới (BL-7): tên và ngày theo trang công bố của Bảo Long, phần mô tả là nội dung mẫu.
PRODUCT_ANNOUNCEMENTS = [
    # slug, ngày công bố, tên vi, tên en, tóm tắt vi, tóm tắt en
    ('cong-bo-bao-hiem-tai-nan-thuyen-vien', date(2026, 7, 1),
     'Quy tắc bảo hiểm tai nạn thuyền viên', 'Crew accident insurance rules',
     'Dành cho thuyền viên làm việc trên tàu, trước rủi ro tai nạn trong thời gian làm việc.',
     'For crew members working on board, covering accidents during their work.'),
    ('cong-bo-bao-hiem-buu-kien', date(2026, 7, 1),
     'Điều khoản bảo hiểm bưu kiện', 'Parcel insurance terms',
     'Dành cho người gửi hàng, trước rủi ro mất mát và hư hỏng bưu kiện khi vận chuyển.',
     'For senders, covering loss of or damage to parcels in transit.'),
    ('cong-bo-bao-hiem-rui-ro-khong-gian-mang', date(2022, 11, 23),
     'Bảo hiểm rủi ro không gian mạng', 'Cyber risk insurance',
     'Dành cho tổ chức vận hành hệ thống trực tuyến, trước tổn thất do sự cố an ninh mạng.',
     'For organisations that run online systems, covering losses from cyber security incidents.'),
    ('cong-bo-bao-hiem-tron-goi-doanh-nghiep', date(2022, 11, 23),
     'Bảo hiểm trọn gói dành cho doanh nghiệp', 'Business package insurance',
     'Gộp nhiều nhu cầu bảo hiểm của doanh nghiệp vào một hợp đồng.',
     'Brings several business insurance needs together in one policy.'),
    ('cong-bo-bao-hiem-trach-nhiem-cong-chung-vien', date(2022, 11, 23),
     'Bảo hiểm trách nhiệm nghề nghiệp công chứng viên/ thừa phát lại',
     'Professional liability insurance for notaries and bailiffs',
     'Dành cho công chứng viên và thừa phát lại, trước trách nhiệm phát sinh khi hành nghề.',
     'For notaries and bailiffs, covering liability that arises from their practice.'),
    ('cong-bo-bao-hiem-trach-nhiem-nghe-nghiep-chung', date(2022, 11, 23),
     'Bảo hiểm trách nhiệm nghề nghiệp chung', 'General professional liability insurance',
     'Dành cho tổ chức, cá nhân cung cấp dịch vụ chuyên môn, trước khiếu nại từ khách hàng.',
     'For organisations and individuals that provide professional services, covering client claims.'),
    ('cong-bo-bao-hiem-thiet-bi-thoi-trang', date(2022, 11, 22),
     'Quy tắc bảo hiểm thiết bị thời trang', 'Fashion accessory insurance rules',
     'Dành cho người sở hữu thiết bị thời trang, trước rủi ro hư hỏng ngoài ý muốn.',
     'For owners of fashion accessories, covering accidental damage.'),
    ('cong-bo-bao-hiem-thiet-bi-di-dong', date(2022, 11, 10),
     'Quy tắc bảo hiểm thiết bị di động', 'Mobile device insurance rules',
     'Dành cho người dùng điện thoại, máy tính bảng, trước rủi ro hư hỏng ngoài ý muốn.',
     'For phone and tablet users, covering accidental damage.'),
]


def _make_placeholder_png(color=(13, 43, 82)):
    img = Image.new('RGB', (960, 540), color)
    draw = ImageDraw.Draw(img)
    draw.rectangle([24, 24, 936, 516], outline=(212, 168, 79), width=4)
    buf = io.BytesIO()
    img.save(buf, format='PNG')
    return buf.getvalue()


class Command(BaseCommand):
    help = 'Khởi tạo dữ liệu mẫu Tin tức & Loại tài liệu Nhà đầu tư (song ngữ VI/EN).'

    @transaction.atomic
    def handle(self, *args, **options):
        categories = [
            ('tin-bao-long', 'Tin Bảo Long', 'Bao Long News', 'Tin tức hoạt động và sản phẩm mới của Bảo Long.', 1),
            ('su-kien-cong-dong', 'Sự kiện & Cộng đồng', 'Events & Community', 'Hoạt động an sinh xã hội và sự kiện đồng hành.', 2),
            ('thong-cao-bao-chi', 'Thông cáo báo chí', 'Press Releases', 'Thông báo chính thức từ Tổng công ty.', 3),
        ]
        cat_map = {}
        for slug, name_vi, name_en, desc, order in categories:
            cat, _ = NewsCategory.objects.update_or_create(
                slug=slug,
                defaults={
                    'name': name_vi,
                    'name_en': name_en,
                    'description': desc,
                    'sort_order': order,
                    'is_active': True,
                },
            )
            cat_map[slug] = cat

        now = timezone.now()
        articles = [
            (
                'bao-long-ra-mat-nen-tang-so-kim-long',
                'tin-bao-long',
                'Bảo Long ra mắt trải nghiệm số mới đồng hành cùng khách hàng 2026',
                'Bao Long launches new digital customer experience for 2026',
                'Nền tảng số mới giúp khách hàng tra cứu quyền lợi, chọn gói bảo hiểm phù hợp và gửi yêu cầu tư vấn chỉ trong vài phút.',
                'The new digital platform helps customers review benefits, choose suitable coverage, and request consultation in minutes.',
                '<p>Tổng công ty Cổ phần Bảo hiểm Bảo Long chính thức nâng cấp trải nghiệm dịch vụ trực tuyến, tối ưu quy trình tìm hiểu sản phẩm và hỗ trợ bồi thường nhanh chóng trên toàn quốc.</p>',
                '<p>Bao Long Insurance Corporation officially upgrades its online service experience, streamlining product discovery and nationwide claim support.</p>',
                True,
                0,
            ),
            (
                'uu-dai-bao-hiem-vat-chat-xe-o-to-2026',
                'tin-bao-long',
                'Chủ động bảo vệ xế yêu với gói Bảo hiểm Vật chất xe ô tô toàn diện',
                'Comprehensive motor own-damage protection for every journey',
                'Hỗ trợ cứu hộ 24/7, sửa chữa tại gara chính hãng và quy trình giám định minh bạch trên toàn quốc.',
                '24/7 roadside assistance, authorized garage repairs, and transparent claim assessment nationwide.',
                '<p>Sản phẩm bảo hiểm vật chất xe ô tô của Bảo Long mang đến sự an tâm tối đa trước rủi ro va chạm, thủy kích, cháy nổ và mất cắp toàn bộ.</p>',
                '<p>Bao Long motor own-damage insurance provides comprehensive peace of mind against collision, flood, fire, and total theft.</p>',
                True,
                1,
            ),
            (
                'chuong-trinh-an-sinh-cong-dong-bao-long',
                'su-kien-cong-dong',
                'Bảo Long triển khai chuỗi hoạt động an sinh và chăm sóc sức khỏe cộng đồng',
                'Bao Long expands community welfare and healthcare initiatives',
                'Nhiều chương trình khám sức khỏe và trao tặng học bổng được tổ chức tại các tỉnh, thành phố trên cả nước.',
                'Health checkup programs and scholarship grants held across provinces nationwide.',
                '<p>Bên cạnh hoạt động kinh doanh bảo hiểm phi nhân thọ, Bảo Long luôn chú trọng trách nhiệm xã hội và đóng góp tích cực cho cộng đồng địa phương.</p>',
                '<p>Alongside non-life insurance operations, Bao Long actively invests in social responsibility and local community support.</p>',
                True,
                2,
            ),
            (
                'bao-long-dong-hanh-cung-doanh-nghiep-xnk',
                'thong-cao-bao-chi',
                'Giải pháp bảo hiểm hàng hóa và tài sản cho doanh nghiệp xuất nhập khẩu',
                'Cargo and property insurance solutions for import-export enterprises',
                'Bảo vệ chuỗi cung ứng trước các rủi ro vận tải đường biển, hàng không và kho bãi.',
                'Protecting supply chains against marine, air transit, and warehouse risks.',
                '<p>Bảo Long cung cấp các chương trình bảo hiểm tài sản, kỹ thuật và hàng hóa xuất nhập khẩu thiết kế riêng theo đặc thù từng ngành nghề.</p>',
                '<p>Bao Long delivers tailored property, engineering, and cargo insurance programs for diverse industries.</p>',
                False,
                3,
            ),
        ]

        use_cloudinary = bool(getattr(settings, 'CLOUDINARY_URL', '').strip())
        for slug, cat_slug, title_vi, title_en, sum_vi, sum_en, content_vi, content_en, featured, days_ago in articles:
            article, _ = Article.objects.update_or_create(
                slug=slug,
                defaults={
                    'category': cat_map[cat_slug],
                    'title': title_vi,
                    'title_en': title_en,
                    'summary': sum_vi,
                    'summary_en': sum_en,
                    'content': content_vi,
                    'content_en': content_en,
                    'author_name': 'Ban Truyền thông Bảo Long',
                    'is_featured': featured,
                    'is_published': True,
                    'published_at': now - timedelta(days=days_ago),
                },
            )
            if not article.thumbnail:
                if use_cloudinary and slug in CLOUDINARY_NEWS_THUMBS:
                    article.thumbnail = CLOUDINARY_NEWS_THUMBS[slug]
                    article.save(update_fields=['thumbnail'])
                elif not use_cloudinary:
                    article.thumbnail.save(f'{slug}.png', ContentFile(_make_placeholder_png()), save=True)

        # Công bố sản phẩm mới (BL-7): chỉ tạo khi chưa có, để deploy không ghi đè nội dung đã sửa trong admin
        announcement_category, _ = NewsCategory.objects.get_or_create(
            slug=PRODUCT_ANNOUNCEMENT_SLUG,
            defaults={
                'name': 'Công bố sản phẩm mới',
                'name_en': 'New product announcements',
                'description': 'Quy tắc, điều khoản và sản phẩm bảo hiểm mới được công bố.',
                'description_en': 'Newly announced insurance products, rules and terms.',
                'sort_order': 4,
                'is_active': True,
            },
        )
        for index, (slug, day, title_vi, title_en, sum_vi, sum_en) in enumerate(PRODUCT_ANNOUNCEMENTS):
            Article.objects.get_or_create(
                slug=slug,
                defaults={
                    'category': announcement_category,
                    'title': title_vi,
                    'title_en': title_en,
                    'summary': sum_vi,
                    'summary_en': sum_en,
                    'content': f'<p>{sum_vi}</p><p>Liên hệ Bảo Long qua hotline 1900 545517 để nhận toàn văn quy tắc, điều khoản và được tư vấn.</p>',
                    'content_en': f'<p>{sum_en}</p><p>Call Bao Long on 1900 545517 for the full rules and terms, and for advice.</p>',
                    'author_name': 'Bảo Long',
                    'is_published': True,
                    'published_at': timezone.make_aware(datetime.combine(day, time(9)) - timedelta(minutes=index)),
                },
            )

        doc_types = [
            ('bao-cao-tai-chinh', 'Báo cáo tài chính', 'Financial Statements', 1),
            ('dhdcd', 'Đại hội đồng cổ đông', 'General Meeting of Shareholders', 2),
            ('cong-bo-thong-tin', 'Công bố thông tin', 'Information Disclosure', 3),
        ]
        for slug, name_vi, name_en, order in doc_types:
            InvestorDocType.objects.update_or_create(
                slug=slug,
                defaults={
                    'name': name_vi,
                    'name_en': name_en,
                    'sort_order': order,
                    'is_active': True,
                },
            )

        self.stdout.write(self.style.SUCCESS('Đã đồng bộ dữ liệu mẫu Tin tức & Nhà đầu tư (song ngữ VI/EN) thành công.'))
