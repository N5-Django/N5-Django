"""MOD-03 products – Sản phẩm bảo hiểm (SDS v1.1: DB-10 → DB-13)."""

import nh3
from django.core.exceptions import ValidationError
from django.db import models
from django.db.models import Q
from django.urls import reverse

from .validators import validate_https_url, validate_product_document, validate_product_image

# Đường dẫn cố định trong urls.py, không được dùng làm slug sản phẩm.
RESERVED_PRODUCT_SLUGS = {
    'ca-nhan',
    'doanh-nghiep',
    'san-pham-ca-nhan',
    'san-pham-doanh-nghiep',
    'san-pham-tren-moi-truong-mang',
    'cong-bo-san-pham-moi',
}


class ProductCategory(models.Model):
    """DB-10: Danh mục sản phẩm 2 cấp theo nhóm khách hàng cá nhân / doanh nghiệp."""

    class CustomerType(models.TextChoices):
        PERSONAL = 'PERSONAL', 'Cá nhân'
        BUSINESS = 'BUSINESS', 'Doanh nghiệp'

    parent = models.ForeignKey(
        'self',
        verbose_name='Danh mục cha',
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name='children',
    )
    customer_type = models.CharField('Nhóm khách hàng', max_length=12, choices=CustomerType.choices)
    name = models.CharField('Tên danh mục', max_length=150)
    slug = models.SlugField('Đường dẫn', max_length=160, unique=True)
    description = models.TextField('Mô tả ngắn', blank=True, null=True)
    icon = models.ImageField(
        'Biểu tượng', upload_to='products/icons/', blank=True, null=True, validators=[validate_product_image]
    )
    image = models.ImageField(
        'Ảnh đại diện', upload_to='products/categories/', blank=True, null=True, validators=[validate_product_image]
    )
    sort_order = models.PositiveSmallIntegerField('Thứ tự', default=0)
    is_active = models.BooleanField('Hiển thị', default=True)

    class Meta:
        verbose_name = 'Danh mục sản phẩm'
        verbose_name_plural = 'Danh mục sản phẩm'
        ordering = ['customer_type', 'sort_order', 'id']
        indexes = [
            models.Index(fields=['customer_type', 'parent', 'sort_order'], name='pd_cat_type_parent_idx'),
        ]

    def __str__(self):
        if self.parent_id:
            return f'{self.parent.name} › {self.name}'
        return self.name

    def clean(self):
        super().clean()
        if not self.parent_id:
            return
        if self.pk and self.parent_id == self.pk:
            raise ValidationError({'parent': 'Danh mục không thể là cha của chính nó.'})
        if self.parent.parent_id:
            raise ValidationError({'parent': 'Danh mục chỉ có 2 cấp: hãy chọn danh mục cấp 1 làm danh mục cha.'})
        if self.pk and self.children.exists():
            raise ValidationError({'parent': 'Danh mục đang có danh mục con nên không thể chuyển thành cấp 2.'})
        if self.customer_type and self.parent.customer_type != self.customer_type:
            raise ValidationError({'customer_type': 'Danh mục con phải cùng nhóm khách hàng với danh mục cha.'})

    @property
    def is_visible(self):
        """Danh mục hiển thị khi chính nó và danh mục cha (nếu có) đều bật."""
        return self.is_active and (self.parent is None or self.parent.is_active)


class ProductQuerySet(models.QuerySet):
    def visible(self):
        """BR-002: chỉ sản phẩm ACTIVE thuộc danh mục đang bật (kể cả danh mục cha)."""
        return self.filter(
            status=Product.Status.ACTIVE,
            category__is_active=True,
        ).filter(Q(category__parent__isnull=True) | Q(category__parent__is_active=True))


class Product(models.Model):
    """DB-11: Sản phẩm bảo hiểm."""

    class Status(models.TextChoices):
        DRAFT = 'DRAFT', 'Bản nháp'
        ACTIVE = 'ACTIVE', 'Đang hiển thị'
        HIDDEN = 'HIDDEN', 'Đã ẩn'

    category = models.ForeignKey(
        ProductCategory,
        verbose_name='Danh mục',
        on_delete=models.PROTECT,
        related_name='products',
    )
    code = models.CharField('Mã sản phẩm', max_length=30, unique=True, blank=True, null=True)
    name = models.CharField('Tên sản phẩm', max_length=255)
    slug = models.SlugField('Đường dẫn', max_length=255, unique=True)
    summary = models.TextField('Mô tả ngắn', blank=True, null=True)
    thumbnail = models.ImageField('Ảnh thẻ', upload_to='products/thumbs/', validators=[validate_product_image])
    banner = models.ImageField(
        'Ảnh đầu trang', upload_to='products/banners/', blank=True, null=True, validators=[validate_product_image]
    )
    is_featured = models.BooleanField('Nổi bật trang chủ', default=False)
    is_online_sale = models.BooleanField('Bán online', default=False)
    buy_url = models.URLField(
        'Link mua online', max_length=300, blank=True, null=True, validators=[validate_https_url]
    )
    status = models.CharField('Trạng thái', max_length=10, choices=Status.choices, default=Status.DRAFT)
    sort_order = models.PositiveSmallIntegerField('Thứ tự', default=0)
    seo_title = models.CharField('Tiêu đề SEO', max_length=200, blank=True, null=True)
    seo_description = models.CharField('Mô tả SEO', max_length=300, blank=True, null=True)
    created_at = models.DateTimeField('Ngày tạo', auto_now_add=True)
    updated_at = models.DateTimeField('Cập nhật lúc', auto_now=True)

    objects = ProductQuerySet.as_manager()

    class Meta:
        verbose_name = 'Sản phẩm'
        verbose_name_plural = 'Sản phẩm'
        ordering = ['sort_order', 'id']
        indexes = [
            models.Index(fields=['category', 'status', 'sort_order'], name='pd_prod_cat_status_idx'),
            models.Index(fields=['is_featured'], name='pd_prod_featured_idx'),
        ]
        constraints = [
            # VR-007 ở mức CSDL: bán online thì phải có link mua.
            models.CheckConstraint(
                condition=Q(is_online_sale=False) | (Q(buy_url__isnull=False) & ~Q(buy_url='')),
                name='products_product_online_sale_buy_url',
            ),
        ]

    def __str__(self):
        return self.name

    def clean(self):
        super().clean()
        errors = {}
        if self.slug in RESERVED_PRODUCT_SLUGS:
            errors['slug'] = f'Đường dẫn "{self.slug}" đã dành cho trang có sẵn, vui lòng chọn đường dẫn khác.'
        if self.is_online_sale and not self.buy_url:
            errors['buy_url'] = 'Sản phẩm bán online bắt buộc nhập link mua (https://).'
        if errors:
            raise ValidationError(errors)

    def save(self, *args, **kwargs):
        # Chuỗi rỗng lưu thành NULL để không vướng UNIQUE(code) và CHECK(buy_url).
        self.code = self.code or None
        self.buy_url = self.buy_url or None
        super().save(*args, **kwargs)

    def get_absolute_url(self):
        return reverse('products:detail', kwargs={'slug': self.slug})

    def meta_title(self):
        return self.seo_title or self.name

    def meta_description(self):
        return self.seo_description or self.summary or ''


class ProductTab(models.Model):
    """DB-12: Tab nội dung của sản phẩm (Quyền lợi, Đối tượng, Phí, Hồ sơ bồi thường, Câu hỏi thường gặp)."""

    product = models.ForeignKey(Product, verbose_name='Sản phẩm', on_delete=models.CASCADE, related_name='tabs')
    title = models.CharField('Tên tab', max_length=150)
    content = models.TextField('Nội dung')
    sort_order = models.PositiveSmallIntegerField('Thứ tự', default=0)
    is_active = models.BooleanField('Hiển thị', default=True)

    class Meta:
        verbose_name = 'Tab nội dung'
        verbose_name_plural = 'Tab nội dung'
        ordering = ['sort_order', 'id']
        indexes = [models.Index(fields=['product', 'sort_order'], name='pd_tab_product_idx')]

    def __str__(self):
        return self.title

    def save(self, *args, **kwargs):
        # Làm sạch HTML từ trình soạn thảo trước khi lưu (chống XSS).
        for field in ('content', 'content_vi', 'content_en'):
            value = getattr(self, field, None)
            if value:
                setattr(self, field, nh3.clean(value))
        super().save(*args, **kwargs)


class ProductDocument(models.Model):
    """DB-13: Tài liệu tải về của sản phẩm (quy tắc, biểu mẫu, brochure)."""

    class DocType(models.TextChoices):
        RULE = 'RULE', 'Quy tắc bảo hiểm'
        FORM = 'FORM', 'Biểu mẫu'
        BROCHURE = 'BROCHURE', 'Tờ rơi'
        OTHER = 'OTHER', 'Khác'

    product = models.ForeignKey(
        Product, verbose_name='Sản phẩm', on_delete=models.CASCADE, related_name='documents'
    )
    doc_type = models.CharField('Loại tài liệu', max_length=10, choices=DocType.choices, default=DocType.RULE)
    title = models.CharField('Tên tài liệu', max_length=255)
    file = models.FileField(
        'Tệp tải về',
        upload_to='products/documents/%Y/',
        validators=[validate_product_document],
        help_text='Chỉ nhận .pdf, .doc, .docx, tối đa 20 MB.',
    )
    sort_order = models.PositiveSmallIntegerField('Thứ tự', default=0)
    is_active = models.BooleanField('Hiển thị', default=True)

    class Meta:
        verbose_name = 'Tài liệu tải về'
        verbose_name_plural = 'Tài liệu tải về'
        ordering = ['sort_order', 'id']
        indexes = [models.Index(fields=['product', 'sort_order'], name='pd_doc_product_idx')]

    def __str__(self):
        return self.title
