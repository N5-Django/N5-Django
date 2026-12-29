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
from django.core.management import call_command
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

# Mô tả ngắn tiếng Anh theo slug sản phẩm.
PRODUCT_SUMMARIES_EN = {
    'bao-hiem-xe-may': 'Compulsory civil liability insurance for motorbike owners.',
    'bao-hiem-vat-chat-xe-o-to': 'Covers damage to your car from accidents, natural disasters and theft.',
    'bao-hiem-tnds-o-to': 'Compulsory civil liability insurance for car owners.',
    'bao-hiem-suc-khoe-toan-dien': 'Pays inpatient and outpatient medical costs.',
    'bao-hiem-tai-nan-24-24': 'Protection against accidents at any time, anywhere.',
    'bao-hiem-du-lich-quoc-te': 'Medical costs, baggage and trip cancellation when you travel abroad.',
    'bao-hiem-du-lich-trong-nuoc': 'Protection for trips within Vietnam.',
    'bao-hiem-chay-no-bat-buoc': 'Compulsory insurance for premises with fire and explosion hazards.',
    'bao-hiem-moi-rui-ro-tai-san': 'Protects property against unexpected risks.',
    'bao-hiem-hang-hoa-xuat-nhap-khau': 'Insurance for goods in international transit.',
    'bao-hiem-moi-rui-ro-xay-dung': 'Insurance for works during construction.',
    'bao-hiem-trach-nhiem-cong-cong': 'Covers legal liability to third parties.',
}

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

SEED_THUMB_DIR = 'products/thumbs/seed-v2'
SEED_DOC_DIR = 'products/documents/seed'

# Ảnh thật đã tải sẵn lên Cloudinary (fjbp6est) để Staging/Production tự cập nhật khi deploy.
REAL_CLOUDINARY_THUMBS = {
    'bao-hiem-xe-may': 'baolong/products/thumbs/the-xe-may_bxmwdf',
    'bao-hiem-vat-chat-xe-o-to': 'baolong/products/thumbs/the-xe-o-to_fhcb1h',
    'bao-hiem-tnds-o-to': 'baolong/products/thumbs/the-bao-hiem-tnds-o-to_jfed19',
    'bao-hiem-suc-khoe-toan-dien': 'baolong/products/thumbs/the-suc-khoe_rywdde',
    'bao-hiem-tai-nan-24-24': 'baolong/products/thumbs/the-tai-nan-24-24_tgk1ex',
    'bao-hiem-du-lich-quoc-te': 'baolong/products/thumbs/the-du-lich-quoc-te_z8c6lf',
    'bao-hiem-du-lich-trong-nuoc': 'baolong/products/thumbs/the-du-lich-trong-nuoc_cl2gfo',
    'bao-hiem-chay-no-bat-buoc': 'baolong/products/thumbs/the-chay-no_p2ic4j',
    'bao-hiem-moi-rui-ro-tai-san': 'baolong/products/thumbs/the-moi-rui-ro-tai-san_lzzolh',
    'bao-hiem-hang-hoa-xuat-nhap-khau': 'baolong/products/thumbs/the-hang-hoa-xuat-nhap-khau_xe8zps',
    'bao-hiem-moi-rui-ro-xay-dung': 'baolong/products/thumbs/the-moi-rui-ro-xay-dung_tdsidu',
    'bao-hiem-trach-nhiem-cong-cong': 'baolong/products/thumbs/the-trach-nhiem-cong-cong_zvvz3v',
}

# Bảng màu minh họa: xanh Bảo Long, vàng kim, xanh đêm, nền sáng.
_BLUE, _DEEP, _GOLD, _SOFT, _WHITE = (8, 96, 176), (3, 34, 66), (232, 168, 24), (238, 245, 252), (255, 255, 255)
# Nền / hình tròn lớn / vật thể / chi tiết – xoay vòng theo sản phẩm để các ô không giống hệt nhau.
_SCHEMES = [
    (_SOFT, _GOLD, _DEEP, _BLUE),
    (_DEEP, _GOLD, _WHITE, _GOLD),
    (_BLUE, _GOLD, _WHITE, _DEEP),
    (_GOLD, _WHITE, _DEEP, _WHITE),
]


def _draw_motif(draw, motif, ink, accent, s):
    """Vẽ hình phẳng của từng danh mục trên khung 1200x900 (đã nhân hệ số s để khử răng cưa)."""
    def box(x0, y0, x1, y1):
        return [x0 * s, y0 * s, x1 * s, y1 * s]

    def poly(points):
        return [(x * s, y * s) for x, y in points]

    if motif == 'xe-co-gioi':  # xe ô tô nhìn ngang
        draw.rounded_rectangle(box(250, 470, 950, 610), radius=40 * s, fill=ink)
        draw.polygon(poly([(390, 470), (470, 360), (760, 360), (850, 470)]), fill=ink)
        draw.polygon(poly([(495, 455), (545, 385), (640, 385), (640, 455)]), fill=accent)
        draw.polygon(poly([(665, 455), (665, 385), (745, 385), (800, 455)]), fill=accent)
        for cx in (400, 800):
            draw.ellipse(box(cx - 75, 535, cx + 75, 685), fill=ink)
            draw.ellipse(box(cx - 35, 575, cx + 35, 645), fill=accent)
    elif motif == 'suc-khoe':  # chữ thập y tế trong khiên tròn
        draw.ellipse(box(380, 230, 820, 670), fill=ink)
        draw.rectangle(box(555, 320, 645, 580), fill=accent)
        draw.rectangle(box(470, 405, 730, 495), fill=accent)
    elif motif == 'du-lich':  # máy bay cất cánh
        draw.polygon(poly([(260, 600), (880, 330), (960, 330), (930, 380), (330, 640)]), fill=ink)
        draw.polygon(poly([(560, 480), (640, 445), (520, 260), (460, 285)]), fill=ink)
        draw.polygon(poly([(600, 470), (680, 435), (760, 640), (700, 660)]), fill=ink)
        draw.polygon(poly([(330, 600), (380, 580), (330, 480), (295, 495)]), fill=ink)
        draw.rectangle(box(220, 720, 980, 735), fill=accent)
    elif motif == 'tai-san':  # ngôi nhà + mái
        draw.polygon(poly([(300, 450), (600, 220), (900, 450)]), fill=accent)
        draw.rectangle(box(360, 450, 840, 720), fill=ink)
        draw.rectangle(box(550, 560, 650, 720), fill=accent)
        draw.rectangle(box(420, 510, 500, 580), fill=accent)
        draw.rectangle(box(700, 510, 780, 580), fill=accent)
    elif motif == 'hang-hoa':  # tàu chở container
        draw.polygon(poly([(200, 560), (1000, 560), (920, 700), (280, 700)]), fill=ink)
        for i, (x, y) in enumerate([(300, 460), (430, 460), (560, 460), (690, 460), (365, 360), (495, 360),
                                    (625, 360)]):
            draw.rectangle(box(x, y, x + 120, y + 92), fill=accent if i % 2 == 0 else ink)
        draw.rectangle(box(820, 380, 880, 560), fill=ink)
    elif motif == 'ky-thuat':  # cần cẩu công trình
        draw.rectangle(box(420, 200, 470, 740), fill=ink)
        draw.rectangle(box(250, 200, 960, 240), fill=ink)
        draw.rectangle(box(840, 240, 848, 470), fill=ink)
        draw.rectangle(box(790, 470, 900, 560), fill=accent)
        draw.rectangle(box(560, 540, 760, 740), fill=accent)
        draw.rectangle(box(300, 640, 520, 740), fill=ink)
    else:  # trách nhiệm & khác: tấm khiên
        draw.polygon(poly([(600, 210), (830, 290), (810, 520), (600, 700), (390, 520), (370, 290)]), fill=ink)
        draw.polygon(poly([(600, 300), (740, 350), (725, 500), (600, 610)]), fill=accent)


def _placeholder_image(motif, variant):
    """Ảnh JPG 1200x900 minh họa phẳng theo danh mục, màu thương hiệu (Pillow – đã có trong requirements)."""
    from PIL import Image, ImageDraw

    scale = 2
    background, circle, ink, accent = _SCHEMES[variant % len(_SCHEMES)]
    image = Image.new('RGB', (1200 * scale, 900 * scale), background)
    draw = ImageDraw.Draw(image)
    draw.ellipse([800 * scale, -340 * scale, 1420 * scale, 280 * scale], fill=circle)
    _draw_motif(draw, motif, ink, accent, scale)
    image = image.resize((1200, 900), Image.LANCZOS)
    buffer = io.BytesIO()
    image.save(buffer, format='JPEG', quality=88, optimize=True)
    return buffer.getvalue()


def _placeholder_document(filename, title):
    if filename.endswith('.docx'):
        buffer = io.BytesIO()
        with zipfile.ZipFile(buffer, 'w') as archive:
            archive.writestr('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?><Types/>')
            archive.writestr('README.txt', f'Tai lieu minh hoa: {title}')
        return buffer.getvalue()

    from PIL import Image, ImageDraw

    image = Image.new('RGB', (595, 200), _SOFT)
    draw = ImageDraw.Draw(image)
    draw.rectangle([0, 0, 595, 56], fill=_BLUE)
    draw.rectangle([0, 56, 595, 62], fill=_GOLD)
    safe_title = title.encode('ascii', 'ignore').decode('ascii') or 'Bao Long Document'
    draw.text((24, 20), f'BAO LONG - {safe_title[:60]}', fill=_WHITE)
    draw.text((24, 96), 'Sample insurance document generated for seed data.', fill=_DEEP)
    buffer = io.BytesIO()
    image.save(buffer, format='PDF')
    return buffer.getvalue()


class Command(BaseCommand):
    help = 'Nạp dữ liệu mẫu sản phẩm bảo hiểm (danh mục, sản phẩm, tab, tài liệu). Chạy lại không nhân đôi.'

    def add_arguments(self, parser):
        parser.add_argument('--no-files', action='store_true', help='Không sinh ảnh/tệp minh họa trong MEDIA_ROOT.')

    def _ensure_file(self, path, content_factory):
        if not self.make_files or default_storage.exists(path):
            return path
        payload = content_factory()
        try:
            return default_storage.save(path, ContentFile(payload))
        except Exception as exc:
            if not path.lower().endswith(('.jpg', '.jpeg', '.png', '.webp', '.gif')):
                try:
                    from cloudinary_storage.storage import RawMediaCloudinaryStorage

                    raw_storage = RawMediaCloudinaryStorage()
                    if raw_storage.exists(path):
                        return path
                    return raw_storage.save(path, ContentFile(payload))
                except Exception as raw_exc:
                    self.stderr.write(
                        self.style.WARNING(f'Bỏ qua upload {path} lên storage ({raw_exc}).')
                    )
                    return ''
            self.stderr.write(self.style.WARNING(f'Bỏ qua upload {path} lên storage ({exc}).'))
            return ''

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
        use_cloudinary = self.make_files and 'cloudinary' in type(default_storage).__name__.lower()
        for index, (cat_slug, code, name_vi, name_en, slug, summary_vi, featured, online, buy_url,
                    status, order) in enumerate(PRODUCTS):
            motif = cat_slug.removeprefix('bao-hiem-')
            row = Product.objects.filter(slug=slug).values('thumbnail', 'banner').first() or {}
            current = row.get('thumbnail') or ''
            current_banner = row.get('banner') or ''
            if current and SEED_THUMB_DIR not in current:
                thumbnail = current  # ảnh thật (Admin hoặc seed_kimlong_images): deploy lại không được đổi về ảnh vẽ tạm
            elif use_cloudinary and slug in REAL_CLOUDINARY_THUMBS:
                thumbnail = REAL_CLOUDINARY_THUMBS[slug]
            else:
                thumbnail = self._ensure_file(f'{SEED_THUMB_DIR}/{slug}.jpg',
                                              lambda m=motif, v=index: _placeholder_image(m, v))
            defaults = {
                'category': categories[cat_slug], 'code': code, 'name_vi': name_vi, 'name_en': name_en,
                'summary_vi': summary_vi, 'summary_en': PRODUCT_SUMMARIES_EN[slug], 'thumbnail': thumbnail,
                'is_featured': featured, 'is_online_sale': online, 'buy_url': buy_url,
                'status': status, 'sort_order': order,
            }
            if use_cloudinary and slug in REAL_CLOUDINARY_THUMBS and (not current_banner or SEED_THUMB_DIR in current_banner):
                defaults['banner'] = REAL_CLOUDINARY_THUMBS[slug]
            products[slug], _ = Product.objects.update_or_create(slug=slug, defaults=defaults)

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

        if self.make_files:
            call_command('seed_kimlong_images', stdout=self.stdout, stderr=self.stderr)

        media_root = Path(settings.MEDIA_ROOT)
        self.stdout.write(self.style.SUCCESS(
            f'Đã đồng bộ {ProductCategory.objects.count()} danh mục, {Product.objects.count()} sản phẩm, '
            f'{ProductTab.objects.count()} tab, {ProductDocument.objects.count()} tài liệu '
            f'(tệp minh họa: {"có" if self.make_files else "không"}, MEDIA_ROOT={media_root}).'
        ))
