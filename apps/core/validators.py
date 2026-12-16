import re
from pathlib import Path

from django.core.exceptions import ValidationError

ALLOWED_IMAGE_EXTENSIONS = {'.jpg', '.jpeg', '.png', '.webp', '.svg', '.gif'}
ALLOWED_VIDEO_EXTENSIONS = {'.mp4', '.webm'}
ALLOWED_CV_EXTENSIONS = {'.pdf', '.doc', '.docx'}
ALLOWED_CLAIM_ATTACHMENT_EXTENSIONS = {'.jpg', '.jpeg', '.png', '.pdf'}

MAX_IMAGE_SIZE_MB = 10
MAX_VIDEO_SIZE_MB = 50
MAX_HERO_VIDEO_SIZE_MB = 30
MAX_CV_SIZE_MB = 5
MAX_CLAIM_ATTACHMENT_SIZE_MB = 10

PHONE_VN_REGEX = re.compile(r'^0\d{9,10}$')

PHONE_INPUT_ATTRS = {
    'placeholder': '0901234567',
    'inputmode': 'numeric',
    'pattern': r'0[0-9]{9,10}',
    'maxlength': '11',
    'autocomplete': 'tel',
    'data-digits-only': '1',
    'title': 'Chỉ nhập 10–11 chữ số, bắt đầu bằng số 0',
}

# Magic bytes cho kiểm tra định dạng thực tế không cần phụ thuộc libmagic hệ điều hành
_MAGIC_SIGNATURES = {
    '.pdf': (b'%PDF',),
    '.png': (b'\x89PNG\r\n\x1a\n',),
    '.jpg': (b'\xff\xd8\xff',),
    '.jpeg': (b'\xff\xd8\xff',),
    '.docx': (b'PK\x03\x04',),
    '.doc': (b'\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1',),
}


def validate_phone_vn(value):
    """Kiểm tra số điện thoại Việt Nam gồm 10-11 chữ số, bắt đầu bằng 0 (VR-001)."""
    cleaned = (value or '').strip()
    if not PHONE_VN_REGEX.match(cleaned):
        raise ValidationError('Số điện thoại phải gồm 10–11 chữ số và bắt đầu bằng số 0.')


def _validate_file_extension_and_size(value, allowed_exts, max_mb, label, check_magic=False):
    if not value:
        return
    ext = Path(value.name).suffix.lower()
    if ext not in allowed_exts:
        raise ValidationError(
            f'Định dạng {label} không hợp lệ ({ext}). Chỉ hỗ trợ: {", ".join(sorted(allowed_exts))}.'
        )
    if value.size > max_mb * 1024 * 1024:
        raise ValidationError(f'Dung lượng {label} vượt quá {max_mb}MB.')

    if check_magic and ext in _MAGIC_SIGNATURES:
        file_obj = getattr(value, 'file', value)
        pos = file_obj.tell() if hasattr(file_obj, 'tell') else None
        try:
            if hasattr(file_obj, 'seek'):
                file_obj.seek(0)
            header = file_obj.read(16)
        finally:
            if pos is not None and hasattr(file_obj, 'seek'):
                file_obj.seek(pos)
        if header and not any(header.startswith(sig) for sig in _MAGIC_SIGNATURES[ext]):
            raise ValidationError(f'Nội dung tệp {label} không khớp với định dạng {ext}.')


def validate_image_file(value):
    _validate_file_extension_and_size(value, ALLOWED_IMAGE_EXTENSIONS, MAX_IMAGE_SIZE_MB, 'ảnh')


def validate_video_file(value, max_mb=MAX_VIDEO_SIZE_MB):
    _validate_file_extension_and_size(value, ALLOWED_VIDEO_EXTENSIONS, max_mb, 'video')


def validate_banner_video_file(value):
    validate_video_file(value, max_mb=MAX_HERO_VIDEO_SIZE_MB)


def validate_cv_file(value):
    """Kiểm tra CV định dạng pdf/doc/docx tối đa 5 MB (VR-010)."""
    _validate_file_extension_and_size(
        value, ALLOWED_CV_EXTENSIONS, MAX_CV_SIZE_MB, 'CV', check_magic=True
    )


def validate_claim_attachment_file(value):
    """Kiểm tra tệp đính kèm biểu mẫu jpg/png/pdf tối đa 10 MB (VR-010)."""
    _validate_file_extension_and_size(
        value,
        ALLOWED_CLAIM_ATTACHMENT_EXTENSIONS,
        MAX_CLAIM_ATTACHMENT_SIZE_MB,
        'tệp đính kèm',
        check_magic=True,
    )
