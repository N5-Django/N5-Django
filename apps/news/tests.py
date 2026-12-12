from django.core.exceptions import ValidationError
from django.core.files.uploadedfile import SimpleUploadedFile
from django.db.models import ProtectedError
from django.test import TestCase
from django.urls import reverse
from django.utils import translation

from .models import Article, InvestorDocType, InvestorDocument, NewsCategory
from .selectors import get_article_by_slug, get_investor_documents, get_published_articles


class NewsModelAndSecurityTest(TestCase):
    def setUp(self):
        translation.activate('vi')
        self.category = NewsCategory.objects.create(
            name='Tin Bảo Long',
            name_en='Bao Long News',
            slug='tin-bao-long',
        )
        self.doc_type = InvestorDocType.objects.create(
            name='Báo cáo tài chính',
            name_en='Financial Reports',
            slug='bao-cao-tai-chinh',
        )

    def test_article_sanitizes_xss_html(self):
        article = Article.objects.create(
            category=self.category,
            title='Thông báo mới',
            title_en='New announcement',
            slug='thong-bao-moi',
            content='<p>Nội dung an toàn</p><script>alert(1)</script>',
            content_en='<p>Safe EN</p><img src="x" onerror="alert(2)">',
        )
        self.assertNotIn('<script>', article.content)
        self.assertIn('<p>Nội dung an toàn</p>', article.content)
        self.assertNotIn('onerror', article.content_en)

    def test_category_and_doc_type_protect_deletion(self):
        Article.objects.create(
            category=self.category,
            title='Bài viết bảo vệ',
            slug='bai-viet-bao-ve',
        )
        with self.assertRaises(ProtectedError):
            self.category.delete()

        sample_pdf = SimpleUploadedFile('bctc-2025.pdf', b'%PDF-1.4 sample', content_type='application/pdf')
        InvestorDocument.objects.create(
            doc_type=self.doc_type,
            title='BCTC 2025',
            year=2025,
            file=sample_pdf,
        )
        with self.assertRaises(ProtectedError):
            self.doc_type.delete()

    def test_invalid_investor_document_extension_rejected(self):
        bad_file = SimpleUploadedFile('malware.exe', b'MZ...', content_type='application/octet-stream')
        doc = InvestorDocument(
            doc_type=self.doc_type,
            title='File lỗi',
            year=2025,
            file=bad_file,
        )
        with self.assertRaises(ValidationError):
            doc.full_clean()


class NewsViewAndI18nTest(TestCase):
    def setUp(self):
        translation.activate('vi')
        self.category = NewsCategory.objects.create(
            name='Sự kiện',
            name_en='Events',
            slug='su-kien',
        )
        self.article = Article.objects.create(
            category=self.category,
            title='Bảo Long ra mắt sản phẩm mới',
            title_en='Bao Long launches new product',
            slug='ra-mat-san-pham-moi',
            summary='Tóm tắt VI',
            summary_en='Summary EN',
            content='<p>Chi tiết bài viết VI</p>',
            content_en='<p>Article detail EN</p>',
            is_featured=True,
            is_published=True,
        )
        self.draft = Article.objects.create(
            category=self.category,
            title='Bài nháp',
            slug='bai-nhap',
            is_published=False,
        )
        self.doc_type = InvestorDocType.objects.create(
            name='Nghị quyết ĐHĐCĐ',
            name_en='AGM Resolutions',
            slug='nghi-quyet-dhdcd',
        )
        sample_pdf = SimpleUploadedFile('nq-2025.pdf', b'%PDF-1.4 sample', content_type='application/pdf')
        InvestorDocument.objects.create(
            doc_type=self.doc_type,
            title='Nghị quyết 2025',
            title_en='Resolution 2025',
            year=2025,
            file=sample_pdf,
            is_published=True,
        )

    def test_article_list_and_detail_views(self):
        with translation.override('vi'):
            resp_list = self.client.get(reverse('news:article_list'))
            self.assertEqual(resp_list.status_code, 200)
            self.assertContains(resp_list, 'Bảo Long ra mắt sản phẩm mới')
            self.assertNotContains(resp_list, 'Bài nháp')

            resp_detail = self.client.get(reverse('news:article_detail', kwargs={'slug': self.article.slug}))
            self.assertEqual(resp_detail.status_code, 200)
            self.assertContains(resp_detail, 'Chi tiết bài viết VI')

            self.article.refresh_from_db()
            self.assertEqual(self.article.views_count, 1)

            resp_404 = self.client.get(reverse('news:article_detail', kwargs={'slug': self.draft.slug}))
            self.assertEqual(resp_404.status_code, 404)
            self.assertIsNone(get_article_by_slug(self.draft.slug))

    def test_investor_list_and_filter(self):
        with translation.override('vi'):
            resp = self.client.get(reverse('news:investor_list'), {'nam': '2025'})
            self.assertEqual(resp.status_code, 200)
            self.assertContains(resp, 'Nghị quyết 2025')
            self.assertEqual(get_investor_documents(year=2025).count(), 1)
            self.assertEqual(get_published_articles(query='ra mắt').count(), 1)

    def test_english_routes_render_translated_content(self):
        resp_news = self.client.get('/en/tin-tuc/')
        self.assertEqual(resp_news.status_code, 200)
        self.assertContains(resp_news, 'Bao Long launches new product')

        resp_inv = self.client.get('/en/quan-he-co-dong/')
        self.assertEqual(resp_inv.status_code, 200)
        self.assertContains(resp_inv, 'Resolution 2025')
