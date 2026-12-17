"""Nạp dữ liệu mẫu cho app news (Chuyên mục, Bài viết song ngữ & Loại tài liệu NĐT)."""

import io
from datetime import timedelta

from django.conf import settings
from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone
from PIL import Image, ImageDraw

from apps.news.models import Article, InvestorDocType, NewsCategory

CLOUDINARY_NEWS_THUMBS = {
    'bao-long-ra-mat-nen-tang-so-kim-long': 'core/banners/banner-suc-khoe-cao-cap_vbwyda',
    'uu-dai-bao-hiem-vat-chat-xe-o-to-2026': 'core/banners/banner-xe-o-to_wpntjj',
    'chuong-trinh-an-sinh-cong-dong-bao-long': 'core/banners/banner-binh-an_xz1bz1',
    'bao-long-dong-hanh-cung-doanh-nghiep-xnk': 'core/banners/banner-hang-hoa_jg01sh',
}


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
