import os

from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.core.management import call_command
from django.core.management.base import BaseCommand, CommandError
from django.utils.crypto import get_random_string

from .setup_groups import GROUP_CSKH, GROUP_EDITOR, GROUP_HR, GROUP_IR

TEST_ACCOUNT_SPECS = [
    {
        'username': 'qa_admin',
        'email': 'qa_admin@baolong.local',
        'first_name': 'Quản trị',
        'last_name': 'Hệ thống',
        'is_superuser': True,
        'is_staff': True,
        'is_active': True,
        'group': None,
    },
    {
        'username': 'qa_editor',
        'email': 'qa_editor@baolong.local',
        'first_name': 'Biên tập',
        'last_name': 'Nội dung',
        'is_superuser': False,
        'is_staff': True,
        'is_active': True,
        'group': GROUP_EDITOR,
    },
    {
        'username': 'qa_ir',
        'email': 'qa_ir@baolong.local',
        'first_name': 'Quan hệ',
        'last_name': 'Cổ đông',
        'is_superuser': False,
        'is_staff': True,
        'is_active': True,
        'group': GROUP_IR,
    },
    {
        'username': 'qa_hr',
        'email': 'qa_hr@baolong.local',
        'first_name': 'Nhân sự',
        'last_name': 'Tuyển dụng',
        'is_superuser': False,
        'is_staff': True,
        'is_active': True,
        'group': GROUP_HR,
    },
    {
        'username': 'qa_cskh',
        'email': 'qa_cskh@baolong.local',
        'first_name': 'Chăm sóc',
        'last_name': 'Khách hàng',
        'is_superuser': False,
        'is_staff': True,
        'is_active': True,
        'group': GROUP_CSKH,
    },
    {
        'username': 'qa_inactive',
        'email': 'qa_inactive@baolong.local',
        'first_name': 'Tài khoản',
        'last_name': 'Bị khóa',
        'is_superuser': False,
        'is_staff': True,
        'is_active': False,
        'group': GROUP_EDITOR,
    },
    {
        'username': 'qa_nonstaff',
        'email': 'qa_nonstaff@baolong.local',
        'first_name': 'Tài khoản',
        'last_name': 'Thường',
        'is_superuser': False,
        'is_staff': False,
        'is_active': True,
        'group': None,
    },
]


class Command(BaseCommand):
    help = 'Tạo 5 tài khoản mẫu (1 Superuser + 4 Group) và 2 tài khoản âm tính để test phân quyền.'

    def add_arguments(self, parser):
        parser.add_argument(
            '--password',
            default=None,
            help='Mật khẩu dùng cho các tài khoản test (ưu tiên hơn biến môi trường QA_TEST_PASSWORD).',
        )
        parser.add_argument(
            '--force',
            action='store_true',
            help='Cho phép chạy kể cả khi DEBUG=False (không khuyến nghị ở production).',
        )

    def handle(self, *args, **options):
        if not settings.DEBUG and not options['force']:
            raise CommandError(
                'Từ chối tạo tài khoản test khi DEBUG=False. Truyền --force nếu thực sự chạy trên môi trường test.'
            )

        password = options['password'] or os.environ.get('QA_TEST_PASSWORD', '').strip()
        generated = False
        if not password:
            password = get_random_string(14)
            generated = True

        call_command('setup_groups', stdout=self.stdout)
        User = get_user_model()
        groups_by_name = {g.name: g for g in Group.objects.all()}

        for spec in TEST_ACCOUNT_SPECS:
            user, created = User.objects.get_or_create(
                username=spec['username'],
                defaults={'email': spec['email']},
            )
            user.email = spec['email']
            user.first_name = spec['first_name']
            user.last_name = spec['last_name']
            user.is_superuser = spec['is_superuser']
            user.is_staff = spec['is_staff']
            user.is_active = spec['is_active']
            user.set_password(password)
            user.save()

            if spec['group']:
                user.groups.set([groups_by_name[spec['group']]])
            else:
                user.groups.clear()

            action_label = 'Tạo mới' if created else 'Cập nhật'
            role_label = 'Superuser' if spec['is_superuser'] else (spec['group'] or 'Không nhóm')
            self.stdout.write(
                f'- {action_label}: {user.username} | vai trò: {role_label} | '
                f'is_staff={user.is_staff}, is_active={user.is_active}'
            )

        if generated:
            self.stdout.write(
                self.style.WARNING(
                    f'Mật khẩu ngẫu nhiên được gán cho đợt seed này: {password} '
                    '(truyền --password hoặc QA_TEST_PASSWORD để cố định khi test cục bộ).'
                )
            )
        self.stdout.write(self.style.SUCCESS('Đã đồng bộ 5 tài khoản kiểm thử + 2 tài khoản âm tính.'))
