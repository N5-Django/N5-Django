"""Ảnh cho trang chủ Kim Long: chọn banner có ảnh, lấy ảnh vé và xin Cloudinary bản ảnh vừa khung."""

from django import template

from apps.core.selectors import get_page_banner

register = template.Library()

CLOUDINARY_MARK = '/image/upload/'


@register.simple_tag
def banners_with_image(*groups):
    """Gộp các nhóm banner theo thứ tự, bỏ banner chưa có ảnh (khung tranh không được hiện ô trống)."""
    return [banner for group in groups for banner in (group or []) if banner.image]


@register.simple_tag
def page_banner(page_key):
    """Banner trang con theo mã trang trong Admin; chưa nhập thì trả về None."""
    return get_page_banner(page_key)


@register.filter
def fit_width(url, width):
    """Ảnh trên Cloudinary: xin bản rộng tối đa `width` px, định dạng nhẹ nhất trình duyệt đọc được.

    Banner gốc 1–2 MB còn khoảng 100–200 KB. Ảnh lưu trên máy (không phải Cloudinary) giữ nguyên đường dẫn.
    """
    url = str(url or '')
    if 'res.cloudinary.com' not in url or CLOUDINARY_MARK not in url:
        return url
    return url.replace(CLOUDINARY_MARK, f'{CLOUDINARY_MARK}f_auto,q_auto,c_limit,w_{int(width)}/', 1)
