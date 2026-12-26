"""Bộ lọc giữ nguyên ngôn ngữ đang xem cho liên kết nội bộ nhập tay (menu trong CMS, chân trang)."""

from urllib.parse import parse_qs, urlsplit

from django import template
from django.conf import settings
from django.urls import translate_url
from django.utils.translation import get_language, override

register = template.Library()


@register.filter
def messenger_url(facebook_url):
    """Link trang Facebook (Admin → Cấu hình website) → link mở khung chat Messenger của trang đó.

    "https://www.facebook.com/baohiembaolong/" → "https://m.me/baohiembaolong"; dạng profile.php?id=… thì lấy id. Chưa nhập hoặc
    không phải link Facebook thì trả về chuỗi rỗng để template tự chọn đường khác.
    """
    try:
        parts = urlsplit((facebook_url or '').strip())
    except ValueError:
        return ''
    host = (parts.hostname or '').removeprefix('www.')
    if host in ('m.me', 'messenger.com'):
        return parts.geturl()
    names = [n for n in parts.path.split('/') if n]
    if host.removeprefix('m.') not in ('facebook.com', 'fb.com') or not names:
        return ''
    page = parse_qs(parts.query).get('id', [''])[0] if names[0] == 'profile.php' else names[-1]
    return f'https://m.me/{page}' if page else ''


@register.filter
def localize_url(url):
    """Đang xem tiếng Anh: "/gioi-thieu" → "/en/gioi-thieu/".

    Link ngoài, tệp tải về và đường dẫn chưa có trang thì giữ nguyên. URL nhập trong CMS thường thiếu "/" cuối nên thử cả hai.
    """
    language = get_language()
    try:
        parts = urlsplit(url or '')
    except ValueError:  # Admin gõ hỏng, vd "//[abc": một mục menu sai không được làm lỗi cả trang
        return url
    if language in (None, settings.LANGUAGE_CODE) or parts.netloc or not parts.path.startswith('/'):
        return url
    with override(settings.LANGUAGE_CODE):
        for path in (parts.path, f'{parts.path}/'):
            original = parts._replace(path=path).geturl()
            localized = translate_url(original, language)
            if localized != original:
                return localized
    return url
