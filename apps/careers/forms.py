from django import forms

from apps.core.validators import PHONE_INPUT_ATTRS

from .models import JobApplication


class JobApplicationForm(forms.ModelForm):
    consent = forms.BooleanField(
        required=True,
        label='Tôi đồng ý cho Bảo hiểm Bảo Long xử lý dữ liệu cá nhân để phục vụ tuyển dụng (lưu tối đa 12 tháng kể từ hạn nộp).',
        error_messages={'required': 'Bạn phải đồng ý điều khoản xử lý dữ liệu cá nhân.'},
    )

    class Meta:
        model = JobApplication
        fields = ('full_name', 'email', 'phone', 'cv_file', 'cover_letter', 'consent')
        widgets = {
            'full_name': forms.TextInput(attrs={'placeholder': 'Nguyễn Văn A'}),
            'email': forms.EmailInput(attrs={'placeholder': 'ungvien@email.com'}),
            'phone': forms.TextInput(attrs=PHONE_INPUT_ATTRS),
            'cover_letter': forms.Textarea(attrs={'rows': 4, 'placeholder': 'Giới thiệu ngắn gọn kinh nghiệm của bạn...'}),
        }
