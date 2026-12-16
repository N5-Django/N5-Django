from datetime import timedelta

from django.apps import apps
from django.core.management.base import BaseCommand
from django.utils import timezone


class Command(BaseCommand):
    help = 'Xóa dữ liệu cá nhân hết hạn lưu trữ (ContactRequest 24 tháng, SPAM 30 ngày, JobApplication 12 tháng sau hạn nộp).'

    def add_arguments(self, parser):
        parser.add_argument(
            '--dry-run',
            action='store_true',
            help='Chỉ thống kê số bản ghi sẽ xóa, không thực hiện xóa thật.',
        )

    def handle(self, *args, **options):
        dry_run = options['dry_run']
        now = timezone.now()
        today = timezone.localdate()

        if apps.is_installed('apps.contact'):
            ContactRequest = apps.get_model('contact', 'ContactRequest')
            spam_cutoff = now - timedelta(days=30)
            regular_cutoff = now - timedelta(days=730)

            spam_qs = ContactRequest.objects.filter(status='SPAM', created_at__lt=spam_cutoff)
            regular_qs = ContactRequest.objects.exclude(status='SPAM').filter(created_at__lt=regular_cutoff)
            self._purge_queryset(spam_qs, 'attachment', 'ContactRequest (SPAM > 30 ngày)', dry_run)
            self._purge_queryset(regular_qs, 'attachment', 'ContactRequest (> 24 tháng)', dry_run)

        if apps.is_installed('apps.careers'):
            JobApplication = apps.get_model('careers', 'JobApplication')
            job_cutoff = today - timedelta(days=365)
            app_qs = JobApplication.objects.filter(job__deadline__lt=job_cutoff)
            self._purge_queryset(app_qs, 'cv_file', 'JobApplication (> 12 tháng sau deadline)', dry_run)

    def _purge_queryset(self, queryset, file_field_name, label, dry_run):
        count = queryset.count()
        if dry_run:
            self.stdout.write(f'[DRY-RUN] {label}: {count} bản ghi sẽ bị xóa.')
            return
        for obj in queryset.iterator():
            file_field = getattr(obj, file_field_name, None)
            if file_field and file_field.name:
                file_field.delete(save=False)
        deleted_count, _ = queryset.delete()
        self.stdout.write(self.style.SUCCESS(f'{label}: đã xóa {deleted_count} bản ghi.'))
