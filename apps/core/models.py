from django.core.exceptions import ValidationError
from django.db import models

from .validators import validate_banner_video_file, validate_image_file


class SiteSetting(models.Model):
    """DB-01: Cấu hình chung toàn website (Singleton)."""

    company_name = models.CharField('Tên công ty', max_length=255, default='Tổng công ty Cổ phần Bảo hiểm Bảo Long')
    short_name = models.CharField('Tên viết tắt', max_length=100, default='Bảo Long')
    slogan = models.CharField('Khẩu hiệu', max_length=255, blank=True, default='')
    logo = models.ImageField('Logo chính', upload_to='core/logo/', blank=True, null=True, validators=[validate_image_file])
    logo_white = models.ImageField('Logo trắng', upload_to='core/logo/', blank=True, null=True, validators=[validate_image_file])
    favicon = models.ImageField('Favicon', upload_to='core/logo/', blank=True, null=True, validators=[validate_image_file])

    hotline = models.CharField('Hotline', max_length=50, default='1900 54 55 17')
    email = models.EmailField('Email liên hệ', default='info@baolong.vn')
    address = models.TextField('Địa chỉ trụ sở', blank=True, default='')
    working_hours = models.CharField('Giờ làm việc', max_length=255, blank=True, default='')
    tax_code = models.CharField('Mã số thuế', max_length=50, blank=True, default='')

    facebook_url = models.URLField('Facebook URL', blank=True, default='')
    youtube_url = models.URLField('YouTube URL', blank=True, default='')
    zalo_url = models.URLField('Zalo URL', blank=True, default='')
    linkedin_url = models.URLField('LinkedIn URL', blank=True, default='')

    footer_copyright = models.CharField('Bản quyền footer', max_length=255, blank=True, default='')
    updated_at = models.DateTimeField('Cập nhật lúc', auto_now=True)

    class Meta:
        verbose_name = 'Cấu hình website'
        verbose_name_plural = 'Cấu hình website'

    def __str__(self):
        return self.company_name

    def save(self, *args, **kwargs):
        if not self.pk and SiteSetting.objects.exists():
            existing = SiteSetting.objects.first()
            self.pk = existing.pk
        super().save(*args, **kwargs)

    @classmethod
    def get_solo(cls):
        obj = cls.objects.first()
        if obj is None:
            obj = cls.objects.create()
        return obj


class MenuItem(models.Model):
    """DB-02: Menu điều hướng đa cấp (tối đa 3 cấp)."""

    class Position(models.TextChoices):
        HEADER = 'header', 'Header chính'
        FOOTER_COL1 = 'footer_col1', 'Footer cột 1'
        FOOTER_COL2 = 'footer_col2', 'Footer cột 2'
        BCTN_HEADER = 'bctn_header', 'Header Báo cáo thường niên'

    title = models.CharField('Tiêu đề', max_length=150)
    url = models.CharField('Đường dẫn', max_length=255)
    position = models.CharField('Vị trí', max_length=20, choices=Position.choices, default=Position.HEADER)
    parent = models.ForeignKey(
        'self',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='children',
        verbose_name='Menu cha',
    )
    sort_order = models.PositiveIntegerField('Thứ tự', default=0)
    open_in_new_tab = models.BooleanField('Mở tab mới', default=False)
    is_active = models.BooleanField('Hiển thị', default=True)

    class Meta:
        verbose_name = 'Mục menu'
        verbose_name_plural = 'Mục menu'
        ordering = ['position', 'sort_order', 'id']

    def __str__(self):
        return f'{self.get_position_display()} - {self.title}'

    def clean(self):
        super().clean()
        if self.parent_id:
            if self.pk and self.parent_id == self.pk:
                raise ValidationError({'parent': 'Menu không thể tự làm cha của chính nó.'})
            depth = 1
            ancestor = self.parent
            visited = {self.pk} if self.pk else set()
            while ancestor is not None:
                if ancestor.pk in visited:
                    raise ValidationError({'parent': 'Phát hiện vòng lặp menu cha - con.'})
                visited.add(ancestor.pk)
                depth += 1
                if depth > 3:
                    raise ValidationError({'parent': 'Menu chỉ hỗ trợ tối đa 3 cấp.'})
                ancestor = ancestor.parent


class Banner(models.Model):
    """DB-03: Banner & Hero slide (hỗ trợ ảnh hoặc video MP4/WebM <= 30MB)."""

    class Placement(models.TextChoices):
        HOME_HERO = 'home_hero', 'Hero trang chủ'
        HOME_PROMO = 'home_promo', 'Banner quảng bá trang chủ'
        PRODUCT_TOP = 'product_top', 'Đầu trang sản phẩm'

    title = models.CharField('Tiêu đề', max_length=200)
    subtitle = models.CharField('Phụ đề', max_length=300, blank=True, default='')
    placement = models.CharField('Vị trí', max_length=30, choices=Placement.choices, default=Placement.HOME_HERO)
    image = models.ImageField('Ảnh banner', upload_to='core/banners/', blank=True, null=True, validators=[validate_image_file])
    video_file = models.FileField(
        'Video banner (<= 30MB)',
        upload_to='core/banners/videos/',
        blank=True,
        null=True,
        validators=[validate_banner_video_file],
    )
    cta_label = models.CharField('Nhãn nút CTA', max_length=80, blank=True, default='')
    cta_url = models.CharField('Liên kết CTA', max_length=255, blank=True, default='')
    sort_order = models.PositiveIntegerField('Thứ tự', default=0)
    start_at = models.DateTimeField('Bắt đầu hiển thị', null=True, blank=True)
    end_at = models.DateTimeField('Kết thúc hiển thị', null=True, blank=True)
    is_active = models.BooleanField('Kích hoạt', default=True)
    created_at = models.DateTimeField('Ngày tạo', auto_now_add=True)

    class Meta:
        verbose_name = 'Banner'
        verbose_name_plural = 'Banner'
        ordering = ['placement', 'sort_order', '-created_at']

    def __str__(self):
        return self.title

    def clean(self):
        super().clean()
        if not self.image and not self.video_file:
            raise ValidationError('Banner phải có ít nhất một ảnh hoặc một video.')
        if self.start_at and self.end_at and self.start_at > self.end_at:
            raise ValidationError({'end_at': 'Thời gian kết thúc phải sau thời gian bắt đầu.'})


class FAQ(models.Model):
    """Câu hỏi thường gặp dùng chung trên toàn hệ thống."""

    class Category(models.TextChoices):
        GENERAL = 'general', 'Thông tin chung'
        PRODUCT = 'product', 'Sản phẩm bảo hiểm'
        CLAIM = 'claim', 'Bồi thường'
        INVESTOR = 'investor', 'Quan hệ cổ đông'

    category = models.CharField('Nhóm câu hỏi', max_length=30, choices=Category.choices, default=Category.GENERAL)
    question = models.CharField('Câu hỏi', max_length=300)
    answer = models.TextField('Câu trả lời')
    sort_order = models.PositiveIntegerField('Thứ tự', default=0)
    is_featured = models.BooleanField('Hiển thị nổi bật', default=False)
    is_active = models.BooleanField('Hiển thị', default=True)
    created_at = models.DateTimeField('Ngày tạo', auto_now_add=True)

    class Meta:
        verbose_name = 'Câu hỏi thường gặp'
        verbose_name_plural = 'Câu hỏi thường gặp'
        ordering = ['category', 'sort_order', 'id']

    def __str__(self):
        return self.question


class PageBanner(models.Model):
    """Banner đầu trang cho các trang con dùng chung."""

    page_key = models.SlugField('Mã trang', max_length=80, unique=True)
    title = models.CharField('Tiêu đề', max_length=200)
    subtitle = models.CharField('Mô tả ngắn', max_length=300, blank=True, default='')
    image = models.ImageField('Ảnh nền', upload_to='core/page_banners/', blank=True, null=True, validators=[validate_image_file])
    is_active = models.BooleanField('Hiển thị', default=True)
    updated_at = models.DateTimeField('Cập nhật lúc', auto_now=True)

    class Meta:
        verbose_name = 'Banner trang con'
        verbose_name_plural = 'Banner trang con'
        ordering = ['page_key']

    def __str__(self):
        return f'{self.page_key} - {self.title}'


class CTABlock(models.Model):
    """Khối kêu gọi hành động (CTA) dùng chung."""

    block_key = models.SlugField('Mã khối CTA', max_length=80, unique=True)
    title = models.CharField('Tiêu đề', max_length=200)
    description = models.TextField('Nội dung ngắn', blank=True, default='')
    primary_label = models.CharField('Nhãn nút chính', max_length=80, blank=True, default='')
    primary_url = models.CharField('Liên kết nút chính', max_length=255, blank=True, default='')
    secondary_label = models.CharField('Nhãn nút phụ', max_length=80, blank=True, default='')
    secondary_url = models.CharField('Liên kết nút phụ', max_length=255, blank=True, default='')
    is_active = models.BooleanField('Hiển thị', default=True)
    updated_at = models.DateTimeField('Cập nhật lúc', auto_now=True)

    class Meta:
        verbose_name = 'Khối CTA'
        verbose_name_plural = 'Khối CTA'
        ordering = ['block_key']

    def __str__(self):
        return f'{self.block_key} - {self.title}'
