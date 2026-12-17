from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import MaxLengthValidator, MinLengthValidator
from django.db import models
from django.utils import timezone

from apps.core.storage import private_storage
from apps.core.validators import validate_claim_attachment_file, validate_phone_vn
from apps.network.models import Province


class ContactRequest(models.Model):
    """DB-21: Yêu cầu từ biểu mẫu công khai (liên hệ, tư vấn, đại lý, thông báo tổn thất)."""

    class RequestType(models.TextChoices):
        CONTACT = 'CONTACT', 'Liên hệ chung'
        CONSULT = 'CONSULT', 'Tư vấn sản phẩm'
        AGENT = 'AGENT', 'Đăng ký làm đại lý'
        CLAIM = 'CLAIM', 'Thông báo tổn thất'
        FEEDBACK = 'FEEDBACK', 'Góp ý / Khiếu nại'

    class Status(models.TextChoices):
        NEW = 'NEW', 'Mới tiếp nhận'
        IN_PROGRESS = 'IN_PROGRESS', 'Đang xử lý'
        DONE = 'DONE', 'Đã hoàn tất'
        SPAM = 'SPAM', 'Thư rác (SPAM)'

    request_type = models.CharField(
        'Loại yêu cầu',
        max_length=12,
        choices=RequestType.choices,
        default=RequestType.CONTACT,
    )
    full_name = models.CharField('Họ và tên', max_length=150, validators=[MinLengthValidator(2)])
    phone = models.CharField('Số điện thoại', max_length=15, validators=[validate_phone_vn])
    email = models.EmailField('Email', blank=True, default='')
    province = models.ForeignKey(
        Province,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='contact_requests',
        verbose_name='Tỉnh / Thành phố',
    )
    product = models.ForeignKey(
        'products.Product',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='contact_requests',
        verbose_name='Sản phẩm bảo hiểm',
    )
    product_slug = models.SlugField('Mã đường dẫn sản phẩm', max_length=255, blank=True, default='')
    product_name = models.CharField('Sản phẩm quan tâm', max_length=255, blank=True, default='')
    policy_number = models.CharField(
        'Số Hợp đồng / GCN (khách tự khai)',
        max_length=50,
        blank=True,
        default='',
        help_text='Chỉ mang tính tham chiếu, không xác thực hợp đồng lõi (BR-009).',
    )
    subject = models.CharField('Tiêu đề', max_length=255, blank=True, default='')
    message = models.TextField('Nội dung', validators=[MaxLengthValidator(3000)])
    attachment = models.FileField(
        'Tệp đính kèm (Private)',
        upload_to='contact/%Y/%m/',
        storage=private_storage,
        blank=True,
        null=True,
        validators=[validate_claim_attachment_file],
    )
    consent = models.BooleanField(
        'Đồng ý xử lý dữ liệu cá nhân',
        help_text='Theo Nghị định 13/2023/NĐ-CP; dữ liệu lưu tối đa 24 tháng (SPAM 30 ngày).',
    )
    status = models.CharField('Trạng thái', max_length=12, choices=Status.choices, default=Status.NEW)
    assigned_to = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='assigned_contact_requests',
        verbose_name='Nhân viên phụ trách',
    )
    note = models.TextField('Ghi chú nội bộ', blank=True, default='')
    ip_address = models.GenericIPAddressField('Địa chỉ IP', null=True, blank=True)
    created_at = models.DateTimeField('Ngày gửi', auto_now_add=True)
    updated_at = models.DateTimeField('Cập nhật lúc', auto_now=True)
    handled_at = models.DateTimeField('Hoàn tất lúc', null=True, blank=True)

    class Meta:
        verbose_name = 'Yêu cầu khách hàng'
        verbose_name_plural = 'Yêu cầu khách hàng'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['request_type', 'status', '-created_at'], name='idx_contact_type_status'),
        ]

    def __str__(self):
        # Không chứa họ tên/SĐT để tránh lưu dữ liệu cá nhân vào LogEntry (OI-06).
        return f'Yêu cầu #{self.pk or "mới"} ({self.get_request_type_display()})'

    def clean(self):
        super().clean()
        if not self.consent:
            raise ValidationError({'consent': 'Bắt buộc đồng ý xử lý dữ liệu cá nhân (VR-014).'})

    def save(self, *args, **kwargs):
        if self.status == self.Status.DONE and self.handled_at is None:
            self.handled_at = timezone.now()
        super().save(*args, **kwargs)


class AgentRegistrationManager(models.Manager):
    def get_queryset(self):
        return super().get_queryset().filter(request_type=ContactRequest.RequestType.AGENT)


class AgentRegistration(ContactRequest):
    """Proxy model cho đơn đăng ký làm đại lý (Nhân sự xử lý riêng theo SRS 3.2)."""

    objects = AgentRegistrationManager()

    class Meta:
        proxy = True
        verbose_name = 'Đơn đăng ký đại lý'
        verbose_name_plural = 'Đơn đăng ký đại lý'

    def save(self, *args, **kwargs):
        self.request_type = ContactRequest.RequestType.AGENT
        super().save(*args, **kwargs)
