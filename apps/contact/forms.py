from django import forms
from django.core.exceptions import ValidationError

from apps.core.validators import PHONE_INPUT_ATTRS
from apps.network.selectors import get_provinces

from .models import ContactRequest


class PublicContactForm(forms.ModelForm):
    consent = forms.BooleanField(
        required=True,
        label='Tôi đồng ý cho Bảo hiểm Bảo Long xử lý dữ liệu cá nhân theo Nghị định 13/2023/NĐ-CP (lưu tối đa 24 tháng).',
        error_messages={'required': 'Bạn phải tick đồng ý xử lý dữ liệu cá nhân.'},
    )

    class Meta:
        model = ContactRequest
        fields = (
            'full_name',
            'phone',
            'email',
            'province',
            'product_name',
            'policy_number',
            'subject',
            'message',
            'attachment',
            'consent',
        )
        widgets = {
            'full_name': forms.TextInput(attrs={'placeholder': 'Nguyễn Văn A'}),
            'phone': forms.TextInput(attrs=PHONE_INPUT_ATTRS),
            'email': forms.EmailInput(attrs={'placeholder': 'email@example.com'}),
            'product_name': forms.TextInput(attrs={'placeholder': 'Tên sản phẩm quan tâm'}),
            'policy_number': forms.TextInput(attrs={'placeholder': 'Ví dụ: BL-2026-000123 (nếu có)'}),
            'subject': forms.TextInput(attrs={'placeholder': 'Tiêu đề yêu cầu'}),
            'message': forms.Textarea(attrs={'rows': 4, 'placeholder': 'Nhập nội dung chi tiết (tối đa 3000 ký tự)...'}),
        }

    def __init__(self, *args, request_type=ContactRequest.RequestType.CONTACT, **kwargs):
        self.request_type = request_type
        super().__init__(*args, **kwargs)
        self.fields['province'].queryset = get_provinces()
        self.fields['province'].empty_label = '-- Chọn Tỉnh / Thành phố --'

        visible_by_type = {
            ContactRequest.RequestType.CONTACT: ('full_name', 'phone', 'email', 'subject', 'message', 'consent'),
            ContactRequest.RequestType.FEEDBACK: ('full_name', 'phone', 'email', 'subject', 'message', 'consent'),
            ContactRequest.RequestType.CONSULT: ('full_name', 'phone', 'email', 'product_name', 'province', 'message', 'consent'),
            ContactRequest.RequestType.AGENT: ('full_name', 'phone', 'email', 'province', 'message', 'consent'),
            ContactRequest.RequestType.CLAIM: (
                'full_name',
                'phone',
                'email',
                'province',
                'policy_number',
                'subject',
                'message',
                'attachment',
                'consent',
            ),
        }
        allowed = visible_by_type.get(request_type, visible_by_type[ContactRequest.RequestType.CONTACT])
        for fname in list(self.fields.keys()):
            if fname not in allowed:
                del self.fields[fname]

        if request_type == ContactRequest.RequestType.AGENT and 'province' in self.fields:
            self.fields['province'].required = True
            self.fields['message'].label = 'Kinh nghiệm / Khu vực dự kiến hoạt động'
        if request_type == ContactRequest.RequestType.CLAIM and 'message' in self.fields:
            self.fields['message'].label = 'Mô tả sự kiện tổn thất (thời gian, địa điểm, diễn biến)'


class ContactRequestAdminForm(forms.ModelForm):
    """Kiểm tra sửa đồng thời bằng original_updated_at (SDS 2.4, UC-018 4b)."""

    original_updated_at = forms.CharField(widget=forms.HiddenInput(), required=False)

    class Meta:
        model = ContactRequest
        fields = '__all__'

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        if self.instance and self.instance.pk and self.instance.updated_at:
            self.fields['original_updated_at'].initial = self.instance.updated_at.isoformat()

    def clean(self):
        cleaned = super().clean()
        orig = (cleaned.get('original_updated_at') or '').strip()
        if self.instance and self.instance.pk and orig:
            fresh = ContactRequest.objects.filter(pk=self.instance.pk).values_list('updated_at', flat=True).first()
            if fresh and fresh.isoformat() != orig:
                raise ValidationError(
                    f'Bản ghi đã được người khác sửa lúc {fresh.strftime("%d/%m/%Y %H:%M:%S")}, vui lòng tải lại trang trước khi lưu.'
                )
        return cleaned
