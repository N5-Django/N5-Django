from decimal import Decimal

from django.core.cache import cache
from django.core.exceptions import ValidationError
from django.db.models.deletion import ProtectedError
from django.test import TestCase
from django.urls import reverse

from .models import Branch, Province


class NetworkModelsAndViewsTests(TestCase):
    def setUp(self):
        cache.clear()
        self.hcm = Province.objects.create(code='HCM', name='TP. Hồ Chí Minh', name_en='Ho Chi Minh City', region=Province.Region.SOUTH, sort_order=1)
        self.hn = Province.objects.create(code='HN', name='Hà Nội', name_en='Hanoi', region=Province.Region.NORTH, sort_order=2)
        self.hq = Branch.objects.create(
            province=self.hcm,
            branch_type=Branch.BranchType.HEAD_OFFICE,
            name='Trụ sở chính Bảo Long',
            address='185 Điện Biên Phủ, TP. HCM',
            phone='1900 545517',
            latitude=Decimal('10.788650'),
            longitude=Decimal('106.697450'),
            sort_order=1,
        )
        self.hanoi_member = Branch.objects.create(
            province=self.hn,
            branch_type=Branch.BranchType.MEMBER,
            name='Bảo Long Hà Nội',
            address='Hoàn Kiếm, Hà Nội',
            phone='02438251234',
            sort_order=2,
        )
        self.hanoi_office = Branch.objects.create(
            parent=self.hanoi_member,
            province=self.hn,
            branch_type=Branch.BranchType.SALES_OFFICE,
            name='VPKD Đống Đa',
            address='Đống Đa, Hà Nội',
            sort_order=1,
        )

    def test_vr015_coordinates_validation(self):
        half_coord = Branch(
            province=self.hcm,
            name='Thiếu kinh độ',
            address='HCM',
            latitude=Decimal('10.500000'),
        )
        with self.assertRaises(ValidationError):
            half_coord.full_clean()

        out_of_range = Branch(
            province=self.hcm,
            name='Vĩ độ sai',
            address='HCM',
            latitude=Decimal('95.000000'),
            longitude=Decimal('106.000000'),
        )
        with self.assertRaises(ValidationError):
            out_of_range.full_clean()

    def test_protect_province_and_parent_branch(self):
        with self.assertRaises(ProtectedError):
            self.hcm.delete()
        with self.assertRaises(ProtectedError):
            self.hanoi_member.delete()

    def test_display_no_and_maps_url(self):
        self.assertEqual(self.hq.display_no(), '1')
        self.assertEqual(self.hanoi_member.display_no(), '2')
        self.assertEqual(self.hanoi_office.display_no(), '2.1')
        self.assertIn('10.788650,106.697450', self.hq.maps_url())
        self.assertIn('output=embed', self.hq.maps_embed_url())

    def test_branch_list_and_json_api(self):
        res = self.client.get(reverse('network:branch_list'))
        self.assertEqual(res.status_code, 200)
        self.assertContains(res, 'Trụ sở chính Bảo Long')
        self.assertContains(res, 'kl-bl9-stats')
        self.assertContains(res, 'kl-bl9-branch-card')
        self.assertContains(res, 'kl-bl9-map-frame')
        self.assertEqual(res.context['network_stats']['total'], 3)
        self.assertEqual(res.context['network_stats']['provinces'], 2)

        json_res = self.client.get(reverse('network:branch_json'), {'vung': 'NORTH'})
        self.assertEqual(json_res.status_code, 200)
        data = json_res.json()
        self.assertEqual(data['count'], 2)
        self.assertEqual(data['results'][0]['province_code'], 'HN')

        bad_res = self.client.get(reverse('network:branch_json'), {'vung': 'INVALID'})
        self.assertEqual(bad_res.status_code, 400)
