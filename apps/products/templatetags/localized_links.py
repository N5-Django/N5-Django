"""Bộ lọc giữ nguyên ngôn ngữ đang xem cho liên kết nội bộ nhập tay (menu trong CMS, chân trang)."""

from urllib.parse import urlsplit

from django import template
from django.conf import settings
from django.urls import translate_url
from django.utils.translation import get_language, override

register = template.Library()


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
