from pathlib import Path

from django.core.exceptions import ValidationError

ALLOWED_DOCUMENT_EXTENSIONS = {'.pdf', '.doc', '.docx', '.xls', '.xlsx'}
MAX_DOCUMENT_SIZE_MB = 20


def validate_investor_document_file(value):
    if not value:
        return
    ext = Path(value.name).suffix.lower()
    if ext not in ALLOWED_DOCUMENT_EXTENSIONS:
        raise ValidationError(
            f'Định dạng tài liệu không hợp lệ ({ext}). Chỉ hỗ trợ: {", ".join(sorted(ALLOWED_DOCUMENT_EXTENSIONS))}.'
        )
    if value.size > MAX_DOCUMENT_SIZE_MB * 1024 * 1024:
        raise ValidationError(f'Dung lượng tài liệu vượt quá {MAX_DOCUMENT_SIZE_MB}MB.')
