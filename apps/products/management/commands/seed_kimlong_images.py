"""Nạp ảnh thật cho trang chủ Kim Long (vòng 10) từ apps/products/seed_images/.

Ảnh cắt từ banner của https://baolonginsurance.com.vn/. Lệnh chỉ điền chỗ còn trống hoặc còn ảnh vẽ tạm của seed_products;
ảnh đã nhập trong Admin thì giữ nguyên, nên chạy lại bao nhiêu lần cũng được. seed_products tự gọi lệnh này ở cuối.
"""

from pathlib import Path

from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand

from apps.core.models import Banner, PageBanner
from apps.products.models import Product

IMAGE_DIR = Path(__file__).resolve().parents[2] / 'seed_images'
PLACEHOLDER_MARK = 'thumbs/seed'  # ảnh vẽ tạm: products/thumbs/seed/…, products/thumbs/seed-v2/…
DEFAULT_CTA = '/san-pham/'        # link chung mà seed_core_data đặt cho mọi banner

PERSONAL, BUSINESS = '/san-pham/ca-nhan/', '/san-pham/doanh-nghiep/'
BANNERS = {
    # tiêu đề banner (seed_core_data): (tệp ảnh, trang sản phẩm đúng chủ đề)
    'Bảo hiểm Nhà tư nhân': ('banner-nha', PERSONAL),
    'Bảo hiểm Sức khỏe Toàn diện': ('banner-suc-khoe-toan-dien', f'{PERSONAL}?danh-muc=bao-hiem-suc-khoe'),
    'Bảo hiểm Xe Ô tô Bảo Long': ('banner-xe-o-to', f'{PERSONAL}?danh-muc=bao-hiem-xe-co-gioi'),
    'Bảo hiểm Du lịch Quốc tế & Nội địa': ('banner-du-lich', f'{PERSONAL}?danh-muc=bao-hiem-du-lich'),
    'Bảo hiểm Sức khỏe Cao cấp': ('banner-suc-khoe-cao-cap', f'{PERSONAL}?danh-muc=bao-hiem-suc-khoe'),
    'Bảo hiểm Bình An': ('banner-bao-tam-an', f'{PERSONAL}?danh-muc=bao-hiem-suc-khoe'),
    'Bảo hiểm Hàng hóa Xuất nhập khẩu': ('banner-hang-hoa', f'{BUSINESS}?danh-muc=bao-hiem-hang-hoa'),
    'Bảo hiểm Xe máy': ('banner-xe-may', f'{PERSONAL}?danh-muc=bao-hiem-xe-co-gioi'),
}
TICKETS = [
    # mã trang, tiêu đề vi, tiêu đề en, tệp ảnh
    ('san-pham-ca-nhan', 'Bảo hiểm cho cá nhân và gia đình', 'Insurance for individuals and families', 've-gia-dinh'),
    ('san-pham-doanh-nghiep', 'Bảo hiểm cho doanh nghiệp', 'Insurance for businesses', 've-doanh-nghiep'),
]
PRODUCTS = [
    # slug, ảnh thẻ 16:10, ảnh đầu trang
    ('bao-hiem-xe-may', 'the-xe-may', 'dau-trang-xe-may'),
    ('bao-hiem-vat-chat-xe-o-to', 'the-xe-o-to', 'dau-trang-xe-o-to'),
    ('bao-hiem-suc-khoe-toan-dien', 'the-suc-khoe', 'dau-trang-suc-khoe'),
    ('bao-hiem-chay-no-bat-buoc', 'the-chay-no', 'dau-trang-chay-no'),
]


class Command(BaseCommand):
    help = 'Nạp ảnh thật cho banner, hai tấm vé và bốn sản phẩm nổi bật của trang chủ. Không ghi đè ảnh đã nhập trong Admin.'

    def handle(self, *args, **options):
        self.done = 0
        for title, (filename, url) in BANNERS.items():
            for banner in Banner.objects.filter(title_vi=title):
                self._fill(banner, 'image', filename)
                if banner.cta_url == DEFAULT_CTA:
                    banner.cta_url = url
                    banner.save(update_fields=['cta_url'])
        for page_key, title_vi, title_en, filename in TICKETS:
            ticket, _ = PageBanner.objects.get_or_create(
                page_key=page_key, defaults={'title': title_vi, 'title_vi': title_vi, 'title_en': title_en})
            self._fill(ticket, 'image', filename)
        for slug, thumbnail, header in PRODUCTS:
            for product in Product.objects.filter(slug=slug):
                self._fill(product, 'thumbnail', thumbnail)
                self._fill(product, 'banner', header)
        self.stdout.write(self.style.SUCCESS(f'Ảnh trang chủ Kim Long: nạp mới {self.done} ảnh.'))

    def _fill(self, instance, field_name, filename):
        current = getattr(instance, field_name)
        if current and PLACEHOLDER_MARK not in current.name:
            return
        old_name = current.name
        try:
            current.save(f'{filename}.webp', ContentFile((IMAGE_DIR / f'{filename}.webp').read_bytes()), save=False)
        except Exception as exc:  # kho ảnh ngoài lỗi thì bỏ qua ảnh đó, không làm hỏng cả lần deploy
            setattr(instance, field_name, old_name)
            self.stderr.write(self.style.WARNING(f'Bỏ qua ảnh {filename} ({exc}).'))
            return
        instance.save(update_fields=[field_name])
        self.done += 1
