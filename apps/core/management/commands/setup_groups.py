from django.contrib.auth.models import Group, Permission
from django.core.management.base import BaseCommand

GROUP_NAMES = [
    'Ban Biên Tập',
    'Quản Trị Sản Phẩm & Mạng Lưới',
    'Bộ Phận Tuyển Dụng & CSKH',
    'Quản Trị Hệ Thống',
]


class Command(BaseCommand):
    help = 'Khởi tạo 4 nhóm quyền quản trị mặc định cho hệ thống Bảo Long.'

    def handle(self, *args, **options):
        created_count = 0
        for name in GROUP_NAMES:
            group, created = Group.objects.get_or_create(name=name)
            if created:
                created_count += 1
            if name == 'Quản Trị Hệ Thống':
                all_perms = Permission.objects.all()
                group.permissions.set(all_perms)

        self.stdout.write(
            self.style.SUCCESS(
                f'Đã đồng bộ {len(GROUP_NAMES)} nhóm quyền (tạo mới: {created_count}).'
            )
        )
