from django.core.exceptions import ValidationError
from django.core.validators import MaxLengthValidator, MinLengthValidator, MinValueValidator
from django.db import models
from django.utils import timezone

from apps.core.storage import private_storage
from apps.core.validators import validate_cv_file, validate_phone_vn
from apps.network.models import Province


class JobPosting(models.Model):
    """DB-17: Tin tuyển dụng."""

    class Status(models.TextChoices):
        OPEN = 'OPEN', 'Đang tuyển'
        CLOSED = 'CLOSED', 'Đã đóng'

    title = models.CharField('Vị trí tuyển dụng', max_length=255)
    slug = models.SlugField('Đường dẫn (slug)', max_length=255, unique=True)
    department = models.CharField('Phòng ban / Đơn vị', max_length=150)
    province = models.ForeignKey(
        Province,
        on_delete=models.PROTECT,
        related_name='job_postings',
        verbose_name='Nơi làm việc',
    )
    quantity = models.PositiveSmallIntegerField(
        'Số lượng cần tuyển',
        default=1,
        validators=[MinValueValidator(1)],
    )
    salary_text = models.CharField('Mức lương', max_length=100, blank=True, default='Thỏa thuận')
    deadline = models.DateField('Hạn nộp hồ sơ')
    description = models.TextField('Mô tả công việc')
    requirements = models.TextField('Yêu cầu ứng viên', blank=True, default='')
    benefits = models.TextField('Quyền lợi', blank=True, default='')
    status = models.CharField('Trạng thái', max_length=10, choices=Status.choices, default=Status.OPEN)
    created_at = models.DateTimeField('Ngày tạo', auto_now_add=True)
    updated_at = models.DateTimeField('Cập nhật lúc', auto_now=True)

    class Meta:
        verbose_name = 'Tin tuyển dụng'
        verbose_name_plural = 'Tin tuyển dụng'
        ordering = ['-deadline', '-created_at']
        indexes = [
            models.Index(fields=['status', 'deadline'], name='idx_job_status_deadline'),
        ]

    def __str__(self):
        return f'{self.title} ({self.province.name})'

    @property
    def is_expired(self):
        return self.deadline < timezone.localdate()

    @property
    def days_left(self):
        return (self.deadline - timezone.localdate()).days

    @property
    def is_closing_soon(self):
        return 0 <= self.days_left <= 7 and self.status == self.Status.OPEN

    @property
    def accepting_applications(self):
        return self.status == self.Status.OPEN and not self.is_expired


class JobApplication(models.Model):
    """DB-18: Hồ sơ ứng tuyển (CV lưu thư mục private, không công khai URL)."""

    class Status(models.TextChoices):
        NEW = 'NEW', 'Mới tiếp nhận'
        REVIEWING = 'REVIEWING', 'Đang xem xét'
        INTERVIEW = 'INTERVIEW', 'Phỏng vấn'
        REJECTED = 'REJECTED', 'Từ chối'
        HIRED = 'HIRED', 'Đã tuyển'

    job = models.ForeignKey(
        JobPosting,
        on_delete=models.PROTECT,
        related_name='applications',
        verbose_name='Vị trí ứng tuyển',
    )
    full_name = models.CharField(
        'Họ và tên',
        max_length=150,
        validators=[MinLengthValidator(2)],
    )
    email = models.EmailField('Email')
    phone = models.CharField('Số điện thoại', max_length=15, validators=[validate_phone_vn])
    cv_file = models.FileField(
        'Tệp CV',
        upload_to='cv/%Y/%m/',
        storage=private_storage,
        validators=[validate_cv_file],
    )
    cover_letter = models.TextField(
        'Thư giới thiệu',
        blank=True,
        default='',
        validators=[MaxLengthValidator(3000)],
    )
    consent = models.BooleanField(
        'Đồng ý xử lý dữ liệu cá nhân',
        help_text='Theo Nghị định 13/2023/NĐ-CP; dữ liệu lưu tối đa 12 tháng kể từ hạn nộp.',
    )
    status = models.CharField('Trạng thái xử lý', max_length=12, choices=Status.choices, default=Status.NEW)
    note = models.TextField('Ghi chú nội bộ', blank=True, default='')
    ip_address = models.GenericIPAddressField('Địa chỉ IP', null=True, blank=True)
    created_at = models.DateTimeField('Ngày nộp', auto_now_add=True)

    class Meta:
        verbose_name = 'Hồ sơ ứng tuyển'
        verbose_name_plural = 'Hồ sơ ứng tuyển'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['status', '-created_at'], name='idx_jobapp_status_created'),
        ]
        constraints = [
            models.UniqueConstraint(fields=['job', 'email'], name='uniq_careers_job_email'),
        ]

    def __str__(self):
        # Không chứa họ tên/SĐT để tránh lộ dữ liệu cá nhân trong LogEntry (OI-06).
        return f'Hồ sơ #{self.pk or "mới"} - Tin #{self.job_id}'

    def clean(self):
        super().clean()
        if not self.consent:
            raise ValidationError({'consent': 'Ứng viên bắt buộc đồng ý xử lý dữ liệu cá nhân (VR-014).'})
