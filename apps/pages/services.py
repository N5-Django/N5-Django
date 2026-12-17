import nh3

ALLOWED_HTML_TAGS = {
    'a', 'b', 'blockquote', 'br', 'code', 'div', 'em',
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'hr', 'i', 'img',
    'li', 'ol', 'p', 'pre', 'span', 'strong', 'table',
    'tbody', 'td', 'th', 'thead', 'tr', 'u', 'ul',
}

ALLOWED_HTML_ATTRIBUTES = {
    'a': {'href', 'title', 'target'},
    'img': {'src', 'alt', 'title', 'width', 'height'},
    'td': {'colspan', 'rowspan'},
    'th': {'colspan', 'rowspan', 'scope'},
}


def sanitize_rich_html(value: str | None) -> str:
    """Làm sạch HTML từ CKEditor 5 bằng nh3 để phòng chống XSS."""
    if not value:
        return ''
    return nh3.clean(
        value,
        tags=ALLOWED_HTML_TAGS,
        attributes=ALLOWED_HTML_ATTRIBUTES,
        link_rel='noopener noreferrer',
    )


def sanitize_translated_fields(instance, field_names: tuple[str, ...]) -> None:
    """Sanitize cả trường gốc và các trường dịch (_vi, _en) trước khi lưu."""
    for base_name in field_names:
        for attr in (base_name, f'{base_name}_vi', f'{base_name}_en'):
            if hasattr(instance, attr):
                raw_val = getattr(instance, attr)
                if raw_val:
                    setattr(instance, attr, sanitize_rich_html(raw_val))

