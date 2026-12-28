"""Kiểm thử app products – FR-019 → FR-023, BR-002, BR-008, VR-007, VR-010."""

import shutil
import tempfile
from datetime import timedelta
from io import StringIO

from django.contrib.admin.models import CHANGE, LogEntry
from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.db import IntegrityError, transaction
from django.db.models import ProtectedError
from django.template.loader import get_template
from django.templatetags.i18n import BlockTranslateNode, TranslateNode
from django.test import SimpleTestCase, TestCase, override_settings
from django.urls import reverse
from django.utils import timezone, translation

from apps.core.models import Banner, CTABlock, MenuItem, PageBanner
from apps.news.models import Article, NewsCategory
from apps.news.selectors import PRODUCT_ANNOUNCEMENT_SLUG
from apps.pages.models import StaticPage

from .models import RESERVED_PRODUCT_SLUGS, Product, ProductCategory, ProductDocument, ProductTab
from .selectors import get_category_counts, get_consult_url, get_featured_products, get_related_products
from .templatetags.kimlong_images import fit_width
from .templatetags.localized_links import localize_url, messenger_url
from .validators import validate_https_url, validate_product_document

User = get_user_model()
PDF_BYTES = b'%PDF-1.4\n%%EOF\n'
DOCX_BYTES = b'PK\x03\x04' + b'\x00' * 20
DOC_BYTES = b'\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1' + b'\x00' * 20

MEDIA_ROOT = tempfile.mkdtemp(prefix='bl-products-test-')


def make_category(slug='xe-co-gioi', customer_type='PERSONAL', parent=None, **extra):
    data = {'customer_type': customer_type, 'parent': parent, 'name_vi': slug, 'name_en': slug, 'slug': slug}
    data.update(extra)
    return ProductCategory.objects.create(**data)


def make_product(category, slug='xe-may', status=Product.Status.ACTIVE, **extra):
    data = {
        'category': category,
        'name_vi': f'Sản phẩm {slug}',
        'name_en': f'Product {slug}',
        'slug': slug,
        'thumbnail': 'products/thumbs/test.jpg',
        'status': status,
    }
    data.update(extra)
    return Product.objects.create(**data)


@override_settings(MEDIA_ROOT=MEDIA_ROOT)
class BaseProductsTestCase(TestCase):
    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(MEDIA_ROOT, ignore_errors=True)

    def setUp(self):
        self.root = make_category('ca-nhan-goc')
        self.category = make_category('xe-co-gioi', parent=self.root)


class ValidatorTests(BaseProductsTestCase):
    """VR-007, VR-010."""

    def test_https_url_required(self):
        validate_https_url('https://mua.baolong.vn/xe-may')
        for bad in ('http://mua.baolong.vn', 'ftp://x.vn', 'https://'):
            with self.subTest(url=bad), self.assertRaises(ValidationError):
                validate_https_url(bad)

    def test_document_accepts_pdf_doc_docx(self):
        for name, content in (('quy-tac.pdf', PDF_BYTES), ('mau.docx', DOCX_BYTES), ('cu.doc', DOC_BYTES)):
            with self.subTest(name=name):
                product = make_product(self.category, slug=f'p-{name.replace(".", "-")}')
                doc = ProductDocument(product=product, title_vi='A', title_en='A',
                                      file=SimpleUploadedFile(name, content))
                doc.full_clean()

    def test_document_rejects_wrong_extension(self):
        doc = ProductDocument(product=make_product(self.category), title_vi='A', title_en='A',
                              file=SimpleUploadedFile('virus.exe', b'MZ' + b'\x00' * 10))
        with self.assertRaises(ValidationError) as ctx:
            doc.full_clean()
        self.assertIn('file', ctx.exception.message_dict)

    def test_document_rejects_fake_pdf(self):
        doc = ProductDocument(product=make_product(self.category), title_vi='A', title_en='A',
                              file=SimpleUploadedFile('gia-mao.pdf', b'MZ-not-a-pdf'))
        with self.assertRaises(ValidationError):
            doc.full_clean()

    def test_document_rejects_over_20mb(self):
        big = SimpleUploadedFile('lon.pdf', PDF_BYTES)
        big.size = 20 * 1024 * 1024 + 1
        with self.assertRaises(ValidationError):
            validate_product_document(big)


class ProductModelTests(BaseProductsTestCase):
    def test_online_sale_requires_buy_url_in_clean(self):
        product = Product(category=self.category, name_vi='A', name_en='A', slug='a',
                          thumbnail='t.jpg', is_online_sale=True)
        with self.assertRaises(ValidationError) as ctx:
            product.full_clean()
        self.assertIn('buy_url', ctx.exception.message_dict)

    def test_online_sale_rejects_http_link(self):
        product = Product(category=self.category, name_vi='A', name_en='A', slug='a',
                          thumbnail='t.jpg', is_online_sale=True, buy_url='http://mua.vn')
        with self.assertRaises(ValidationError):
            product.full_clean()

    def test_online_sale_check_constraint_in_database(self):
        with self.assertRaises(IntegrityError), transaction.atomic():
            Product.objects.create(category=self.category, name_vi='A', name_en='A', slug='a',
                                   thumbnail='t.jpg', is_online_sale=True, buy_url='')

    def test_blank_code_saved_as_null_so_unique_not_broken(self):
        make_product(self.category, slug='a', code='')
        make_product(self.category, slug='b', code='')
        self.assertEqual(Product.objects.filter(code__isnull=True).count(), 2)

    def test_reserved_slug_rejected(self):
        product = Product(category=self.category, name_vi='A', name_en='A', slug='ca-nhan', thumbnail='t.jpg')
        with self.assertRaises(ValidationError) as ctx:
            product.full_clean()
        self.assertIn('slug', ctx.exception.message_dict)

    def test_meta_fallback_to_name_and_summary(self):
        product = make_product(self.category, summary_vi='Mô tả ngắn')
        self.assertEqual(product.meta_title(), product.name)
        self.assertEqual(product.meta_description(), 'Mô tả ngắn')

    def test_tab_content_is_sanitized(self):
        product = make_product(self.category)
        tab = ProductTab.objects.create(product=product, title_vi='Quyền lợi', title_en='Benefits',
                                        content_vi='<p>OK</p><script>alert(1)</script>',
                                        content_en='<p onclick="x()">EN</p>')
        tab.refresh_from_db()
        self.assertNotIn('<script', tab.content_vi)
        self.assertNotIn('onclick', tab.content_en)
        self.assertIn('<p>OK</p>', tab.content_vi)


class CategoryRuleTests(BaseProductsTestCase):
    """FR-019, BR-008."""

    def test_third_level_rejected(self):
        level3 = ProductCategory(customer_type='PERSONAL', parent=self.category, name_vi='c3', name_en='c3', slug='c3')
        with self.assertRaises(ValidationError):
            level3.full_clean()

    def test_child_must_match_parent_customer_type(self):
        child = ProductCategory(customer_type='BUSINESS', parent=self.root, name_vi='x', name_en='x', slug='x')
        with self.assertRaises(ValidationError) as ctx:
            child.full_clean()
        self.assertIn('customer_type', ctx.exception.message_dict)

    def test_parent_with_children_cannot_become_child(self):
        other_root = make_category('goc-khac')
        self.root.parent = other_root
        with self.assertRaises(ValidationError):
            self.root.full_clean()

    def test_delete_category_with_products_is_protected(self):
        make_product(self.category)
        with self.assertRaises(ProtectedError):
            self.category.delete()

    def test_delete_parent_with_children_is_protected(self):
        with self.assertRaises(ProtectedError):
            self.root.delete()

    def test_delete_product_cascades_tabs_and_documents(self):
        product = make_product(self.category)
        ProductTab.objects.create(product=product, title_vi='T', title_en='T', content_vi='c', content_en='c')
        ProductDocument.objects.create(product=product, title_vi='D', title_en='D', file='products/a.pdf')
        product.delete()
        self.assertEqual(ProductTab.objects.count(), 0)
        self.assertEqual(ProductDocument.objects.count(), 0)


class SelectorTests(BaseProductsTestCase):
    def test_visible_only_active_in_active_categories(self):
        active = make_product(self.category, slug='active')
        make_product(self.category, slug='draft', status=Product.Status.DRAFT)
        make_product(self.category, slug='hidden', status=Product.Status.HIDDEN)
        off_category = make_category('tat', parent=self.root, is_active=False)
        make_product(off_category, slug='trong-danh-muc-tat')
        self.assertEqual(list(Product.objects.visible()), [active])

    def test_parent_category_off_hides_products(self):
        make_product(self.category)
        self.root.is_active = False
        self.root.save()
        self.assertFalse(Product.objects.visible().exists())

    def test_related_max_four_excluding_self(self):
        products = [make_product(self.category, slug=f'p{i}', sort_order=i) for i in range(6)]
        related = list(get_related_products(products[0]))
        self.assertEqual(len(related), 4)
        self.assertNotIn(products[0], related)

    def test_featured(self):
        featured = make_product(self.category, slug='noi-bat', is_featured=True)
        make_product(self.category, slug='thuong')
        self.assertEqual(list(get_featured_products()), [featured])

    def test_consult_url_contains_product(self):
        product = make_product(self.category)
        self.assertEqual(get_consult_url(product), '/lien-he/?loai=CONSULT&san-pham=xe-may')


class PublicViewTests(BaseProductsTestCase):
    """FR-022, FR-023 – API-003, API-004."""

    def test_root_redirects_to_personal(self):
        response = self.client.get('/san-pham/')
        self.assertRedirects(response, '/san-pham/ca-nhan/', fetch_redirect_response=False)

    def test_list_shows_only_visible_products_of_customer_type(self):
        make_product(self.category, slug='hien')
        make_product(self.category, slug='nhap', status=Product.Status.DRAFT)
        business = make_category('tai-san', customer_type='BUSINESS', parent=make_category('dn-goc', 'BUSINESS'))
        make_product(business, slug='doanh-nghiep-sp')
        response = self.client.get(reverse('products:list', kwargs={'customer_path': 'ca-nhan'}))
        self.assertEqual(response.status_code, 200)
        self.assertEqual([p.slug for p in response.context['products']], ['hien'])

    def test_list_filters_by_parent_category_including_children(self):
        make_product(self.category, slug='con')
        other = make_category('suc-khoe', parent=self.root)
        make_product(other, slug='khac')
        url = reverse('products:list', kwargs={'customer_path': 'ca-nhan'})
        response = self.client.get(url, {'danh-muc': self.category.slug})
        self.assertEqual([p.slug for p in response.context['products']], ['con'])
        response = self.client.get(url, {'danh-muc': self.root.slug})
        self.assertEqual(sorted(p.slug for p in response.context['products']), ['con', 'khac'])

    def test_list_unknown_category_returns_404(self):
        url = reverse('products:list', kwargs={'customer_path': 'ca-nhan'})
        self.assertEqual(self.client.get(url, {'danh-muc': 'khong-co'}).status_code, 404)

    def test_list_category_of_other_customer_type_returns_404(self):
        business_root = make_category('dn-goc', 'BUSINESS')
        url = reverse('products:list', kwargs={'customer_path': 'ca-nhan'})
        self.assertEqual(self.client.get(url, {'danh-muc': business_root.slug}).status_code, 404)

    def test_list_paginates_12_per_page(self):
        for i in range(13):
            make_product(self.category, slug=f'sp-{i}', sort_order=i)
        url = reverse('products:list', kwargs={'customer_path': 'ca-nhan'})
        first = self.client.get(url)
        self.assertEqual(len(first.context['products']), 12)
        second = self.client.get(url, {'page': 2})
        self.assertEqual(len(second.context['products']), 1)

    def test_detail_active_product(self):
        product = make_product(self.category, is_online_sale=True, buy_url='https://mua.vn/xe-may')
        ProductTab.objects.create(product=product, title_vi='Quyền lợi', title_en='Benefits',
                                  content_vi='<p>QL</p>', content_en='<p>B</p>', sort_order=1)
        ProductTab.objects.create(product=product, title_vi='Ẩn', title_en='Hidden', content_vi='x',
                                  content_en='x', is_active=False)
        ProductDocument.objects.create(product=product, title_vi='Quy tắc', title_en='Rules', file='products/q.pdf')
        response = self.client.get(product.get_absolute_url())
        self.assertEqual(response.status_code, 200)
        self.assertEqual([t.title for t in response.context['tabs']], ['Quyền lợi'])
        self.assertEqual(len(response.context['documents']), 1)
        self.assertContains(response, 'https://mua.vn/xe-may')
        self.assertContains(response, 'target="_blank"')
        self.assertContains(response, 'loai=CONSULT&amp;san-pham=xe-may')

    def test_detail_hidden_draft_or_category_off_returns_404(self):
        draft = make_product(self.category, slug='nhap', status=Product.Status.DRAFT)
        hidden = make_product(self.category, slug='an', status=Product.Status.HIDDEN)
        off = make_product(make_category('tat', parent=self.root, is_active=False), slug='tat-dm')
        for product in (draft, hidden, off):
            with self.subTest(slug=product.slug):
                self.assertEqual(self.client.get(product.get_absolute_url()).status_code, 404)

    def test_detail_english_uses_english_name(self):
        product = make_product(self.category)
        response = self.client.get(f'/en/san-pham/{product.slug}/')
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'Product xe-may')


class RedesignViewTests(BaseProductsTestCase):
    """Giao diện mới (12/2026): bộ chọn danh mục, ô nổi bật, ảnh mở đầu, nút Cài đặt giao diện."""

    def setUp(self):
        super().setUp()
        self.url = reverse('products:list', kwargs={'customer_path': 'ca-nhan'})

    def test_category_counts_include_children(self):
        other = make_category('suc-khoe', parent=self.root)
        make_product(self.category, slug='a')
        make_product(self.category, slug='b')
        make_product(other, slug='c')
        make_product(other, slug='nhap', status=Product.Status.DRAFT)
        counts = get_category_counts('PERSONAL')
        self.assertEqual(counts[self.category.id], 2)
        self.assertEqual(counts[other.id], 1)
        self.assertEqual(counts[self.root.id], 3)

    def test_chooser_lists_only_categories_with_products(self):
        make_product(self.category, slug='a')
        make_category('trong', parent=self.root)
        response = self.client.get(self.url)
        self.assertContains(response, f'?danh-muc={self.category.slug}')
        self.assertNotContains(response, '?danh-muc=trong')
        self.assertContains(response, 'data-pd-filter', count=2)

    def test_featured_product_shown_once_on_first_unfiltered_page(self):
        make_product(self.category, slug='thuong', sort_order=1)
        featured = make_product(self.category, slug='noi-bat', sort_order=2, is_featured=True)
        response = self.client.get(self.url)
        self.assertEqual(response.context['featured_product'], featured)
        self.assertEqual([p.slug for p in response.context['grid_products']], ['thuong'])
        self.assertEqual(response.context['total_products'], 2)
        self.assertEqual(response.context['hero_products'][0], featured)

    def test_filtered_page_has_no_featured_split(self):
        make_product(self.category, slug='noi-bat', is_featured=True)
        response = self.client.get(self.url, {'danh-muc': self.category.slug})
        self.assertIsNone(response.context['featured_product'])
        self.assertEqual(len(response.context['grid_products']), 1)

    def test_empty_list_shows_empty_state(self):
        response = self.client.get(self.url)
        self.assertContains(response, 'Chưa có sản phẩm trong danh mục này.')

    def test_theme_switcher_on_both_pages(self):
        product = make_product(self.category)
        self.addCleanup(translation.activate, 'vi')  # trang /en/ đổi ngôn ngữ của luồng test
        for url in (self.url, product.get_absolute_url(), f'/en{self.url}'):
            with self.subTest(url=url):
                response = self.client.get(url)
                self.assertContains(response, 'data-pd-settings')
                for theme in ('light', 'dark', 'royal', 'contrast', 'system'):
                    self.assertContains(response, f'name="pd-theme" value="{theme}"')
                self.assertContains(response, 'data-pd-motion-toggle')

    def test_detail_has_consult_band_and_subnav(self):
        product = make_product(self.category)
        response = self.client.get(product.get_absolute_url())
        self.assertContains(response, 'data-pd-subnav')
        self.assertContains(response, 'id="pd-consult-title"')


class EnglishInterfaceTests(BaseProductsTestCase):
    """Bấm EN: chữ giao diện đổi sang tiếng Anh và bấm liên kết không bị đưa về trang tiếng Việt."""

    def setUp(self):
        super().setUp()
        self.addCleanup(translation.activate, 'vi')

    def test_home_banner_is_english(self):
        response = self.client.get('/en/')
        self.assertContains(response, 'Kept safe, like a dragon’s pearl.')
        self.assertNotContains(response, 'Giữ bình an')
        self.assertContains(self.client.get('/'), 'Giữ bình an, như rồng giữ ngọc.')

    def test_home_links_keep_english(self):
        MenuItem.objects.create(title_vi='Giới thiệu', title_en='About us', url='/gioi-thieu', position=MenuItem.Position.HEADER)
        response = self.client.get('/en/')
        for url in ('/en/san-pham/ca-nhan/', '/en/san-pham/doanh-nghiep/', '/en/gioi-thieu/', '/en/boi-thuong/', '/en/mang-luoi/'):
            self.assertContains(response, f'href="{url}"')
        self.assertNotContains(response, 'href="/san-pham/')
        self.assertContains(self.client.get('/'), 'href="/gioi-thieu"')


class HomeBannerTests(BaseProductsTestCase):
    """Khung tranh ở banner trang chủ lấy ảnh từ Admin; chưa có ảnh thì hiện lại tiêu đề chữ, không để khung trống."""

    def test_title_returns_when_no_banner_has_image(self):
        Banner.objects.create(title='Chưa có ảnh', placement=Banner.Placement.HOME_HERO)
        response = self.client.get('/')
        self.assertNotContains(response, 'data-kl-tranh-dai')
        self.assertContains(response, 'class="kl-hero__title"')

    def test_only_banners_with_image_are_shown(self):
        Banner.objects.create(title='Chưa có ảnh', placement=Banner.Placement.HOME_HERO)
        Banner.objects.create(title='Quảng bá', placement=Banner.Placement.HOME_PROMO, image='core/banners/a.webp', cta_url='/san-pham/ca-nhan/')
        response = self.client.get('/')
        self.assertContains(response, 'class="kl-tranh__o"', count=1)
        self.assertContains(response, 'data-ten="Quảng bá"')
        self.assertContains(self.client.get('/en/'), 'href="/en/san-pham/ca-nhan/"')

    def test_ticket_uses_page_banner(self):
        PageBanner.objects.create(page_key='san-pham-ca-nhan', title='Vé', image='core/page_banners/ve.webp')
        self.assertContains(self.client.get('/'), 'core/page_banners/ve.webp')


class HomeLinkFilterTests(SimpleTestCase):
    def test_cloudinary_image_is_resized(self):
        url = 'https://res.cloudinary.com/demo/image/upload/v1/baolong/a'
        self.assertEqual(fit_width(url, 1920), 'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_limit,w_1920/v1/baolong/a')
        self.assertEqual(fit_width('/media/a.webp', 1920), '/media/a.webp')
        self.assertEqual(fit_width(None, 1920), '')

    def test_messenger_link_from_facebook_page(self):
        cases = {
            'https://www.facebook.com/baohiembaolong/': 'https://m.me/baohiembaolong',
            'https://www.facebook.com/profile.php?id=123': 'https://m.me/123',
            'https://m.me/baolong': 'https://m.me/baolong',
            'https://example.com/baolong': '',
            '//[hỏng': '',
            None: '',
        }
        for url, expected in cases.items():
            with self.subTest(url=url):
                self.assertEqual(messenger_url(url), expected)


class LocalizeUrlTests(SimpleTestCase):
    def test_vietnamese_urls_untouched(self):
        with translation.override('vi'):
            for url in ('/gioi-thieu', '//[go-hong'):
                self.assertEqual(localize_url(url), url)

    def test_english_prefix_added_only_to_existing_pages(self):
        cases = {
            '/': '/en/',
            '/gioi-thieu': '/en/gioi-thieu/',
            '/san-pham/ca-nhan/?danh-muc=xe#ket-qua': '/en/san-pham/ca-nhan/?danh-muc=xe#ket-qua',
            '/tra-cuu/khong-co': '/tra-cuu/khong-co',
            '/media/quy-tac.pdf': '/media/quy-tac.pdf',
            'https://zalo.me/baolong': 'https://zalo.me/baolong',
            '//cdn.example.com/a.js': '//cdn.example.com/a.js',
            '//[go-hong': '//[go-hong',
            'tel:1900545517': 'tel:1900545517',
            '#': '#',
            '': '',
        }
        with translation.override('en'):
            for url, expected in cases.items():
                with self.subTest(url=url):
                    self.assertEqual(localize_url(url), expected)


class EnglishCatalogTests(SimpleTestCase):
    """Sửa chữ tiếng Việt trong template mà quên bản tiếng Anh thì test này chỉ ra đúng chuỗi còn thiếu."""

    TEMPLATES = (
        'main/home.html',
        'blocks/lien_he_nhanh.html',
        'blocks/phien_ban.html',
        'main/products/product_list.html',
        'main/products/product_detail.html',
        'main/products/_stack_card.html',
        'main/products/_theme_switcher.html',
        'main/products/_group_nav.html',
        'main/products/_kl_card.html',
        'main/products/digital_products.html',
        'main/products/new_announcements.html',
    )

    def test_every_string_has_english(self):
        missing = []
        with translation.override('en'):
            for name in self.TEMPLATES:
                nodes = get_template(name).template.nodelist
                strings = {node.filter_expression.var.literal for node in nodes.get_nodes_by_type(TranslateNode)}
                strings |= {node.render_token_list(node.singular)[0] for node in nodes.get_nodes_by_type(BlockTranslateNode)}
                missing += [f'{name}: {text}' for text in sorted(strings) if translation.gettext(text) == text]
        self.assertEqual(missing, [], 'Bổ sung vào apps/products/locale/en/LC_MESSAGES/django.po rồi chạy scripts/i18n/compile_po.py')


class AdminTests(BaseProductsTestCase):
    def setUp(self):
        super().setUp()
        self.admin = User.objects.create_superuser('admin_test', 'admin@example.com', 'Test-Pass-123')
        self.client.force_login(self.admin)

    def test_admin_pages_load(self):
        product = make_product(self.category)
        for url in (
            reverse('admin:products_productcategory_changelist'),
            reverse('admin:products_productcategory_add'),
            reverse('admin:products_product_changelist'),
            reverse('admin:products_product_add'),
            reverse('admin:products_product_change', args=[product.pk]),
        ):
            with self.subTest(url=url):
                self.assertEqual(self.client.get(url).status_code, 200)

    def test_admin_search_and_filter(self):
        make_product(self.category, slug='tim-thay', code='XCG-99')
        url = reverse('admin:products_product_changelist')
        response = self.client.get(url, {'q': 'XCG-99'})
        self.assertEqual(response.context['cl'].result_count, 1)
        response = self.client.get(url, {'status__exact': 'DRAFT'})
        self.assertEqual(response.context['cl'].result_count, 0)

    def test_publish_and_hide_actions_write_log(self):
        product = make_product(self.category, status=Product.Status.DRAFT)
        url = reverse('admin:products_product_changelist')
        self.client.post(url, {'action': 'make_active', '_selected_action': [product.pk]})
        product.refresh_from_db()
        self.assertEqual(product.status, Product.Status.ACTIVE)
        self.client.post(url, {'action': 'make_hidden', '_selected_action': [product.pk]})
        product.refresh_from_db()
        self.assertEqual(product.status, Product.Status.HIDDEN)
        self.assertEqual(LogEntry.objects.filter(object_id=str(product.pk), action_flag=CHANGE).count(), 2)

    def test_delete_protected_category_shows_message_not_500(self):
        make_product(self.category)
        url = reverse('admin:products_productcategory_delete', args=[self.category.pk])
        response = self.client.post(url, {'post': 'yes'})
        self.assertEqual(response.status_code, 200)
        self.assertTrue(ProductCategory.objects.filter(pk=self.category.pk).exists())

    def test_parent_choices_limited_to_level_one(self):
        response = self.client.get(reverse('admin:products_productcategory_add'))
        choices = list(response.context['adminform'].form.fields['parent'].queryset)
        self.assertIn(self.root, choices)
        self.assertNotIn(self.category, choices)


class SeedCommandTests(BaseProductsTestCase):
    def test_seed_is_idempotent(self):
        call_command('seed_products', '--no-files', verbosity=0)
        counts = (ProductCategory.objects.count(), Product.objects.count(),
                  ProductTab.objects.count(), ProductDocument.objects.count())
        call_command('seed_products', '--no-files', verbosity=0)
        self.assertEqual(counts, (ProductCategory.objects.count(), Product.objects.count(),
                                  ProductTab.objects.count(), ProductDocument.objects.count()))
        # 2 danh mục có sẵn trong setUp + 9 danh mục mẫu; 12 sản phẩm, 7 tab, 4 tài liệu.
        self.assertEqual(counts, (11, 12, 7, 4))
        self.assertEqual(Product.objects.visible().filter(category__customer_type='PERSONAL').count(), 6)

    def test_real_images_fill_gaps_and_keep_admin_uploads(self):
        call_command('seed_products', '--no-files', verbosity=0)
        empty = Banner.objects.create(title='Bảo hiểm Xe máy', placement=Banner.Placement.HOME_PROMO, cta_url='/san-pham/')
        uploaded = Banner.objects.create(title='Bảo hiểm Bình An', placement=Banner.Placement.HOME_PROMO, image='core/banners/cua-admin.webp', cta_url='/tin-tuc/')
        Product.objects.filter(slug='bao-hiem-chay-no-bat-buoc').update(thumbnail='products/thumbs/cua-admin.webp')
        call_command('seed_kimlong_images', stdout=StringIO())
        call_command('seed_products', '--no-files', stdout=StringIO())  # deploy lại: ảnh thật không bị đổi về ảnh vẽ tạm

        empty.refresh_from_db()
        uploaded.refresh_from_db()
        self.assertIn('banner-xe-may', empty.image.name)
        self.assertEqual(empty.cta_url, '/san-pham/ca-nhan/?danh-muc=bao-hiem-xe-co-gioi')
        self.assertEqual((uploaded.image.name, uploaded.cta_url), ('core/banners/cua-admin.webp', '/tin-tuc/'))
        self.assertIn('the-xe-may', Product.objects.get(slug='bao-hiem-xe-may').thumbnail.name)
        self.assertIn('dau-trang-xe-may', Product.objects.get(slug='bao-hiem-xe-may').banner.name)
        self.assertEqual(Product.objects.get(slug='bao-hiem-chay-no-bat-buoc').thumbnail.name, 'products/thumbs/cua-admin.webp')
        self.assertIn('ve-gia-dinh', PageBanner.objects.get(page_key='san-pham-ca-nhan').image.name)

        name = empty.image.name
        call_command('seed_kimlong_images', stdout=StringIO())
        empty.refresh_from_db()
        self.assertEqual(empty.image.name, name)


class DigitalProductsPageTests(BaseProductsTestCase):
    """BL-7: /san-pham/san-pham-tren-moi-truong-mang/."""

    URL = '/san-pham/san-pham-tren-moi-truong-mang/'

    def test_only_visible_online_products(self):
        online = make_product(self.category, 'online', is_online_sale=True, buy_url='https://mua.example.vn/x')
        make_product(self.category, 'noi-bat', is_featured=True)
        make_product(self.category, 'nhap', Product.Status.DRAFT, is_online_sale=True, buy_url='https://mua.example.vn/y')
        resp = self.client.get(self.URL)
        self.assertEqual(list(resp.context['online_products']), [online])
        self.assertContains(resp, 'href="https://mua.example.vn/x" target="_blank" rel="noopener"')

    def test_content_comes_from_admin(self):
        PageBanner.objects.create(page_key='digital-products', title='Đầu trang ABC', title_en='Header ABC')
        block = CTABlock.objects.create(
            block_key='digital_terms', title='Trụ cột ABC', title_en='Pillar ABC', primary_label='Đọc', primary_label_en='Read', primary_url='/lien-he/'
        )
        resp = self.client.get(self.URL)
        self.assertContains(resp, 'Đầu trang ABC')
        self.assertContains(resp, 'Trụ cột ABC')
        resp = self.client.get(f'/en{self.URL}')
        for text in ('Header ABC', 'Pillar ABC', 'Products you can buy online', 'href="/en/lien-he/">Read'):
            self.assertContains(resp, text)
        CTABlock.objects.filter(pk=block.pk).update(is_active=False)
        self.assertNotContains(self.client.get(self.URL), 'Trụ cột ABC')

    def test_empty_page_still_works(self):
        self.assertContains(self.client.get(self.URL), 'Hiện chưa có sản phẩm bán online.')


class NewAnnouncementsPageTests(BaseProductsTestCase):
    """BL-7: /san-pham/cong-bo-san-pham-moi/."""

    URL = '/san-pham/cong-bo-san-pham-moi/'

    def setUp(self):
        super().setUp()
        self.news = NewsCategory.objects.create(name='Công bố', slug=PRODUCT_ANNOUNCEMENT_SLUG)

    def make_article(self, slug, days_ago=1, **extra):
        data = {'category': self.news, 'title': f'Tin {slug}', 'title_en': f'News {slug}', 'slug': slug,
                'published_at': timezone.now() - timedelta(days=days_ago)}
        return Article.objects.create(**{**data, **extra})

    def test_newest_first_and_only_published_announcements(self):
        old = self.make_article('cu', 30)
        new = self.make_article('moi', 2)
        self.make_article('ban-nhap', is_published=False)
        self.make_article('hen-gio', -3)
        self.make_article('tin-khac', category=NewsCategory.objects.create(name='Khác', slug='khac'))
        resp = self.client.get(self.URL)
        self.assertEqual((resp.context['lead_article'], resp.context['articles']), (new, [old]))
        self.assertContains(resp, timezone.localtime(new.published_at).strftime('<b>%d/%m</b> <span>%Y</span>'))
        for hidden in ('Tin ban-nhap', 'Tin hen-gio', 'Tin tin-khac'):
            self.assertNotContains(resp, hidden)
        self.assertContains(self.client.get(f'/en{self.URL}'), 'News moi')

    def test_pagination(self):
        for index in range(11):
            self.make_article(f'so-{index}', index + 1)
        first = self.client.get(self.URL)
        self.assertEqual(len(first.context['articles']), 8)
        second = self.client.get(self.URL, {'page': 2})
        self.assertIsNone(second.context['lead_article'])
        self.assertEqual([item.slug for item in second.context['articles']], ['so-9', 'so-10'])
        self.assertEqual(self.client.get(self.URL, {'page': 'abc'}).status_code, 200)

    def test_empty_page_still_works(self):
        self.assertContains(self.client.get(self.URL), 'Chưa có tin công bố nào.')


class ProductGroupNavTests(BaseProductsTestCase):
    def test_every_group_page_links_to_the_others(self):
        paths = ('/san-pham/ca-nhan/', '/san-pham/doanh-nghiep/', DigitalProductsPageTests.URL, NewAnnouncementsPageTests.URL)
        for page in paths:
            resp = self.client.get(page)
            for target in paths:
                with self.subTest(page=page, target=target):
                    self.assertContains(resp, f'href="{target}"')

    def test_fixed_urls_cannot_be_product_slugs(self):
        for slug in RESERVED_PRODUCT_SLUGS:
            with self.subTest(slug=slug), self.assertRaises(ValidationError):
                Product(category=self.category, name='X', slug=slug).clean()


class Bl7SeedTests(BaseProductsTestCase):
    def test_seed_twice_keeps_admin_edits(self):
        def seed():
            for command in ('seed_core_data', 'seed_news', 'seed_pages'):
                call_command(command, stdout=StringIO())

        seed()
        announcements = Article.objects.filter(category__slug=PRODUCT_ANNOUNCEMENT_SLUG)
        self.assertEqual(announcements.count(), 8)
        CTABlock.objects.filter(block_key='digital_supply').update(title_vi='Trụ cột đã sửa')
        PageBanner.objects.filter(page_key='new-products').update(title_vi='Đầu trang đã sửa')
        StaticPage.objects.filter(slug='cung-cap-san-pham-online').update(summary_vi='Tóm tắt đã sửa')
        announcements.filter(slug='cong-bo-bao-hiem-buu-kien').update(title_vi='Tin đã sửa')
        seed()
        self.assertEqual(announcements.count(), 8)
        self.assertContains(self.client.get(DigitalProductsPageTests.URL), 'Trụ cột đã sửa')
        resp = self.client.get(NewAnnouncementsPageTests.URL)
        self.assertContains(resp, 'Đầu trang đã sửa')
        self.assertContains(resp, 'Tin đã sửa')
        self.assertContains(self.client.get('/trang/cung-cap-san-pham-online/'), 'Tóm tắt đã sửa')
        for block in CTABlock.objects.filter(block_key__startswith='digital_'):
            self.assertEqual(self.client.get(block.primary_url).status_code, 200, block.primary_url)
