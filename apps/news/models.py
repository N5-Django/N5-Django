from django.db import models
from django.utils import timezone

from apps.core.validators import validate_image_file
from .services import sanitize_translated_fields
from .validators import validate_investor_document_file


class NewsCategory(models.Model):
    """Chuyên mục tin tức."""

    name = models.CharField('Tên chuyên mục', max_length=200)
    slug = models.SlugField('Đường dẫn (slug)', max_length=200, unique=True)
    description = models.TextField('Mô tả', blank=True, default='')
    sort_order = models.PositiveIntegerField('Thứ tự', default=0)
    is_active = models.BooleanField('Hiển thị', default=True)

    class Meta:
        verbose_name = 'Chuyên mục tin tức'
        verbose_name_plural = 'Chuyên mục tin tức'
        ordering = ['sort_order', 'id']

    def __str__(self):
        return self.name


class Article(models.Model):
    """Bài viết tin tức & sự kiện."""

    category = models.ForeignKey(
        NewsCategory,
        on_delete=models.PROTECT,
        related_name='articles',
        verbose_name='Chuyên mục',
    )
    title = models.CharField('Tiêu đề', max_length=255)
    slug = models.SlugField('Đường dẫn (slug)', max_length=255, unique=True)
    summary = models.TextField('Tóm tắt ngắn', blank=True, default='')
    content = models.TextField('Nội dung chi tiết', blank=True, default='')
    thumbnail = models.ImageField(
        'Ảnh đại diện',
        upload_to='news/thumbnails/',
        blank=True,
        null=True,
        validators=[validate_image_file],
    )
    author_name = models.CharField('Tác giả', max_length=120, blank=True, default='')
    is_featured = models.BooleanField('Tin nổi bật', default=False)
    is_published = models.BooleanField('Xuất bản', default=True)
    published_at = models.DateTimeField('Ngày xuất bản', default=timezone.now)
    views_count = models.PositiveIntegerField('Lượt xem', default=0)
    created_at = models.DateTimeField('Tạo lúc', auto_now_add=True)
    updated_at = models.DateTimeField('Cập nhật lúc', auto_now=True)

    class Meta:
        verbose_name = 'Bài viết'
        verbose_name_plural = 'Bài viết'
        ordering = ['-published_at', '-id']

    def __str__(self):
        return self.title

    def save(self, *args, **kwargs):
        sanitize_translated_fields(self, ('content',))
        super().save(*args, **kwargs)


class InvestorDocType(models.Model):
    """Loại tài liệu Quan hệ cổ đông."""

    name = models.CharField('Tên loại tài liệu', max_length=200)
    slug = models.SlugField('Đường dẫn (slug)', max_length=200, unique=True)
    description = models.TextField('Mô tả', blank=True, default='')
    sort_order = models.PositiveIntegerField('Thứ tự', default=0)
    is_active = models.BooleanField('Hiển thị', default=True)

    class Meta:
        verbose_name = 'Loại tài liệu cổ đông'
        verbose_name_plural = 'Loại tài liệu cổ đông'
        ordering = ['sort_order', 'id']

    def __str__(self):
        return self.name


class InvestorDocument(models.Model):
    """Tài liệu Quan hệ cổ đông (BCTC, Nghị quyết ĐHĐCĐ, Điều lệ...)."""

    doc_type = models.ForeignKey(
        InvestorDocType,
        on_delete=models.PROTECT,
        related_name='documents',
        verbose_name='Loại tài liệu',
    )
    title = models.CharField('Tên tài liệu', max_length=255)
    year = models.PositiveIntegerField('Năm')
    published_date = models.DateField('Ngày công bố', default=timezone.localdate)
    file = models.FileField(
        'Tệp đính kèm',
        upload_to='investors/docs/',
        validators=[validate_investor_document_file],
    )
    summary = models.TextField('Tóm tắt', blank=True, default='')
    is_published = models.BooleanField('Công bố', default=True)
    download_count = models.PositiveIntegerField('Lượt tải', default=0)
    created_at = models.DateTimeField('Tạo lúc', auto_now_add=True)
    updated_at = models.DateTimeField('Cập nhật lúc', auto_now=True)

    class Meta:
        verbose_name = 'Tài liệu cổ đông'
        verbose_name_plural = 'Tài liệu cổ đông'
        ordering = ['-year', '-published_date', '-id']

    def __str__(self):
        return f'{self.year} - {self.title}'
