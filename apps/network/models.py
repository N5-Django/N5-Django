from urllib.parse import quote_plus

from django.core.exceptions import ValidationError
from django.db import models


class Province(models.Model):
    """DB-19: Tỉnh/thành phố (1 cấp, dùng chung cho Tuyển dụng, Mạng lưới, Biểu mẫu)."""

    class Region(models.TextChoices):
        NORTH = 'NORTH', 'Miền Bắc'
        CENTRAL = 'CENTRAL', 'Miền Trung'
        SOUTH = 'SOUTH', 'Miền Nam'

    code = models.CharField('Mã tỉnh', max_length=10, unique=True)
    name = models.CharField('Tên tỉnh/thành', max_length=100)
    region = models.CharField('Miền', max_length=10, choices=Region.choices, default=Region.SOUTH)
    sort_order = models.PositiveSmallIntegerField('Thứ tự', default=0)

    class Meta:
        verbose_name = 'Tỉnh / Thành phố'
        verbose_name_plural = 'Tỉnh / Thành phố'
        ordering = ['sort_order', 'name', 'id']
        indexes = [
            models.Index(fields=['region', 'sort_order'], name='idx_province_region_order'),
        ]

    def __str__(self):
        return self.name


class Branch(models.Model):
    """DB-20: Đơn vị mạng lưới phân cấp (Trụ sở, Công ty thành viên, VPKD, Điểm giao dịch)."""

    class BranchType(models.TextChoices):
        HEAD_OFFICE = 'HEAD_OFFICE', 'Trụ sở chính'
        MEMBER = 'MEMBER', 'Công ty thành viên'
        SALES_OFFICE = 'SALES_OFFICE', 'Văn phòng kinh doanh'
        POINT = 'POINT', 'Điểm giao dịch'

    parent = models.ForeignKey(
        'self',
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name='children',
        verbose_name='Đơn vị cấp trên',
    )
    province = models.ForeignKey(
        Province,
        on_delete=models.PROTECT,
        related_name='branches',
        verbose_name='Tỉnh / Thành phố',
    )
    branch_type = models.CharField(
        'Loại đơn vị',
        max_length=20,
        choices=BranchType.choices,
        default=BranchType.MEMBER,
    )
    name = models.CharField('Tên đơn vị', max_length=255)
    address = models.CharField('Địa chỉ', max_length=300)
    phone = models.CharField('Điện thoại', max_length=30, blank=True, default='')
    fax = models.CharField('Fax', max_length=30, blank=True, default='')
    email = models.EmailField('Email đơn vị', blank=True, default='')
    latitude = models.DecimalField(
        'Vĩ độ',
        max_digits=9,
        decimal_places=6,
        null=True,
        blank=True,
        help_text='Trong khoảng [-90, 90]. Nhập đủ cả vĩ độ và kinh độ hoặc để trống cả hai.',
    )
    longitude = models.DecimalField(
        'Kinh độ',
        max_digits=9,
        decimal_places=6,
        null=True,
        blank=True,
        help_text='Trong khoảng [-180, 180]. Nhập đủ cả vĩ độ và kinh độ hoặc để trống cả hai.',
    )
    sort_order = models.PositiveSmallIntegerField('Thứ tự', default=0)
    is_active = models.BooleanField('Hiển thị', default=True)

    class Meta:
        verbose_name = 'Đơn vị mạng lưới'
        verbose_name_plural = 'Đơn vị mạng lưới'
        ordering = ['sort_order', 'id']
        indexes = [
            models.Index(
                fields=['province', 'branch_type', 'is_active'],
                name='idx_branch_prov_type_active',
            ),
            models.Index(fields=['parent', 'sort_order'], name='idx_branch_parent_order'),
        ]
        constraints = [
            models.CheckConstraint(
                condition=(
                    models.Q(latitude__isnull=True, longitude__isnull=True)
                    | models.Q(latitude__isnull=False, longitude__isnull=False)
                ),
                name='chk_branch_lat_lon_pair',
            ),
            models.CheckConstraint(
                condition=models.Q(latitude__isnull=True)
                | (models.Q(latitude__gte=-90) & models.Q(latitude__lte=90)),
                name='chk_branch_lat_range',
            ),
            models.CheckConstraint(
                condition=models.Q(longitude__isnull=True)
                | (models.Q(longitude__gte=-180) & models.Q(longitude__lte=180)),
                name='chk_branch_lon_range',
            ),
        ]

    def __str__(self):
        return f'{self.name} ({self.province.name})'

    def clean(self):
        super().clean()
        if self.parent_id:
            if self.pk and self.parent_id == self.pk:
                raise ValidationError({'parent': 'Đơn vị không thể tự làm cấp trên của chính nó.'})
            ancestor = self.parent
            visited = {self.pk} if self.pk else set()
            while ancestor is not None:
                if ancestor.pk in visited:
                    raise ValidationError({'parent': 'Phát hiện vòng lặp đơn vị cấp trên - cấp dưới.'})
                visited.add(ancestor.pk)
                ancestor = ancestor.parent

        has_lat = self.latitude is not None
        has_lon = self.longitude is not None
        if has_lat != has_lon:
            raise ValidationError('Phải nhập đủ cả Vĩ độ và Kinh độ, hoặc bỏ trống cả hai (VR-015).')
        if has_lat and not (-90 <= float(self.latitude) <= 90):
            raise ValidationError({'latitude': 'Vĩ độ phải nằm trong khoảng [-90, 90].'})
        if has_lon and not (-180 <= float(self.longitude) <= 180):
            raise ValidationError({'longitude': 'Kinh độ phải nằm trong khoảng [-180, 180].'})

    def display_no(self):
        """Tính STT phân cấp (vd: 2, 2.1) dựa theo parent và sort_order anh em cùng cấp."""
        parts = []
        current = self
        visited = set()
        while current is not None and current.pk not in visited:
            visited.add(current.pk)
            siblings = list(
                Branch.objects.filter(parent_id=current.parent_id, is_active=True)
                .order_by('sort_order', 'id')
                .values_list('id', flat=True)
            )
            idx = siblings.index(current.pk) + 1 if current.pk in siblings else 1
            parts.append(str(idx))
            current = current.parent
        return '.'.join(reversed(parts))

    def maps_url(self):
        if self.latitude is not None and self.longitude is not None:
            return f'https://maps.google.com/?q={self.latitude},{self.longitude}'
        query = f'{self.name}, {self.address}'
        return f'https://maps.google.com/?q={quote_plus(query)}'

    def maps_embed_url(self):
        """URL nhúng Google Maps trực quan không cần API key."""
        if self.latitude is not None and self.longitude is not None:
            return f'https://maps.google.com/maps?q={self.latitude},{self.longitude}&z=15&output=embed'
        query = f'{self.name}, {self.address}'
        return f'https://maps.google.com/maps?q={quote_plus(query)}&z=15&output=embed'
