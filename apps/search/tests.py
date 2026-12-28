"""Kiểm thử trang tìm kiếm – UC-009, FR-053."""

from datetime import timedelta

from django.template.loader import get_template
from django.templatetags.i18n import BlockTranslateNode, TranslateNode
from django.test import SimpleTestCase, TestCase
from django.urls import reverse
from django.utils import timezone, translation

from apps.news.models import Article, NewsCategory
from apps.pages.models import StaticPage
from apps.products.models import Product, ProductCategory, ProductTab

from .selectors import search_site
from .text import Matcher, clean_query, fold, plain_text


class TextTests(SimpleTestCase):
    def test_clean_query(self):
        self.assertEqual(clean_query('  xe \t  máy '), 'xe máy')
        self.assertEqual(len(clean_query('a' * 500)), 100)
        self.assertEqual(clean_query(None), '')

    def test_fold_keeps_length(self):
        text = 'Đường ĐIỆN: Xe Máy İ ß 😀'
        self.assertEqual(len(fold(text)), len(text))
        self.assertEqual(fold('Đường Điện'), 'duong dien')

    def test_accent_rules(self):
        cases = (
            ('xe may', 'Bảo hiểm Xe Máy', True),
            ('XE MÁY', 'bảo hiểm xe máy', True),
            ('mây', 'xe máy', False),           # gõ có dấu thì phải đúng dấu
            ('thuỷ hoả', 'Thủy kích, hỏa hoạn', True),  # hai cách đặt dấu
            ('thủy', 'Bảo hiểm tàu THUỶ', True),
            ('xe', 'Xem quyền lợi', False),     # từ ngắn khớp trọn từ
            ('insur', 'Travel insurance', True),
            ('xe du lich', 'Bảo hiểm xe máy', False),  # thiếu một từ là không khớp
            ('!!', 'Bảo hiểm!!', False),
            ('.*', 'Bảo hiểm', False),
        )
        for query, text, expected in cases:
            with self.subTest(query=query, text=text):
                self.assertEqual(Matcher(query).matches(text), expected)

    def test_highlight_marks_original_text_and_escapes(self):
        self.assertEqual(Matcher('may').highlight('Xe Máy mới'), 'Xe <mark>Máy</mark> mới')
        self.assertEqual(Matcher('xe may').highlight('Xe Máy, xe'), '<mark>Xe Máy</mark>, <mark>xe</mark>')
        self.assertEqual(
            Matcher('script').highlight('<script>alert("x")</script> & xe'),
            '&lt;<mark>script</mark>&gt;alert(&quot;x&quot;)&lt;/<mark>script</mark>&gt; &amp; xe',
        )

    def test_excerpt_surrounds_keyword(self):
        text = 'mở đầu ' * 60 + 'thủy kích ' + 'phần cuối ' * 60
        excerpt = Matcher('thuy kich').excerpt(text)
        self.assertIn('thủy kích', excerpt)
        self.assertTrue(excerpt.startswith('… ') and excerpt.endswith(' …'))
        self.assertLess(len(excerpt), 200)

    def test_plain_text(self):
        self.assertEqual(plain_text('<p>Quyền&nbsp;lợi</p><p>Phí &amp; <b>giá</b>.</p>'), 'Quyền lợi Phí & giá.')


class SearchPageTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.category = ProductCategory.objects.create(customer_type='PERSONAL', name_vi='Xe cơ giới', name_en='Motor', slug='xe')
        cls.product = cls.make_product('bao-hiem-xe-may', 'Bảo hiểm xe máy', 'Motorbike insurance', summary_vi='Bảo vệ chủ xe.')
        ProductTab.objects.create(product=cls.product, title_vi='Quyền lợi', title_en='Benefits', content_vi='<p>Hỗ trợ cứu hộ</p>', content_en='<p>Towing</p>')
        cls.news = NewsCategory.objects.create(name_vi='Tin Bảo Long', name_en='News', slug='tin')
        cls.article = cls.make_article('tin-xe', 'Tin mới về xe máy', 'Motorbike news')
        cls.page = StaticPage.objects.create(title_vi='Quy định xe máy', title_en='Motorbike rules', slug='quy-dinh', summary_vi='Tóm tắt')
        cls.url = reverse('search:results')

    @classmethod
    def make_product(cls, slug, name_vi, name_en, **extra):
        data = {'category': cls.category, 'slug': slug, 'name_vi': name_vi, 'name_en': name_en,
                'thumbnail': 'products/thumbs/a.jpg', 'status': Product.Status.ACTIVE, **extra}
        return Product.objects.create(**data)

    @classmethod
    def make_article(cls, slug, title_vi, title_en, **extra):
        return Article.objects.create(category=cls.news, slug=slug, title_vi=title_vi, title_en=title_en, **extra)

    def setUp(self):
        translation.activate('vi')
        self.addCleanup(translation.activate, 'vi')

    def counts(self, response):
        return {key: count for key, _label, count in response.context['filters']}

    def test_all_types_with_counts(self):
        response = self.client.get(self.url, {'q': 'xe may'})
        self.assertEqual(self.counts(response), {'': 3, 'san-pham': 1, 'tin-tuc': 1, 'trang': 1})
        self.assertContains(response, 'Bảo hiểm <mark>xe máy</mark>')
        self.assertContains(response, 'products/thumbs/a.jpg')
        for url in ('/san-pham/bao-hiem-xe-may/', '/tin-tuc/tin-xe/', '/trang/quy-dinh/'):
            self.assertContains(response, f'href="{url}"')

    def test_filter_by_type_keeps_counts(self):
        for kind in ('san-pham', 'tin-tuc', 'trang'):
            with self.subTest(kind=kind):
                response = self.client.get(self.url, {'q': 'xe may', 'loai': kind})
                self.assertEqual([item.kind for item in response.context['page_obj']], [kind])
                self.assertEqual(self.counts(response)[''], 3)
        self.assertEqual(self.client.get(self.url, {'q': 'xe may', 'loai': 'la'}).context['kind'], '')

    def test_empty_type_offers_all_results(self):
        self.page.delete()
        response = self.client.get(self.url, {'q': 'xe may', 'loai': 'trang'})
        self.assertContains(response, 'Không có kết quả thuộc loại này.')

    def test_hidden_content_never_appears(self):
        self.make_product('nhap', 'Bí mật nháp', 'Draft', status=Product.Status.DRAFT)
        self.make_article('nhap', 'Bí mật nháp', 'Draft', is_published=False)
        self.make_article('hen-gio', 'Bí mật hẹn giờ', 'Later', published_at=timezone.now() + timedelta(days=1))
        StaticPage.objects.create(title='Bí mật trang', slug='bi-mat', is_published=False)
        ProductTab.objects.create(product=self.product, title_vi='Bí mật tab', title_en='x', content_vi='x', content_en='x', is_active=False)
        self.assertEqual(search_site('bí mật'), [])

    def test_match_inside_detail_shows_that_part(self):
        [item] = search_site('cuu ho')
        self.assertEqual(item.url, '/san-pham/bao-hiem-xe-may/')
        self.assertIn('cứu hộ', item.excerpt)

    def test_title_match_comes_first(self):
        self.make_product('a', 'Bảo hiểm khác', 'Other', summary_vi='Có nhắc quy định', sort_order=0)
        self.assertEqual([item.kind for item in search_site('quy định')], ['trang', 'san-pham'])

    def test_english_search(self):
        response = self.client.get(f'/en{self.url}', {'q': 'motorbike'})
        self.assertEqual(response.context['total'], 3)
        self.assertContains(response, 'Results for “motorbike”')
        self.assertContains(response, 'href="/en/san-pham/bao-hiem-xe-may/"')
        self.assertContains(response, 'Information pages')

    def test_short_empty_and_missing(self):
        self.assertContains(self.client.get(self.url), 'Bạn đang tìm gì?')
        self.assertContains(self.client.get(self.url, {'q': ' x '}), 'Nhập ít nhất 2 ký tự để tìm.')
        response = self.client.get(self.url, {'q': 'khongcogi'})
        self.assertContains(response, 'Chưa tìm thấy nội dung phù hợp')
        self.assertContains(response, 'Xe cơ giới')

    def test_script_in_query_is_escaped(self):
        for query in ('<script>alert(1)</script>', '"><img src=x onerror=alert(1)>', '\x00xe', '%', '(' * 300):
            with self.subTest(query=query):
                response = self.client.get(self.url, {'q': query})
                self.assertEqual(response.status_code, 200)
                self.assertNotContains(response, '<script>alert(1)')
                self.assertNotContains(response, '<img src=x')

    def test_pagination_keeps_query_and_filter(self):
        for number in range(13):
            self.make_product(f'xe-{number}', f'Gói xe & máy {number}', f'Pack {number}')
        response = self.client.get(self.url, {'q': 'xe & máy', 'loai': 'san-pham'})
        self.assertEqual(len(response.context['page_obj']), 12)
        self.assertContains(response, '?q=xe%20%26%20m%C3%A1y&amp;loai=san-pham&amp;page=2')
        self.assertEqual(len(self.client.get(self.url, {'q': 'xe & máy', 'loai': 'san-pham', 'page': 2}).context['page_obj']), 2)
        self.assertEqual(self.client.get(self.url, {'q': 'xe', 'page': 'abc'}).status_code, 200)

    def test_query_count_does_not_grow(self):
        with self.assertNumQueries(4):  # sản phẩm, tab, tin tức, trang
            search_site('xe')

    def test_header_search_box_points_here(self):
        self.assertContains(self.client.get('/'), f'action="{self.url}"')
        self.assertContains(self.client.get('/en/'), f'action="/en{self.url}"')

    def test_about_pages_open_their_own_route(self):
        page = StaticPage(title='Lịch sử', slug='lich-su-hinh-thanh', page_type=StaticPage.PageType.HISTORY)
        self.assertEqual(page.get_absolute_url(), '/gioi-thieu/lich-su/')

    def test_only_get(self):
        self.assertEqual(self.client.post(self.url, {'q': 'xe'}).status_code, 405)


class EnglishCatalogTests(SimpleTestCase):
    def test_every_string_has_english(self):
        nodes = get_template('main/search/results.html').template.nodelist
        strings = {node.filter_expression.var.literal for node in nodes.get_nodes_by_type(TranslateNode)}
        strings |= {node.render_token_list(node.singular)[0] for node in nodes.get_nodes_by_type(BlockTranslateNode)}
        strings |= {'Tìm trên website', 'Sản phẩm', 'Tin tức', 'Trang thông tin', 'Tất cả'}
        with translation.override('en'):
            missing = sorted(text for text in strings if translation.gettext(text) == text)
        self.assertEqual(missing, [], 'Bổ sung vào apps/search/locale/en/LC_MESSAGES/django.po rồi chạy scripts/i18n/compile_po.py')
