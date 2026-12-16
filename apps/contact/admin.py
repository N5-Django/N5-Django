from django.contrib import admin
from django.urls import reverse
from django.utils.html import format_html

from .forms import ContactRequestAdminForm
from .models import AgentRegistration, ContactRequest


class _BaseContactAdmin(admin.ModelAdmin):
    form = ContactRequestAdminForm
    list_filter = ('status', 'province', 'created_at')
    search_fields = ('full_name', 'phone', 'email', 'subject', 'policy_number')
    readonly_fields = (
        'request_type',
        'full_name',
        'phone',
        'email',
        'province',
        'product',
        'product_name',
        'product_slug',
        'policy_number',
        'subject',
        'message',
        'attachment_download_link',
        'consent',
        'ip_address',
        'created_at',
        'updated_at',
        'handled_at',
    )
    fields = (
        'request_type',
        'full_name',
        'phone',
        'email',
        'province',
        'product',
        'product_name',
        'policy_number',
        'subject',
        'message',
        'attachment_download_link',
        'consent',
        'status',
        'assigned_to',
        'note',
        'ip_address',
        'created_at',
        'handled_at',
        'original_updated_at',
    )
    private_model_name = 'contactrequest'

    def has_add_permission(self, request):
        return False

    @admin.display(description='Tệp đính kèm (Private)')
    def attachment_download_link(self, obj):
        if not obj or not obj.pk or not obj.attachment:
            return 'Không có tệp'
        url = reverse(
            'admin_private_file',
            args=['contact', self.private_model_name, obj.pk, 'attachment'],
        )
        return format_html('<a href="{}" target="_blank" rel="noopener">Tải tệp ({})</a>', url, obj.attachment.name)


@admin.register(ContactRequest)
class ContactRequestAdmin(_BaseContactAdmin):
    list_display = ('id', 'request_type', 'full_name', 'phone', 'province', 'status_display', 'assigned_to', 'created_at')
    list_filter = ('request_type', 'status', 'province', 'created_at')
    private_model_name = 'contactrequest'

    def get_queryset(self, request):
        qs = super().get_queryset(request)
        if not (request.user.is_superuser or request.user.has_perm('contact.view_agentregistration')):
            return qs.exclude(request_type=ContactRequest.RequestType.AGENT)
        return qs

    @admin.display(description='Trạng thái')
    def status_display(self, obj):
        if obj.status == ContactRequest.Status.NEW:
            return format_html('<strong>{}</strong>', obj.get_status_display())
        return obj.get_status_display()


@admin.register(AgentRegistration)
class AgentRegistrationAdmin(_BaseContactAdmin):
    list_display = ('id', 'full_name', 'phone', 'email', 'province', 'status', 'assigned_to', 'created_at')
    private_model_name = 'agentregistration'
