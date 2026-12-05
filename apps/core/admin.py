from django.contrib import admin
from django.contrib.admin.models import LogEntry
from modeltranslation.admin import TranslationAdmin

from .models import Banner, MenuItem, SiteSetting


@admin.register(SiteSetting)
class SiteSettingAdmin(TranslationAdmin):
    list_display = ('company_name', 'hotline', 'email', 'updated_at')

    def has_add_permission(self, request):
        return not SiteSetting.objects.exists()

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(MenuItem)
class MenuItemAdmin(TranslationAdmin):
    list_display = ('title', 'position', 'parent', 'url', 'sort_order', 'is_active')
    list_filter = ('position', 'is_active')
    list_editable = ('sort_order', 'is_active')
    search_fields = ('title', 'url')
    ordering = ('position', 'sort_order', 'id')


@admin.register(Banner)
class BannerAdmin(TranslationAdmin):
    list_display = ('title', 'placement', 'sort_order', 'is_active', 'start_at', 'end_at')
    list_filter = ('placement', 'is_active')
    list_editable = ('sort_order', 'is_active')
    search_fields = ('title', 'subtitle')


@admin.register(LogEntry)
class LogEntryAdmin(admin.ModelAdmin):
    list_display = ('action_time', 'user', 'content_type', 'object_repr', 'action_flag')
    list_filter = ('action_flag', 'content_type')
    search_fields = ('object_repr', 'change_message', 'user__username')
    date_hierarchy = 'action_time'

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


admin.site.site_header = 'Quản trị Tổng công ty Bảo hiểm Bảo Long'
admin.site.site_title = 'Bảo Long Admin'
admin.site.index_title = 'Bảng điều khiển quản trị'
