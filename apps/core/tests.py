from datetime import timedelta
from pathlib import Path
from tempfile import TemporaryDirectory

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.core.exceptions import ValidationError
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.test import Client, TestCase, override_settings
from django.utils import timezone

from .management.commands.setup_groups import GROUP_NAMES
from .models import Banner, MenuItem, SiteSetting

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
        call_command('setup_groups')
        call_command('setup_groups')
        self.assertEqual(Group.objects.filter(name__in=GROUP_NAMES).count(), len(GROUP_NAMES))
