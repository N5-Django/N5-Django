from datetime import timedelta
from pathlib import Path
from tempfile import TemporaryDirectory

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Permission
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import Client, TestCase, override_settings
from django.urls import reverse
from django.utils import timezone

from apps.network.models import Province

from .models import JobApplication, JobPosting

User = get_user_model()


class CareersTests(TestCase):
    def setUp(self):
        cache.clear()
        self.province = Province.objects.create(code='HCM', name='TP. Hồ Chí Minh', region=Province.Region.SOUTH)
        self.open_job = JobPosting.objects.create(
            title='Chuyên viên Bồi thường',
            slug='chuyen-vien-boi-thuong',
            department='Bồi thường',
            province=self.province,
            quantity=2,
            deadline=timezone.localdate() + timedelta(days=10),
            description='Mô tả công việc',
            status=JobPosting.Status.OPEN,
        )
        self.expired_job = JobPosting.objects.create(
            title='Tin hết hạn',
            slug='tin-het-han',
            department='Kinh doanh',
            province=self.province,
            quantity=1,
            deadline=timezone.localdate() - timedelta(days=1),
            description='Đã hết hạn',
            status=JobPosting.Status.OPEN,
        )

    def test_job_list_and_detail_views(self):
        self.assertEqual(self.client.get(reverse('careers:careers_hub')).status_code, 200)
        soon_job = JobPosting.objects.create(
            title='Chuyên viên Pháp chế',
            slug='chuyen-vien-phap-che',
            department='Pháp chế',
            province=self.province,
            quantity=1,
            deadline=timezone.localdate() + timedelta(days=3),
            description='Gấp',
            status=JobPosting.Status.OPEN,
        )
        self.assertTrue(soon_job.is_closing_soon)
        self.assertFalse(self.open_job.is_closing_soon)

        list_res = self.client.get(reverse('careers:job_list'))
        self.assertEqual(list_res.status_code, 200)
        self.assertContains(list_res, 'Chuyên viên Bồi thường')
        self.assertContains(list_res, 'bl-bl9-badge--soon')
        self.assertContains(list_res, 'bl-bl9-badge--open')
        self.assertContains(list_res, 'bl-bl9-badge--expired')

        detail_res = self.client.get(reverse('careers:job_detail', args=[self.open_job.slug]))
        self.assertEqual(detail_res.status_code, 200)
        self.assertContains(detail_res, 'kl-bl9-form-card')

    def test_apply_saves_private_cv_prevents_duplicate_and_blocks_expired(self):
        with TemporaryDirectory() as tmp_dir:
            with override_settings(PRIVATE_MEDIA_ROOT=Path(tmp_dir)):
                # Override storage location on field instance during test
                cv_field = JobApplication._meta.get_field('cv_file')
                old_loc = cv_field.storage.location
                cv_field.storage.location = tmp_dir
                try:
                    pdf_file = SimpleUploadedFile('cv.pdf', b'%PDF-1.4\nfake-cv-data', content_type='application/pdf')
                    res = self.client.post(
                        reverse('careers:job_apply', args=[self.open_job.slug]),
                        {
                            'full_name': 'Nguyễn Văn A',
                            'email': 'ungvien@example.com',
                            'phone': '0901234567',
                            'cv_file': pdf_file,
                            'cover_letter': 'Rất mong được hợp tác.',
                            'consent': 'on',
                        },
                    )
                    self.assertEqual(res.status_code, 302)
                    self.assertEqual(JobApplication.objects.count(), 1)
                    app = JobApplication.objects.first()
                    self.assertNotIn('Nguyễn Văn A', str(app))

                    # Trùng email (BR-007)
                    pdf_file2 = SimpleUploadedFile('cv2.pdf', b'%PDF-1.4\nfake-cv-data-2', content_type='application/pdf')
                    dup_res = self.client.post(
                        reverse('careers:job_apply', args=[self.open_job.slug]),
                        {
                            'full_name': 'Nguyễn Văn A',
                            'email': 'ungvien@example.com',
                            'phone': '0901234567',
                            'cv_file': pdf_file2,
                            'consent': 'on',
                        },
                    )
                    self.assertEqual(dup_res.status_code, 200)
                    self.assertContains(dup_res, 'Bạn đã ứng tuyển vị trí này.')

                    # Quá hạn (BR-006 -> 410)
                    pdf_file3 = SimpleUploadedFile('cv3.pdf', b'%PDF-1.4\nfake-cv-data-3', content_type='application/pdf')
                    exp_res = self.client.post(
                        reverse('careers:job_apply', args=[self.expired_job.slug]),
                        {
                            'full_name': 'Trần B',
                            'email': 'tranb@example.com',
                            'phone': '0901234568',
                            'cv_file': pdf_file3,
                            'consent': 'on',
                        },
                    )
                    self.assertEqual(exp_res.status_code, 410)

                    # Kiểm tra API-025 AR-004 phân quyền tải CV
                    url = reverse('admin_private_file', args=['careers', 'jobapplication', app.pk, 'cv_file'])
                    no_perm_staff = User.objects.create_user('editor_test', password='pw', is_staff=True)
                    hr_staff = User.objects.create_user('hr_test', password='pw', is_staff=True)
                    hr_staff.user_permissions.add(Permission.objects.get(codename='view_jobapplication'))

                    c1 = Client()
                    c1.force_login(no_perm_staff)
                    self.assertEqual(c1.get(url).status_code, 403)

                    c2 = Client()
                    c2.force_login(hr_staff)
                    dl = c2.get(url)
                    self.assertEqual(dl.status_code, 200)
                    self.assertTrue(b''.join(dl.streaming_content).startswith(b'%PDF'))
                    for closer in getattr(dl, '_resource_closers', ()):
                        closer()
                finally:
                    cv_field.storage.location = old_loc

    def test_rejects_bad_phone_and_fake_pdf(self):
        fake_pdf = SimpleUploadedFile('virus.pdf', b'MZ\x90\x00not-a-pdf', content_type='application/pdf')
        res = self.client.post(
            reverse('careers:job_apply', args=[self.open_job.slug]),
            {
                'full_name': 'Nguyễn C',
                'email': 'nguyenc@example.com',
                'phone': '12345',
                'cv_file': fake_pdf,
                'consent': 'on',
            },
        )
        self.assertEqual(res.status_code, 200)
        self.assertEqual(JobApplication.objects.count(), 0)
