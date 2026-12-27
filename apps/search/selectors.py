"""Tìm kiếm toàn site (SRS FR-053). App này không có bảng riêng: dữ liệu công khai lấy từ selectors của từng app."""

import unicodedata
from dataclasses import dataclass
from datetime import datetime

from django.urls import reverse
from django.utils.translation import gettext_lazy as _

from apps.news.selectors import get_published_articles
from apps.pages.selectors import get_published_pages
from apps.products.selectors import get_searchable_products

from .text import Matcher, plain_text

PRODUCT, ARTICLE, PAGE = 'san-pham', 'tin-tuc', 'trang'
KIND_LABELS = {PRODUCT: _('Sản phẩm'), ARTICLE: _('Tin tức'), PAGE: _('Trang thông tin')}


@dataclass
class Result:
    kind: str
    title: str
    summary: str
    body: str
    url: str
    image: object = None
    group: str = ''
    date: datetime | None = None
    excerpt: str = ''

    def __post_init__(self):
        self.title = unicodedata.normalize('NFC', self.title or '')
        self.group = unicodedata.normalize('NFC', self.group or '')

    @property
    def kind_label(self):
        return KIND_LABELS[self.kind]


def _documents():
    """Mọi nội dung công khai, theo ngôn ngữ đang xem."""
    for product in get_searchable_products():
        tabs = ' '.join(f'{tab.title}: {tab.content}' for tab in product.active_tabs)
        yield Result(
            PRODUCT, product.name, plain_text(product.summary), plain_text(tabs), product.get_absolute_url(),
            image=product.thumbnail, group=product.category.name,
        )
    for article in get_published_articles():
        yield Result(
            ARTICLE, article.title, plain_text(article.summary), plain_text(article.content),
            reverse('news:article_detail', args=[article.slug]),
            image=article.thumbnail, group=article.category.name, date=article.published_at,
        )
    for page in get_published_pages():
        yield Result(
            PAGE, page.title, plain_text(page.summary), plain_text(page.content), page.get_absolute_url(),
            image=page.banner_image,
        )


def search_site(query):
    """Kết quả khớp đủ mọi từ khóa; khớp ở tiêu đề đứng trước, cùng mức thì theo thứ tự sản phẩm, tin tức, trang."""
    # Duyệt hết bằng Python vì dữ liệu chỉ vài chục bản ghi; tới vài nghìn thì chuyển sang unaccent + SearchVector của PostgreSQL.
    matcher = Matcher(query)
    found = []
    for item in _documents():
        if not matcher.matches(f'{item.title}\n{item.group}\n{item.summary}\n{item.body}'):
            continue
        # Trích phần tóm tắt; từ khóa chỉ nằm trong nội dung chi tiết thì trích ở đó để khách thấy vì sao có kết quả này.
        in_body_only = matcher.count(item.body) > matcher.count(f'{item.title}\n{item.group}\n{item.summary}')
        item.excerpt = matcher.excerpt(item.body if in_body_only or not item.summary else item.summary)
        found.append((matcher.count(item.title), item))
    return [item for _score, item in sorted(found, key=lambda pair: -pair[0])]
