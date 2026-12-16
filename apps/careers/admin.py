import csv

from django.contrib import admin
from django.http import HttpResponse
from django.urls import reverse
from django.utils.html import format_html
from modeltranslation.admin import TranslationAdmin

from .models import JobApplication, JobPosting


@admin.register(JobPosting)
class JobPostingAdmin(TranslationAdmin):
    list_display = ('title', 'department', 'province', 'quantity', 'deadline', 'status', 'is_expired_display')
    list_filter = ('status', 'province', 'department')
    search_fields = ('title', 'slug', 'department')
    prepopulated_fields = {'slug': ('title',)}
    date_hierarchy = 'deadline'

    @admin.display(boolean=True, description='Hết hạn')
    def is_expired_display(self, obj):
        return obj.is_expired


@admin.action(description='Xuất danh sách hồ sơ ra CSV')
def export_applications_csv(modeladmin, request, queryset):
    response = HttpResponse(content_type='text/csv; charset=utf-8-sig')
    response['Content-Disposition'] = 'attachment; filename="ho_so_ung_tuyen.csv"'
    writer = csv.writer(response)
    writer.writerow(['ID', 'Vị trí', 'Họ tên', 'Email', 'Điện thoại', 'Trạng thái', 'Ngày nộp'])
    for item in queryset.select_related('job'):
        writer.writerow([
            item.pk,
            item.job.title,
            item.full_name,
            item.email,
            item.phone,
            item.get_status_display(),
            item.created_at.strftime('%Y-%m-%d %H:%M'),
        ])
    return response


@admin.register(JobApplication)
class JobApplicationAdmin(admin.ModelAdmin):
    list_display = ('id', 'job', 'full_name', 'email', 'phone', 'status', 'created_at')
    list_filter = ('status', 'job', 'created_at')
    search_fields = ('full_name', 'email', 'phone', 'job__title')
    readonly_fields = ('job', 'full_name', 'email', 'phone', 'cv_download_link', 'cover_letter', 'consent', 'ip_address', 'created_at')
    fields = ('job', 'full_name', 'email', 'phone', 'cv_download_link', 'cover_letter', 'consent', 'status', 'note', 'ip_address', 'created_at')
    actions = [export_applications_csv]

    @admin.display(description='Tệp CV (Private)')
    def cv_download_link(self, obj):
        if not obj or not obj.pk or not obj.cv_file:
            return 'Không có tệp'
        url = reverse('admin_private_file', args=['careers', 'jobapplication', obj.pk, 'cv_file'])
        return format_html('<a href="{}" target="_blank" rel="noopener">Tải CV ({})</a>', url, obj.cv_file.name)
