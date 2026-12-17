from datetime import timedelta
from pathlib import Path
from tempfile import TemporaryDirectory

from django.contrib.admin.models import LogEntry
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.contrib.contenttypes.models import ContentType
from django.core.exceptions import ValidationError
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.test import Client, TestCase, override_settings
from django.utils import timezone

from .management.commands.setup_groups import (
    GROUP_CSKH,
    GROUP_EDITOR,
    GROUP_HR,
    GROUP_IR,
    GROUP_NAMES,
    LEGACY_GROUP_NAMES,
)
from .models import Banner, CTABlock, FAQ, MenuItem, PageBanner, SiteSetting
from .selectors import get_cta_block, get_faqs, get_page_banner

User = get_user_model()


class SiteSettingTests(TestCase):
    def test_singleton_get_solo_and_save(self):
        first = SiteSetting.get_solo()
        second = SiteSetting(company_name='Bảo Long Updated')
        second.save()

        self.assertEqual(SiteSetting.objects.count(), 1)
        self.assertEqual(SiteSetting.get_solo().pk, first.pk)
        self.assertEqual(SiteSetting.get_solo().company_name, 'Bảo Long Updated')


class MenuItemTests(TestCase):
    def test_menu_max_depth_three_allowed_and_four_rejected(self):
        level1 = MenuItem.objects.create(title='Cấp 1', url='/cap-1/')
        level2 = MenuItem.objects.create(title='Cấp 2', url='/cap-2/', parent=level1)
        level3 = MenuItem(title='Cấp 3', url='/cap-3/', parent=level2)
        level3.full_clean()
        level3.save()

        level4 = MenuItem(title='Cấp 4', url='/cap-4/', parent=level3)
        with self.assertRaises(ValidationError):
            level4.full_clean()

    def test_menu_cannot_reference_self_as_parent(self):
        item = MenuItem.objects.create(title='Trang chủ', url='/')
        item.parent = item
        with self.assertRaises(ValidationError):
            item.full_clean()


class BannerTests(TestCase):
    def test_banner_requires_image_or_video(self):
        banner = Banner(title='Empty banner')
        with self.assertRaises(ValidationError):
            banner.full_clean()

    def test_banner_invalid_date_range_rejected(self):
        now = timezone.now()
        image = SimpleUploadedFile('hero.jpg', b'fake-image-bytes', content_type='image/jpeg')
        banner = Banner(
            title='Invalid dates',
            image=image,
            start_at=now + timedelta(days=2),
            end_at=now,
        )
        with self.assertRaises(ValidationError):
            banner.full_clean()

    def test_banner_rejects_oversized_video_and_bad_extension(self):
        bad_video = SimpleUploadedFile('clip.avi', b'fake-video', content_type='video/x-msvideo')
        banner_bad_ext = Banner(title='Bad ext', video_file=bad_video)
        with self.assertRaises(ValidationError):
            banner_bad_ext.full_clean()

        big_video = SimpleUploadedFile('clip.mp4', b'0' * (31 * 1024 * 1024), content_type='video/mp4')
        banner_big = Banner(title='Too big', video_file=big_video)
        with self.assertRaises(ValidationError):
            banner_big.full_clean()


class RoutingAndHealthzTests(TestCase):
    def test_healthz_returns_ok(self):
        response = self.client.get('/healthz/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['status'], 'ok')

    @override_settings(MAIN_HOST='localhost:8000', BCTN_HOST='bctn2025.localhost:8000', ALLOWED_HOSTS=['*'])
    def test_site_router_middleware_routes_main_and_bctn_hosts(self):
        main_res = self.client.get('/', HTTP_HOST='localhost:8000')
        self.assertEqual(main_res.status_code, 200)
        self.assertContains(main_res, 'Tổng công ty Cổ phần Bảo hiểm Bảo Long')

        bctn_res = self.client.get('/', HTTP_HOST='bctn2025.localhost:8000')
        self.assertEqual(bctn_res.status_code, 200)
        self.assertContains(bctn_res, 'Báo cáo thường niên')


class PrivateFileAndGroupsTests(TestCase):
    def setUp(self):
        self.regular_user = User.objects.create_user(username='member', password='password123')
        self.staff_user = User.objects.create_user(username='staff', password='password123', is_staff=True)

    def test_private_file_permissions(self):
        with TemporaryDirectory() as tmp_dir:
            sample = Path(tmp_dir) / 'cv' / 'sample.txt'
            sample.parent.mkdir(parents=True, exist_ok=True)
            sample.write_text('secret-content', encoding='utf-8')

            with override_settings(PRIVATE_MEDIA_ROOT=Path(tmp_dir)):
                anon_res = self.client.get('/private/cv/sample.txt')
                self.assertEqual(anon_res.status_code, 302)

                client = Client()
                client.force_login(self.regular_user)
                member_res = client.get('/private/cv/sample.txt')
                self.assertEqual(member_res.status_code, 403)

                client.force_login(self.staff_user)
                staff_res = client.get('/private/cv/sample.txt')
                self.assertEqual(staff_res.status_code, 200)
                self.assertEqual(b''.join(staff_res.streaming_content), b'secret-content')
                # Close only the underlying file stream; calling staff_res.close() emits
                # request_finished and closes Django's TestCase transaction connection on PostgreSQL.
                if getattr(staff_res, 'file_to_stream', None):
                    staff_res.file_to_stream.close()

    def test_setup_groups_command_is_idempotent(self):
        Group.objects.create(name=LEGACY_GROUP_NAMES[0])
        call_command('setup_groups')
        call_command('setup_groups')
        self.assertEqual(Group.objects.filter(name__in=GROUP_NAMES).count(), len(GROUP_NAMES))
        self.assertFalse(Group.objects.filter(name=LEGACY_GROUP_NAMES[0]).exists())

        editor_group = Group.objects.get(name=GROUP_EDITOR)
        editor_codes = set(editor_group.permissions.values_list('codename', flat=True))
        self.assertIn('view_sitesetting', editor_codes)
        self.assertNotIn('change_sitesetting', editor_codes)
        self.assertNotIn('delete_sitesetting', editor_codes)
        self.assertIn('add_menuitem', editor_codes)
        self.assertIn('change_banner', editor_codes)


class RBACFiveAccountsTests(TestCase):
    def setUp(self):
        call_command('seed_test_accounts', password='QaTestPass!2026', force=True)
        self.qa_admin = User.objects.get(username='qa_admin')
        self.qa_editor = User.objects.get(username='qa_editor')
        self.qa_ir = User.objects.get(username='qa_ir')
        self.qa_hr = User.objects.get(username='qa_hr')
        self.qa_cskh = User.objects.get(username='qa_cskh')
        self.qa_inactive = User.objects.get(username='qa_inactive')
        self.qa_nonstaff = User.objects.get(username='qa_nonstaff')
        self.setting = SiteSetting.get_solo()

    def test_seed_test_accounts_assigns_expected_roles(self):
        self.assertTrue(self.qa_admin.is_superuser)
        self.assertEqual(list(self.qa_editor.groups.values_list('name', flat=True)), [GROUP_EDITOR])
        self.assertEqual(list(self.qa_ir.groups.values_list('name', flat=True)), [GROUP_IR])
        self.assertEqual(list(self.qa_hr.groups.values_list('name', flat=True)), [GROUP_HR])
        self.assertEqual(list(self.qa_cskh.groups.values_list('name', flat=True)), [GROUP_CSKH])

    def test_inactive_and_nonstaff_cannot_login_admin(self):
        for username in ('qa_inactive', 'qa_nonstaff'):
            client = Client()
            res = client.post('/admin/login/', {'username': username, 'password': 'QaTestPass!2026'})
            self.assertEqual(res.status_code, 200)
            self.assertFalse(res.wsgi_request.user.is_authenticated and res.wsgi_request.user.is_staff)

    def test_logentry_view_only_for_superuser_and_readonly(self):
        ct = ContentType.objects.get_for_model(SiteSetting)
        entry = LogEntry.objects.create(
            user=self.qa_admin,
            content_type=ct,
            object_id=str(self.setting.pk),
            object_repr=str(self.setting),
            action_flag=2,
        )

        admin_client = Client()
        admin_client.force_login(self.qa_admin)
        self.assertEqual(admin_client.get('/admin/admin/logentry/').status_code, 200)
        self.assertEqual(admin_client.get('/admin/admin/logentry/add/').status_code, 403)
        self.assertEqual(admin_client.get(f'/admin/admin/logentry/{entry.pk}/delete/').status_code, 403)

        for user in (self.qa_editor, self.qa_ir, self.qa_hr, self.qa_cskh):
            client = Client()
            client.force_login(user)
            self.assertEqual(client.get('/admin/admin/logentry/').status_code, 403)

    def test_five_accounts_core_and_auth_matrix(self):
        # auth.User chỉ Superuser truy cập được
        for user, expected in (
            (self.qa_admin, 200),
            (self.qa_editor, 403),
            (self.qa_ir, 403),
            (self.qa_hr, 403),
            (self.qa_cskh, 403),
        ):
            client = Client()
            client.force_login(user)
            self.assertEqual(client.get('/admin/auth/user/').status_code, expected)

        # core.SiteSetting: QT=VC, BT=V, còn lại 403; không ai xóa được
        for user, list_code, delete_code in (
            (self.qa_admin, 200, 403),
            (self.qa_editor, 200, 403),
            (self.qa_ir, 403, 403),
            (self.qa_hr, 403, 403),
            (self.qa_cskh, 403, 403),
        ):
            client = Client()
            client.force_login(user)
            self.assertEqual(client.get('/admin/core/sitesetting/').status_code, list_code)
            self.assertEqual(
                client.get(f'/admin/core/sitesetting/{self.setting.pk}/delete/').status_code,
                delete_code,
            )

        # core.MenuItem & core.Banner: QT và BT có VACD, 3 nhóm còn lại 403
        for user, expected in (
            (self.qa_admin, 200),
            (self.qa_editor, 200),
            (self.qa_ir, 403),
            (self.qa_hr, 403),
            (self.qa_cskh, 403),
        ):
            client = Client()
            client.force_login(user)
            self.assertEqual(client.get('/admin/core/menuitem/add/').status_code, expected)
            self.assertEqual(client.get('/admin/core/banner/add/').status_code, expected)


class CommonBlocksAndSelectorsTests(TestCase):
    def test_faq_selector_filters_active_category_and_featured(self):
        FAQ.objects.create(category=FAQ.Category.GENERAL, question='FAQ chung', answer='Trả lời 1', is_featured=True)
        FAQ.objects.create(category=FAQ.Category.PRODUCT, question='FAQ sản phẩm', answer='Trả lời 2', is_featured=False)
        FAQ.objects.create(category=FAQ.Category.GENERAL, question='FAQ ẩn', answer='Ẩn', is_featured=True, is_active=False)

        self.assertEqual(get_faqs().count(), 2)
        self.assertEqual(get_faqs(category=FAQ.Category.PRODUCT).count(), 1)
        self.assertEqual(get_faqs(featured_only=True).count(), 1)

    def test_page_banner_and_cta_selectors(self):
        PageBanner.objects.create(page_key='about', title='Về Bảo Long', subtitle='Giới thiệu chung')
        PageBanner.objects.create(page_key='hidden', title='Trang ẩn', is_active=False)
        CTABlock.objects.create(
            block_key='home_consult',
            title='Cần tư vấn bảo hiểm?',
            primary_label='Liên hệ ngay',
            primary_url='/lien-he/',
        )

        self.assertEqual(get_page_banner('about').title, 'Về Bảo Long')
        self.assertIsNone(get_page_banner('hidden'))
        self.assertEqual(get_cta_block('home_consult').primary_label, 'Liên hệ ngay')

    @override_settings(MAIN_HOST='localhost:8000', BCTN_HOST='bctn2025.localhost:8000', ALLOWED_HOSTS=['*'])
    def test_home_renders_megamenu_footer_faq_and_cta(self):
        root_menu = MenuItem.objects.create(title='Sản phẩm', url='/san-pham/', position=MenuItem.Position.HEADER)
        sub_menu = MenuItem.objects.create(title='Xe cơ giới', url='/san-pham/xe/', position=MenuItem.Position.HEADER, parent=root_menu)
        MenuItem.objects.create(title='TNDS Bắt buộc', url='/san-pham/xe/tnds/', position=MenuItem.Position.HEADER, parent=sub_menu)
        MenuItem.objects.create(title='Giới thiệu', url='/gioi-thieu/', position=MenuItem.Position.FOOTER_COL1)

        FAQ.objects.create(question='Làm sao yêu cầu bồi thường?', answer='Gọi hotline 1900 54 55 17.', is_featured=True)
        CTABlock.objects.create(block_key='home_consult', title='Đăng ký tư vấn', primary_label='Gửi yêu cầu', primary_url='/lien-he/')
        PageBanner.objects.create(page_key='bctn', title='BCTN 2025 Bảo Long', subtitle='Minh bạch & Bền vững')

        res = self.client.get('/', HTTP_HOST='localhost:8000')
        self.assertEqual(res.status_code, 200)
        self.assertContains(res, 'TNDS Bắt buộc')
        self.assertContains(res, 'Làm sao yêu cầu bồi thường?')
        self.assertContains(res, 'Đăng ký tư vấn')
        self.assertContains(res, 'Giới thiệu')

        bctn_res = self.client.get('/', HTTP_HOST='bctn2025.localhost:8000')
        self.assertEqual(bctn_res.status_code, 200)
        self.assertContains(bctn_res, 'BCTN 2025 Bảo Long')

    def test_seed_core_data_command_is_idempotent(self):
        call_command('seed_core_data')
        call_command('seed_core_data')
        self.assertEqual(SiteSetting.get_solo().hotline, '1900 545517')
        self.assertTrue(MenuItem.objects.filter(position=MenuItem.Position.HEADER).exists())
        self.assertTrue(CTABlock.objects.filter(block_key='home_consult').exists())

        en_res = self.client.get('/en/')
        self.assertEqual(en_res.status_code, 200)
        # Kim Long (12/2026): trang chủ đổi nội dung; kiểm tra trang EN hiển thị đúng ngôn ngữ.
        self.assertContains(en_res, '<html lang="en">')
        self.assertContains(en_res, 'Products')

        # Kiểm tra chuyển từ EN (/en/) về VI (/) không bị kẹt ở /en/
        self.assertContains(en_res, 'name="next" value="/"')
        back_vi = self.client.post('/i18n/setlang/', {'language': 'vi', 'next': '/'})
        self.assertEqual(back_vi.status_code, 302)
        self.assertEqual(back_vi.headers.get('Location'), '/')
