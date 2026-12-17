from django.contrib.auth.models import Group, Permission
from django.contrib.contenttypes.models import ContentType
from django.core.management.base import BaseCommand

GROUP_EDITOR = 'Biên tập nội dung'
GROUP_IR = 'Quan hệ cổ đông'
GROUP_HR = 'Nhân sự'
GROUP_CSKH = 'Chăm sóc khách hàng'

GROUP_NAMES = [
    GROUP_EDITOR,
    GROUP_IR,
    GROUP_HR,
    GROUP_CSKH,
]

LEGACY_GROUP_NAMES = [
    'Ban Biên Tập',
    'Quản Trị Sản Phẩm & Mạng Lưới',
    'Bộ Phận Tuyển Dụng & CSKH',
    'Quản Trị Hệ Thống',
]

ACTION_MAP = {
    'V': 'view',
    'A': 'add',
    'C': 'change',
    'D': 'delete',
}

# Ma trận phân quyền theo SRS v2.1 mục 3.2 (hỗ trợ cả model đã có ở Sprint 1 và model Sprint 2-3).
GROUP_PERMISSION_SPECS = {
    GROUP_EDITOR: [
        ('core', 'sitesetting', 'V'),
        ('core', 'menuitem', 'VACD'),
        ('core', 'banner', 'VACD'),
        ('core', 'faq', 'VACD'),
        ('core', 'pagebanner', 'VACD'),
        ('core', 'ctablock', 'VACD'),
        # MOD-02 pages (SRS Page Builder + nhánh feature/pages-about)
        ('pages', 'page', 'VACD'),
        ('pages', 'section', 'VACD'),
        ('pages', 'sectionitem', 'VACD'),
        ('pages', 'datatable', 'VACD'),
        ('pages', 'datarow', 'VACD'),
        ('pages', 'staticpage', 'VACD'),
        ('pages', 'corevalue', 'VACD'),
        ('pages', 'historymilestone', 'VACD'),
        ('pages', 'leader', 'VACD'),
        ('pages', 'award', 'VACD'),
        # MOD-06 reports & MOD-05 investors (chỉ xem)
        ('reports', 'annualreport', 'V'),
        ('reports', 'reportpage', 'V'),
        ('investors', 'investordocument', 'V'),
        ('news', 'investordoctype', 'V'),
        ('news', 'investordocument', 'V'),
        # MOD-03 products
        ('products', 'productcategory', 'VACD'),
        ('products', 'product', 'VACD'),
        ('products', 'producttab', 'VACD'),
        ('products', 'productdocument', 'VACD'),
        # MOD-04 news (được quyền xuất bản publish_article)
        ('news', 'category', 'VACD'),
        ('news', 'newscategory', 'VACD'),
        ('news', 'article', 'VACDP'),
        # MOD-08 network
        ('network', 'province', 'VACD'),
        ('network', 'branch', 'VACD'),
    ],
    GROUP_IR: [
        # MOD-02 pages (chỉ xem site MAIN)
        ('pages', 'page', 'V'),
        ('pages', 'section', 'V'),
        ('pages', 'sectionitem', 'V'),
        ('pages', 'datatable', 'V'),
        ('pages', 'datarow', 'V'),
        ('pages', 'staticpage', 'V'),
        ('pages', 'corevalue', 'V'),
        ('pages', 'historymilestone', 'V'),
        ('pages', 'leader', 'V'),
        ('pages', 'award', 'V'),
        # MOD-06 reports & MOD-05 investors
        ('reports', 'annualreport', 'VACD'),
        ('reports', 'reportpage', 'VACD'),
        ('investors', 'investordocument', 'VACD'),
        ('news', 'investordoctype', 'VACD'),
        ('news', 'investordocument', 'VACD'),
        # MOD-04 news (chỉ soạn/sửa nháp, không xóa/xuất bản)
        ('news', 'article', 'VAC'),
        # MOD-08 network (chỉ xem)
        ('network', 'province', 'V'),
        ('network', 'branch', 'V'),
    ],
    GROUP_HR: [
        # MOD-04 news (chỉ soạn/sửa nháp tin tuyển dụng)
        ('news', 'article', 'VAC'),
        # MOD-07 careers
        ('careers', 'jobposting', 'VACD'),
        ('careers', 'jobapplication', 'VC'),
        # MOD-09 contact (proxy đơn đăng ký đại lý)
        ('contact', 'agentregistration', 'VC'),
    ],
    GROUP_CSKH: [
        # MOD-03 products (chỉ xem để tư vấn)
        ('products', 'productcategory', 'V'),
        ('products', 'product', 'V'),
        ('products', 'producttab', 'V'),
        ('products', 'productdocument', 'V'),
        # MOD-08 network (chỉ xem để chuyển yêu cầu)
        ('network', 'province', 'V'),
        ('network', 'branch', 'V'),
        # MOD-09 contact
        ('contact', 'contactrequest', 'VC'),
        ('contact', 'agentregistration', 'V'),
    ],
}


def resolve_group_permissions(specs):
    """Ánh xạ danh sách (app_label, model_name, actions) sang Permission tồn tại trong DB."""
    permissions = []
    missing_models = []
    missing_codenames = []

    for app_label, model_name, actions in specs:
        ct = ContentType.objects.filter(app_label=app_label, model=model_name).first()
        if ct is None:
            missing_models.append(f'{app_label}.{model_name}')
            continue

        codenames = []
        for ch in actions:
            if ch in ACTION_MAP:
                codenames.append(f'{ACTION_MAP[ch]}_{model_name}')
            elif ch == 'P' and app_label == 'news' and model_name == 'article':
                codenames.append('publish_article')

        found = list(Permission.objects.filter(content_type=ct, codename__in=codenames))
        found_codes = {p.codename for p in found}
        for code in codenames:
            if code not in found_codes:
                missing_codenames.append(f'{app_label}.{code}')
        permissions.extend(found)

    return permissions, missing_models, missing_codenames


class Command(BaseCommand):
    help = 'Khởi tạo và đồng bộ 4 nhóm quyền chuẩn theo SRS v2.1 mục 3.2.'

    def add_arguments(self, parser):
        parser.add_argument(
            '--keep-legacy',
            action='store_true',
            help='Giữ lại các nhóm tên cũ nếu không muốn dọn tự động.',
        )

    def handle(self, *args, **options):
        created_count = 0
        all_missing_models = set()
        all_missing_codenames = set()

        for name in GROUP_NAMES:
            group, created = Group.objects.get_or_create(name=name)
            if created:
                created_count += 1
            perms, missing_models, missing_codenames = resolve_group_permissions(
                GROUP_PERMISSION_SPECS[name]
            )
            group.permissions.set(perms)
            all_missing_models.update(missing_models)
            all_missing_codenames.update(missing_codenames)
            self.stdout.write(f'- {name}: đã gán {len(perms)} quyền.')

        removed_legacy = []
        if not options['keep_legacy']:
            for legacy_name in LEGACY_GROUP_NAMES:
                legacy = Group.objects.filter(name=legacy_name).first()
                if legacy is None:
                    continue
                if legacy.user_set.exists():
                    self.stdout.write(
                        self.style.WARNING(
                            f'Nhóm cũ "{legacy_name}" vẫn còn tài khoản gắn vào, bỏ qua xóa.'
                        )
                    )
                else:
                    legacy.delete()
                    removed_legacy.append(legacy_name)

        if removed_legacy:
            self.stdout.write(f'Đã dọn nhóm cũ chưa dùng: {", ".join(removed_legacy)}.')

        if all_missing_models:
            self.stdout.write(
                self.style.WARNING(
                    f'Bỏ qua {len(all_missing_models)} model chưa cài/migrate ở nhánh hiện tại; '
                    'chạy lại setup_groups sau khi merge các module Sprint 2–3.'
                )
            )
        if all_missing_codenames:
            self.stdout.write(
                self.style.WARNING(
                    f'Quyền tùy biến chưa có trong DB: {", ".join(sorted(all_missing_codenames))}'
                )
            )

        self.stdout.write(
            self.style.SUCCESS(
                f'Đã đồng bộ {len(GROUP_NAMES)} nhóm quyền chuẩn (tạo mới: {created_count}).'
            )
        )
