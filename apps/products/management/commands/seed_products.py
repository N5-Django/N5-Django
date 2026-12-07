"""Nạp dữ liệu mẫu cho app products (khớp phần seed trong baolong_database_v2_hoanchinh.sql).

Chạy lại nhiều lần không nhân đôi dữ liệu (update_or_create theo slug / tiêu đề).
Ảnh thẻ và tài liệu là tệp minh họa tự sinh trong MEDIA_ROOT nếu chưa có.
"""

import io
import zipfile
from pathlib import Path

from django.conf import settings
from django.core.files.base import ContentFile
from django.core.files.storage import default_storage
from django.core.management.base import BaseCommand
from django.db import transaction

from apps.products.models import Product, ProductCategory, ProductDocument, ProductTab

PERSONAL = ProductCategory.CustomerType.PERSONAL
BUSINESS = ProductCategory.CustomerType.BUSINESS

ROOT_CATEGORIES = [
    # slug, nhóm KH, tên vi, tên en, thứ tự
    ('ca-nhan', PERSONAL, 'Sản phẩm cá nhân', 'Personal products', 1),
    ('doanh-nghiep', BUSINESS, 'Sản phẩm doanh nghiệp', 'Business products', 2),
]

CHILD_CATEGORIES = [
    # slug cha, slug, tên vi, tên en, mô tả vi, thứ tự
    ('ca-nhan', 'bao-hiem-xe-co-gioi', 'Bảo hiểm xe cơ giới', 'Motor vehicle insurance',
     'Bảo hiểm ô tô, xe máy bắt buộc và tự nguyện.', 1),
    ('ca-nhan', 'bao-hiem-suc-khoe', 'Bảo hiểm sức khỏe', 'Health insurance',
     'Chăm sóc sức khỏe, tai nạn cá nhân.', 2),
    ('ca-nhan', 'bao-hiem-du-lich', 'Bảo hiểm du lịch', 'Travel insurance',
     'Bảo vệ hành trình trong nước và quốc tế.', 3),
    ('doanh-nghiep', 'bao-hiem-tai-san', 'Bảo hiểm tài sản', 'Property insurance',
     'Bảo hiểm cháy nổ bắt buộc và mọi rủi ro tài sản.', 1),
    ('doanh-nghiep', 'bao-hiem-hang-hoa', 'Bảo hiểm hàng hóa', 'Cargo insurance',
     'Hàng hóa xuất nhập khẩu, vận chuyển nội địa.', 2),
    ('doanh-nghiep', 'bao-hiem-ky-thuat', 'Bảo hiểm kỹ thuật', 'Engineering insurance',
     'Công trình xây dựng, lắp đặt.', 3),
    ('doanh-nghiep', 'bao-hiem-trach-nhiem', 'Bảo hiểm trách nhiệm', 'Liability insurance',
     'Trách nhiệm công cộng, sản phẩm.', 4),
]

PRODUCTS = [
    # slug danh mục, mã, tên vi, tên en, slug, mô tả vi, nổi bật, bán online, link mua, trạng thái, thứ tự
    ('bao-hiem-xe-co-gioi', 'XCG-01', 'Bảo hiểm bắt buộc TNDS xe máy', 'Compulsory motorbike liability insurance',
     'bao-hiem-xe-may', 'Bảo hiểm trách nhiệm dân sự bắt buộc của chủ xe mô tô, xe máy.',
     True, True, 'https://mua-online.example.vn/xe-may', 'ACTIVE', 1),
    ('bao-hiem-xe-co-gioi', 'XCG-02', 'Bảo hiểm vật chất xe ô tô', 'Motor own damage insurance',
     'bao-hiem-vat-chat-xe-o-to', 'Bồi thường thiệt hại vật chất xe do tai nạn, thiên tai, mất cắp.',
     True, False, None, 'ACTIVE', 2),
    ('bao-hiem-xe-co-gioi', 'XCG-03', 'Bảo hiểm bắt buộc TNDS xe ô tô', 'Compulsory car liability insurance',
     'bao-hiem-tnds-o-to', 'Trách nhiệm dân sự bắt buộc của chủ xe ô tô.',
     False, True, 'https://mua-online.example.vn/o-to', 'ACTIVE', 3),
    ('bao-hiem-suc-khoe', 'SK-01', 'Bảo hiểm sức khỏe toàn diện', 'Comprehensive health insurance',
     'bao-hiem-suc-khoe-toan-dien', 'Chi trả chi phí y tế nội trú, ngoại trú.',
     True, False, None, 'ACTIVE', 1),
    ('bao-hiem-suc-khoe', 'SK-02', 'Bảo hiểm tai nạn con người 24/24', '24/7 personal accident insurance',
     'bao-hiem-tai-nan-24-24', 'Bảo vệ trước rủi ro tai nạn mọi lúc mọi nơi.',
     False, True, 'https://mua-online.example.vn/tai-nan', 'ACTIVE', 2),
    ('bao-hiem-du-lich', 'DL-01', 'Bảo hiểm du lịch quốc tế', 'International travel insurance',
     'bao-hiem-du-lich-quoc-te', 'Chi phí y tế, hành lý, hủy chuyến khi đi nước ngoài.',
     False, True, 'https://mua-online.example.vn/du-lich', 'ACTIVE', 1),
    ('bao-hiem-du-lich', 'DL-02', 'Bảo hiểm du lịch trong nước', 'Domestic travel insurance',
     'bao-hiem-du-lich-trong-nuoc', 'Bảo vệ hành trình du lịch trong nước.',
     False, False, None, 'DRAFT', 2),
    ('bao-hiem-tai-san', 'TS-01', 'Bảo hiểm cháy nổ bắt buộc', 'Compulsory fire insurance',
     'bao-hiem-chay-no-bat-buoc', 'Bảo hiểm bắt buộc cho cơ sở có nguy hiểm về cháy nổ.',
     True, False, None, 'ACTIVE', 1),
    ('bao-hiem-tai-san', 'TS-02', 'Bảo hiểm mọi rủi ro tài sản', 'Property all risks insurance',
     'bao-hiem-moi-rui-ro-tai-san', 'Bảo vệ tài sản trước mọi rủi ro bất ngờ.',
     False, False, None, 'ACTIVE', 2),
    ('bao-hiem-hang-hoa', 'HH-01', 'Bảo hiểm hàng hóa xuất nhập khẩu', 'Import & export cargo insurance',
     'bao-hiem-hang-hoa-xuat-nhap-khau', 'Bảo hiểm hàng hóa vận chuyển quốc tế.',
     False, False, None, 'ACTIVE', 1),
    ('bao-hiem-ky-thuat', 'KT-01', 'Bảo hiểm mọi rủi ro xây dựng', 'Contractors all risks insurance',
     'bao-hiem-moi-rui-ro-xay-dung', 'Bảo hiểm công trình trong quá trình xây dựng.',
     False, False, None, 'ACTIVE', 1),
    ('bao-hiem-trach-nhiem', 'TN-01', 'Bảo hiểm trách nhiệm công cộng', 'Public liability insurance',
     'bao-hiem-trach-nhiem-cong-cong', 'Trách nhiệm pháp lý với bên thứ ba.',
     False, False, None, 'HIDDEN', 1),
]

TABS = [
    # slug sản phẩm, tên vi, tên en, nội dung vi, nội dung en, thứ tự
    ('bao-hiem-xe-may', 'Quyền lợi', 'Benefits',
     '<p>Bồi thường thiệt hại về người và tài sản cho bên thứ ba…</p>',
     '<p>Compensation for third-party bodily injury and property damage…</p>', 1),
    ('bao-hiem-xe-may', 'Đối tượng', 'Eligibility',
     '<p>Chủ xe mô tô, xe máy tham gia giao thông.</p>', '<p>Owners of motorbikes.</p>', 2),
    ('bao-hiem-xe-may', 'Phí bảo hiểm', 'Premium',
     '<p>Theo biểu phí của Bộ Tài chính.</p>', '<p>According to the Ministry of Finance tariff.</p>', 3),
    ('bao-hiem-xe-may', 'Hồ sơ bồi thường', 'Claim documents',
     '<p>Giấy chứng nhận bảo hiểm, giấy tờ xe, biên bản tai nạn…</p>',
     '<p>Insurance certificate, vehicle papers, accident report…</p>', 4),
    ('bao-hiem-xe-may', 'Câu hỏi thường gặp', 'FAQ',
     '<p>Giấy chứng nhận điện tử có giá trị như bản giấy không? – Có.</p>',
     '<p>Is the e-certificate valid? – Yes.</p>', 5),
    ('bao-hiem-chay-no-bat-buoc', 'Quyền lợi', 'Benefits',
     '<p>Bồi thường thiệt hại tài sản do cháy, nổ…</p>',
     '<p>Compensation for property damage caused by fire and explosion…</p>', 1),
    ('bao-hiem-chay-no-bat-buoc', 'Đối tượng', 'Eligibility',
     '<p>Cơ sở có nguy hiểm về cháy nổ theo quy định.</p>', '<p>Facilities with fire and explosion hazards.</p>', 2),
]

DOCUMENTS = [
    # slug sản phẩm, loại, tên vi, tên en, tên tệp, thứ tự
    ('bao-hiem-xe-may', 'RULE', 'Quy tắc bảo hiểm TNDS xe cơ giới', 'Motor liability insurance rules',
     'quy-tac-tnds-xe-co-gioi.pdf', 1),
    ('bao-hiem-xe-may', 'FORM', 'Giấy yêu cầu bồi thường', 'Claim request form', 'giay-yeu-cau-boi-thuong.docx', 2),
    ('bao-hiem-chay-no-bat-buoc', 'RULE', 'Quy tắc bảo hiểm cháy nổ bắt buộc', 'Compulsory fire insurance rules',
     'quy-tac-chay-no-bat-buoc.pdf', 1),
    ('bao-hiem-du-lich-quoc-te', 'BROCHURE', 'Tờ rơi du lịch quốc tế', 'International travel brochure',
     'brochure-du-lich-quoc-te.pdf', 1),
]

SEED_THUMB_DIR = 'products/thumbs/seed'
SEED_DOC_DIR = 'products/documents/seed'


def _placeholder_image(text):
    """Ảnh JPG minh họa 800x500 màu thương hiệu (cần Pillow – đã có trong requirements)."""
    from PIL import Image, ImageDraw

    image = Image.new('RGB', (800, 500), (8, 96, 176))
    draw = ImageDraw.Draw(image)
    draw.rectangle([0, 420, 800, 500], fill=(232, 168, 24))
    draw.text((40, 200), text, fill=(255, 255, 255))
    buffer = io.BytesIO()
    image.save(buffer, format='JPEG', quality=85)
    return buffer.getvalue()


def _placeholder_document(filename, title):
    if filename.endswith('.docx'):
        buffer = io.BytesIO()
        with zipfile.ZipFile(buffer, 'w') as archive:
            archive.writestr('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?><Types/>')
            archive.writestr('README.txt', f'Tai lieu minh hoa: {title}')
        return buffer.getvalue()
    return (
        b'%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n'
        b'2 0 obj<</Type/Pages/Kids[]/Count 0>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n'
    )


class Command(BaseCommand):
    help = 'Nạp dữ liệu mẫu sản phẩm bảo hiểm (danh mục, sản phẩm, tab, tài liệu). Chạy lại không nhân đôi.'

    def add_arguments(self, parser):
        parser.add_argument('--no-files', action='store_true', help='Không sinh ảnh/tệp minh họa trong MEDIA_ROOT.')

    def _ensure_file(self, path, content_factory):
        if not self.make_files or default_storage.exists(path):
            return path
        return default_storage.save(path, ContentFile(content_factory()))

    @transaction.atomic
    def handle(self, *args, **options):
        self.make_files = not options['no_files']
        categories = {}
        for slug, customer_type, name_vi, name_en, order in ROOT_CATEGORIES:
            categories[slug], _ = ProductCategory.objects.update_or_create(
                slug=slug,
                defaults={'customer_type': customer_type, 'parent': None, 'name_vi': name_vi,
                          'name_en': name_en, 'sort_order': order, 'is_active': True},
            )
        for parent_slug, slug, name_vi, name_en, desc_vi, order in CHILD_CATEGORIES:
            parent = categories[parent_slug]
            categories[slug], _ = ProductCategory.objects.update_or_create(
                slug=slug,
                defaults={'customer_type': parent.customer_type, 'parent': parent, 'name_vi': name_vi,
                          'name_en': name_en, 'description_vi': desc_vi, 'sort_order': order, 'is_active': True},
            )

        products = {}
        for (cat_slug, code, name_vi, name_en, slug, summary_vi, featured, online, buy_url,
             status, order) in PRODUCTS:
            thumbnail = self._ensure_file(f'{SEED_THUMB_DIR}/{slug}.jpg', lambda n=name_en: _placeholder_image(n))
            products[slug], _ = Product.objects.update_or_create(
                slug=slug,
                defaults={'category': categories[cat_slug], 'code': code, 'name_vi': name_vi, 'name_en': name_en,
                          'summary_vi': summary_vi, 'thumbnail': thumbnail, 'is_featured': featured,
                          'is_online_sale': online, 'buy_url': buy_url, 'status': status, 'sort_order': order},
            )

        for prod_slug, title_vi, title_en, content_vi, content_en, order in TABS:
            ProductTab.objects.update_or_create(
                product=products[prod_slug], title_vi=title_vi,
                defaults={'title_en': title_en, 'content_vi': content_vi, 'content_en': content_en,
                          'sort_order': order, 'is_active': True},
            )

        for prod_slug, doc_type, title_vi, title_en, filename, order in DOCUMENTS:
            path = self._ensure_file(f'{SEED_DOC_DIR}/{filename}',
                                     lambda f=filename, t=title_en: _placeholder_document(f, t))
            ProductDocument.objects.update_or_create(
                product=products[prod_slug], title_vi=title_vi,
                defaults={'doc_type': doc_type, 'title_en': title_en, 'file': path,
                          'sort_order': order, 'is_active': True},
            )

        media_root = Path(settings.MEDIA_ROOT)
        self.stdout.write(self.style.SUCCESS(
            f'Đã đồng bộ {ProductCategory.objects.count()} danh mục, {Product.objects.count()} sản phẩm, '
            f'{ProductTab.objects.count()} tab, {ProductDocument.objects.count()} tài liệu '
            f'(tệp minh họa: {"có" if self.make_files else "không"}, MEDIA_ROOT={media_root}).'
        ))
