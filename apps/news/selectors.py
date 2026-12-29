from django.db.models import Q
from django.utils import timezone

from .models import Article, InvestorDocType, InvestorDocument, NewsCategory

# Chuyên mục hiện ở trang /san-pham/cong-bo-san-pham-moi/ của app products.
PRODUCT_ANNOUNCEMENT_SLUG = 'cong-bo-san-pham-moi'


def get_news_categories():
    return NewsCategory.objects.filter(is_active=True).order_by('sort_order', 'id')


def get_published_articles(category_slug: str | None = None, query: str = '', featured_only: bool = False):
    now = timezone.now()
    qs = (
        Article.objects.select_related('category')
        .filter(is_published=True, published_at__lte=now, category__is_active=True)
    )
    if category_slug:
        qs = qs.filter(category__slug=category_slug)
    if query:
        qs = qs.filter(Q(title__icontains=query) | Q(summary__icontains=query))
    if featured_only:
        qs = qs.filter(is_featured=True)
    return qs.order_by('-published_at', '-id')


def get_product_announcements():
    """Tin công bố sản phẩm mới đã xuất bản, mới nhất trước."""
    return get_published_articles(category_slug=PRODUCT_ANNOUNCEMENT_SLUG)


def get_article_by_slug(slug: str):
    now = timezone.now()
    return (
        Article.objects.select_related('category')
        .filter(slug=slug, is_published=True, published_at__lte=now, category__is_active=True)
        .first()
    )


def get_related_articles(article: Article, limit: int = 4):
    return (
        get_published_articles(category_slug=article.category.slug)
        .exclude(pk=article.pk)[:limit]
    )


def get_investor_doc_types():
    return InvestorDocType.objects.filter(is_active=True).order_by('sort_order', 'id')


def get_investor_documents(doc_type_slug: str | None = None, year: int | None = None):
    qs = (
        InvestorDocument.objects.select_related('doc_type')
        .filter(is_published=True, doc_type__is_active=True)
    )
    if doc_type_slug:
        qs = qs.filter(doc_type__slug=doc_type_slug)
    if year:
        qs = qs.filter(year=year)
    return qs.order_by('-year', '-published_date', '-id')


def get_investor_document_years():
    return (
        InvestorDocument.objects.filter(is_published=True, doc_type__is_active=True)
        .values_list('year', flat=True)
        .distinct()
        .order_by('-year')
    )
