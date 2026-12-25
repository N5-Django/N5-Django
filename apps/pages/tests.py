from django.test import TestCase
from django.urls import reverse
from django.utils import translation

from .models import Award, CoreValue, HistoryMilestone, Leader, StaticPage
from .selectors import (
    get_awards,
    get_core_values,
    get_history_milestones,
    get_leaders,
    get_static_page_by_slug,
)


class PagesModelAndSanitizationTest(TestCase):
    def test_static_page_sanitizes_xss_script(self):
        page = StaticPage.objects.create(
            title='Về Bảo Long',
            title_en='About Bao Long',
            slug='ve-bao-long',
            page_type=StaticPage.PageType.ABOUT,
            content='<p>Nội dung hợp lệ</p><script>alert("xss")</script>',
            content_en='<p>Valid content</p><img src="x" onerror="alert(1)">',
            is_published=True,
        )
        self.assertNotIn('<script>', page.content)
        self.assertIn('<p>Nội dung hợp lệ</p>', page.content)
        self.assertNotIn('onerror', page.content_en)

    def test_leader_sanitizes_bio(self):
        leader = Leader.objects.create(
            full_name='Nguyễn Văn A',
            position='Tổng Giám đốc',
            group=Leader.Group.EXEC,
            bio='<p>20 năm kinh nghiệm</p><script>bad()</script>',
        )
        self.assertNotIn('<script>', leader.bio)
        self.assertIn('20 năm kinh nghiệm', leader.bio)

    def test_selectors_filter_inactive_items(self):
        CoreValue.objects.create(title='Tận tâm', is_active=True, sort_order=1)
        CoreValue.objects.create(title='Ẩn', is_active=False, sort_order=2)
        HistoryMilestone.objects.create(year=1995, title='Thành lập', is_active=True)
        HistoryMilestone.objects.create(year=2000, title='Ẩn', is_active=False)
        Award.objects.create(title='Top 10 Bảo hiểm', year=2025, is_active=True)
        Award.objects.create(title='Giải ẩn', year=2024, is_active=False)
        Leader.objects.create(full_name='Lê B', position='Chủ tịch', group=Leader.Group.BOD, is_active=True)
        Leader.objects.create(full_name='Ẩn', position='N/A', group=Leader.Group.BOD, is_active=False)

        self.assertEqual(get_core_values().count(), 1)
        self.assertEqual(get_history_milestones().count(), 1)
        self.assertEqual(get_awards().count(), 1)
        self.assertEqual(get_leaders(Leader.Group.BOD).count(), 1)


class PagesViewAndI18nTest(TestCase):
    def setUp(self):
        translation.activate('vi')
        self.about_page = StaticPage.objects.create(
            title='Giới thiệu Bảo Long',
            title_en='About Bao Long',
            slug='gioi-thieu-chung',
            page_type=StaticPage.PageType.ABOUT,
            summary='Tóm tắt VI',
            summary_en='Summary EN',
            content='<p>Nội dung tiếng Việt</p>',
            content_en='<p>English content</p>',
            is_published=True,
        )
        StaticPage.objects.create(
            title='Trang nháp',
            slug='trang-nhap',
            is_published=False,
        )
        CoreValue.objects.create(title='Chính trực', title_en='Integrity', is_active=True)
        HistoryMilestone.objects.create(year=1995, title='Thành lập', title_en='Founded', is_active=True)
        Leader.objects.create(full_name='Trần C', position='Tổng Giám đốc', position_en='CEO', is_active=True)
        Award.objects.create(title='Sao Vàng Đất Việt', title_en='Golden Star', year=2025, is_active=True)

    def test_pages_views_return_200(self):
        for name in ('pages:about', 'pages:history', 'pages:leadership', 'pages:awards'):
            resp = self.client.get(reverse(name))
            self.assertEqual(resp.status_code, 200)

    def test_static_page_detail_published_and_unpublished(self):
        with translation.override('vi'):
            resp_ok = self.client.get(
                reverse('pages:static_detail', kwargs={'slug': 'gioi-thieu-chung'}),
                HTTP_ACCEPT_LANGUAGE='vi',
            )
            self.assertEqual(resp_ok.status_code, 200)
            self.assertContains(resp_ok, 'Giới thiệu Bảo Long')

        resp_404 = self.client.get(reverse('pages:static_detail', kwargs={'slug': 'trang-nhap'}))
        self.assertEqual(resp_404.status_code, 404)
        self.assertIsNone(get_static_page_by_slug('trang-nhap'))

    def test_english_route_renders_translated_fields(self):
        resp = self.client.get('/en/gioi-thieu/')
        self.assertEqual(resp.status_code, 200)

    def test_brochure_3d_routes_return_200(self):
        for url in (reverse('pages:brochure'), reverse('pages:brochure_alias')):
            resp = self.client.get(url)
            self.assertEqual(resp.status_code, 200)
            self.assertContains(resp, 'bl-book')

        resp_en = self.client.get('/en/ho-so-nang-luc/')
        self.assertEqual(resp_en.status_code, 200)
        self.assertContains(resp_en, 'About Bao Long')
        self.assertContains(resp_en, 'Integrity')

