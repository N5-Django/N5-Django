from django.db import models
from django.urls import reverse

from apps.core.validators import validate_image_file
from .services import sanitize_translated_fields


class StaticPage(models.Model):
    """Trang tĩnh & các trang nội dung giới thiệu doanh nghiệp."""

    class PageType(models.TextChoices):
        ABOUT = 'about', 'Giới thiệu chung'
        HISTORY = 'history', 'Lịch sử hình thành'
        VISION_MISSION = 'vision_mission', 'Tầm nhìn & Sứ mệnh'
        LEADERSHIP = 'leadership', 'Ban lãnh đạo'
        AWARDS = 'awards', 'Giải thưởng & Danh hiệu'
        CUSTOM = 'custom', 'Trang tùy chỉnh'

    title = models.CharField('Tiêu đề', max_length=255)
    slug = models.SlugField('Đường dẫn (slug)', max_length=255, unique=True)
    page_type = models.CharField(
        'Loại trang',
        max_length=30,
        choices=PageType.choices,
        default=PageType.CUSTOM,
    )
    summary = models.TextField('Tóm tắt ngắn', blank=True, default='')
    content = models.TextField('Nội dung chi tiết', blank=True, default='')
    banner_image = models.ImageField(
        'Ảnh banner',
        upload_to='pages/banners/',
        blank=True,
        null=True,
        validators=[validate_image_file],
    )
    seo_title = models.CharField('SEO Title', max_length=255, blank=True, default='')
    seo_description = models.CharField('SEO Description', max_length=320, blank=True, default='')
    sort_order = models.PositiveIntegerField('Thứ tự', default=0)
    is_published = models.BooleanField('Hiển thị', default=True)
    created_at = models.DateTimeField('Tạo lúc', auto_now_add=True)
    updated_at = models.DateTimeField('Cập nhật lúc', auto_now=True)

    class Meta:
        verbose_name = 'Trang tĩnh'
        verbose_name_plural = 'Trang tĩnh'
        ordering = ['sort_order', 'id']

    def __str__(self):
        return self.title

    def get_absolute_url(self):
        """Nội dung của mục Giới thiệu có trang riêng; trang tùy chỉnh mở theo slug."""
        route = {
            self.PageType.ABOUT: 'pages:about',
            self.PageType.VISION_MISSION: 'pages:about',
            self.PageType.HISTORY: 'pages:history',
            self.PageType.LEADERSHIP: 'pages:leadership',
            self.PageType.AWARDS: 'pages:awards',
        }.get(self.page_type)
        return reverse(route) if route else reverse('pages:static_detail', args=[self.slug])

    def save(self, *args, **kwargs):
        sanitize_translated_fields(self, ('content',))
        super().save(*args, **kwargs)


class CoreValue(models.Model):
    """Giá trị cốt lõi của Bảo hiểm Bảo Long."""

    title = models.CharField('Giá trị cốt lõi', max_length=200)
    description = models.TextField('Mô tả', blank=True, default='')
    icon = models.CharField('Biểu tượng (emoji / class)', max_length=64, blank=True, default='🛡️')
    sort_order = models.PositiveIntegerField('Thứ tự', default=0)
    is_active = models.BooleanField('Hiển thị', default=True)

    class Meta:
        verbose_name = 'Giá trị cốt lõi'
        verbose_name_plural = 'Giá trị cốt lõi'
        ordering = ['sort_order', 'id']

    def __str__(self):
        return self.title


class HistoryMilestone(models.Model):
    """Các cột mốc lịch sử hình thành và phát triển."""

    year = models.PositiveIntegerField('Năm')
    title = models.CharField('Tiêu đề cột mốc', max_length=255)
    description = models.TextField('Mô tả chi tiết', blank=True, default='')
    image = models.ImageField(
        'Ảnh minh họa',
        upload_to='pages/history/',
        blank=True,
        null=True,
        validators=[validate_image_file],
    )
    sort_order = models.PositiveIntegerField('Thứ tự', default=0)
    is_active = models.BooleanField('Hiển thị', default=True)

    class Meta:
        verbose_name = 'Cột mốc lịch sử'
        verbose_name_plural = 'Cột mốc lịch sử'
        ordering = ['year', 'sort_order', 'id']

    def __str__(self):
        return f'{self.year} - {self.title}'


class Leader(models.Model):
    """Ban lãnh đạo (HĐQT, Ban điều hành, Ban kiểm soát)."""

    class Group(models.TextChoices):
        BOD = 'bod', 'Hội đồng quản trị'
        EXEC = 'exec', 'Ban điều hành'
        SUPERVISORY = 'supervisory', 'Ban kiểm soát'

    full_name = models.CharField('Họ và tên', max_length=200)
    position = models.CharField('Chức vụ', max_length=200)
    group = models.CharField('Khối lãnh đạo', max_length=20, choices=Group.choices, default=Group.EXEC)
    bio = models.TextField('Tiểu sử / Kinh nghiệm', blank=True, default='')
    photo = models.ImageField(
        'Ảnh chân dung',
        upload_to='pages/leaders/',
        blank=True,
        null=True,
        validators=[validate_image_file],
    )
    sort_order = models.PositiveIntegerField('Thứ tự', default=0)
    is_active = models.BooleanField('Hiển thị', default=True)

    class Meta:
        verbose_name = 'Ban lãnh đạo'
        verbose_name_plural = 'Ban lãnh đạo'
        ordering = ['group', 'sort_order', 'id']

    def __str__(self):
        return f'{self.full_name} ({self.position})'

    def save(self, *args, **kwargs):
        sanitize_translated_fields(self, ('bio',))
        super().save(*args, **kwargs)


class Award(models.Model):
    """Giải thưởng & Danh hiệu."""

    title = models.CharField('Tên giải thưởng', max_length=255)
    organization = models.CharField('Đơn vị trao tặng', max_length=255, blank=True, default='')
    year = models.PositiveIntegerField('Năm đạt giải')
    description = models.TextField('Mô tả', blank=True, default='')
    image = models.ImageField(
        'Ảnh cúp / chứng nhận',
        upload_to='pages/awards/',
        blank=True,
        null=True,
        validators=[validate_image_file],
    )
    sort_order = models.PositiveIntegerField('Thứ tự', default=0)
    is_active = models.BooleanField('Hiển thị', default=True)

    class Meta:
        verbose_name = 'Giải thưởng'
        verbose_name_plural = 'Giải thưởng'
        ordering = ['-year', 'sort_order', 'id']

    def __str__(self):
        return f'{self.year} - {self.title}'

