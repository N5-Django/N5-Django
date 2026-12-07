"""Kiểm tra dữ liệu nhập cho app products (SRS v2.1: VR-007, VR-010)."""

from pathlib import Path
from urllib.parse import urlparse

from django.core.exceptions import ValidationError

from apps.core.validators import validate_image_file

# VR-010: tài liệu sản phẩm pdf/doc/docx, tối đa 20 MB, kiểm tra đuôi + chữ ký tệp (magic bytes).
DOCUMENT_MAX_SIZE_MB = 20
DOCUMENT_SIGNATURES = {
    '.pdf': (b'%PDF',),
    '.doc': (b'\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1',),  # Microsoft OLE2 (Word 97-2003)
    '.docx': (b'PK\x03\x04',),  # Office Open XML (zip)
}


def validate_https_url(value):
    """VR-007: link mua online phải là URL https."""
    if not value:
        return
    parsed = urlparse(value)
    if parsed.scheme != 'https' or not parsed.netloc:
        raise ValidationError('Link mua online phải là địa chỉ https:// hợp lệ.', code='https_required')


def _is_stored_file(value):
    """Tệp đã lưu từ trước (không phải tệp vừa tải lên) thì không kiểm tra lại.

    Tránh lỗi 500 khi tệp vật lý bị xóa/thiếu trên máy (FieldFile.size phải đọc ổ đĩa).
    """
    return getattr(value, '_committed', True) and not hasattr(value, 'content_type')


def validate_product_image(value):
    """Ảnh sản phẩm: dùng lại kiểm tra của core nhưng chỉ cho tệp mới tải lên."""
    if not value or _is_stored_file(value):
        return
    validate_image_file(value)


def validate_product_document(value):
    """VR-010: chỉ nhận pdf/doc/docx ≤ 20 MB, nội dung khớp định dạng."""
    if not value or _is_stored_file(value):
        return
    ext = Path(value.name).suffix.lower()
    if ext not in DOCUMENT_SIGNATURES:
        raise ValidationError(
            f'Định dạng tài liệu không hợp lệ ({ext or "không có đuôi"}). Chỉ hỗ trợ: .pdf, .doc, .docx.',
            code='invalid_extension',
        )
    if value.size > DOCUMENT_MAX_SIZE_MB * 1024 * 1024:
        raise ValidationError(f'Dung lượng tài liệu vượt quá {DOCUMENT_MAX_SIZE_MB} MB.', code='file_too_large')

    position = value.tell() if hasattr(value, 'tell') else 0
    try:
        value.seek(0)
        head = value.read(8)
    finally:
        value.seek(position)
    if not any(head.startswith(sig) for sig in DOCUMENT_SIGNATURES[ext]):
        raise ValidationError(
            f'Nội dung tệp không đúng định dạng {ext}. Vui lòng tải lên tệp gốc.',
            code='invalid_signature',
        )
