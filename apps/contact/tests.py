from pathlib import Path
from tempfile import TemporaryDirectory

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Permission
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import Client, TestCase, override_settings
from django.urls import reverse

from apps.network.models import Province

from .forms import ContactRequestAdminForm
from .models import AgentRegistration, ContactRequest

User = get_user_model()


class ContactModelsAndViewsTests(TestCase):
    def setUp(self):
        cache.clear()
        self.hcm = Province.objects.create(code='HCM', name='TP. Hồ Chí Minh', region=Province.Region.SOUTH)

    def test_contact_claim_and_agent_forms_render_and_submit(self):
        contact_page = self.client.get(reverse('contact:contact_form'))
        self.assertEqual(contact_page.status_code, 200)
        self.assertContains(contact_page, 'kl-bl9-guide')
        self.assertContains(contact_page, 'kl-bl9-hotline')
        self.assertContains(contact_page, 'kl-bl9-form-card')

        claim_page = self.client.get(reverse('contact:claims_hub'))
        self.assertEqual(claim_page.status_code, 200)
        self.assertContains(claim_page, 'kl-bl9-guide')
        self.assertContains(claim_page, 'kl-bl9-form-card')
        self.assertContains(claim_page, 'không thay thế hồ sơ yêu cầu bồi thường chính thức')
        self.assertContains(claim_page, 'data-digits-only="1"')
        self.assertContains(claim_page, 'inputmode="numeric"')

        bad_phone = self.client.post(
            reverse('contact:contact_form'),
            {
                'full_name': 'Khách Nhập Chữ',
                'phone': '090abc1234',
                'message': 'Test nhập chữ ở SĐT',
                'consent': 'on',
            },
        )
        self.assertEqual(bad_phone.status_code, 200)
        self.assertEqual(ContactRequest.objects.count(), 0)

        res = self.client.post(
            reverse('contact:agent_registration'),
            {
                'full_name': 'Lê Đại Lý',
                'phone': '0912345678',
                'email': 'daily@example.com',
                'province': self.hcm.pk,
                'message': 'Có 3 năm kinh nghiệm bán bảo hiểm.',
                'consent': 'on',
            },
        )
        self.assertEqual(res.status_code, 302)
        self.assertEqual(AgentRegistration.objects.count(), 1)
        self.assertEqual(ContactRequest.objects.first().request_type, ContactRequest.RequestType.AGENT)

    def test_handled_at_auto_set_when_done_and_optimistic_lock(self):
        req = ContactRequest.objects.create(
            request_type=ContactRequest.RequestType.CONTACT,
            full_name='Khách A',
            phone='0901234567',
            message='Cần hỗ trợ',
            consent=True,
        )
        self.assertIsNone(req.handled_at)
        self.assertNotIn('Khách A', str(req))

        stale_ts = req.updated_at.isoformat()
        req.status = ContactRequest.Status.DONE
        req.save()
        self.assertIsNotNone(req.handled_at)

        # Kiểm tra sửa đồng thời UC-018 4b
        form = ContactRequestAdminForm(
            data={
                'request_type': req.request_type,
                'full_name': req.full_name,
                'phone': req.phone,
                'email': req.email,
                'message': 'Ghi đè cũ',
                'consent': True,
                'status': ContactRequest.Status.IN_PROGRESS,
                'original_updated_at': stale_ts,
            },
            instance=req,
        )
        self.assertFalse(form.is_valid())

    def test_claim_attachment_private_download_and_rate_limit(self):
        with TemporaryDirectory() as tmp_dir:
            with override_settings(PRIVATE_MEDIA_ROOT=Path(tmp_dir)):
                att_field = ContactRequest._meta.get_field('attachment')
                old_loc = att_field.storage.location
                att_field.storage.location = tmp_dir
                try:
                    img = SimpleUploadedFile('damage.jpg', b'\xff\xd8\xff\xe0fake-jpeg', content_type='image/jpeg')
                    res = self.client.post(
                        reverse('contact:claim_report'),
                        {
                            'full_name': 'Nguyễn Tổn Thất',
                            'phone': '0987654321',
                            'province': self.hcm.pk,
                            'policy_number': 'BL-2026-888',
                            'subject': 'Va chạm xe',
                            'message': 'Va chạm nhẹ phần cản trước.',
                            'attachment': img,
                            'consent': 'on',
                        },
                    )
                    self.assertEqual(res.status_code, 302)
                    claim = ContactRequest.objects.get(request_type=ContactRequest.RequestType.CLAIM)

                    # Chỉ user có view_contactrequest tải được attachment; AgentRegistration proxy chặn bản ghi CLAIM
                    cskh = User.objects.create_user('cskh_test', password='pw', is_staff=True)
                    cskh.user_permissions.add(Permission.objects.get(codename='view_contactrequest'))
                    hr = User.objects.create_user('hr_only', password='pw', is_staff=True)
                    hr.user_permissions.add(Permission.objects.get(codename='view_agentregistration'))

                    c1 = Client()
                    c1.force_login(hr)
                    agent_url = reverse('admin_private_file', args=['contact', 'agentregistration', claim.pk, 'attachment'])
                    self.assertEqual(c1.get(agent_url).status_code, 404)

                    c2 = Client()
                    c2.force_login(cskh)
                    claim_url = reverse('admin_private_file', args=['contact', 'contactrequest', claim.pk, 'attachment'])
                    dl = c2.get(claim_url)
                    self.assertEqual(dl.status_code, 200)
                    self.assertTrue(b''.join(dl.streaming_content).startswith(b'\xff\xd8\xff'))
                    for closer in getattr(dl, '_resource_closers', ()):
                        closer()
                finally:
                    att_field.storage.location = old_loc

        # Kiểm tra rate limit 5 lần/giờ/IP (BR-011 -> 429 ở lần thứ 6)
        cache.clear()
        for idx in range(5):
            r = self.client.post(
                reverse('contact:contact_form'),
                {
                    'full_name': f'Khách {idx}',
                    'phone': '0901234567',
                    'message': 'Hỏi thông tin',
                    'consent': 'on',
                },
            )
            self.assertEqual(r.status_code, 302)
        blocked = self.client.post(
            reverse('contact:contact_form'),
            {
                'full_name': 'Khách 6',
                'phone': '0901234567',
                'message': 'Vượt giới hạn',
                'consent': 'on',
            },
        )
        self.assertEqual(blocked.status_code, 429)
