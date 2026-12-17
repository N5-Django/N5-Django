from django.core.paginator import Paginator
from django.db.models import F
from django.http import Http404
from django.shortcuts import render

from apps.core.selectors import get_cta_block, get_page_banner
from .selectors import (
    get_article_by_slug,
    get_investor_doc_types,
    get_investor_document_years,
    get_investor_documents,
    get_news_categories,
    get_published_articles,
    get_related_articles,
)


def article_list(request):
    category_slug = request.GET.get('chuyen_muc', '').strip() or None
    query = request.GET.get('q', '').strip()
    articles_qs = get_published_articles(category_slug=category_slug, query=query)
    paginator = Paginator(articles_qs, 9)
    page_obj = paginator.get_page(request.GET.get('page'))

    context = {
        'page_banner': get_page_banner('news'),
        'categories': get_news_categories(),
        'featured_articles': get_published_articles(featured_only=True)[:3],
        'page_obj': page_obj,
        'active_category': category_slug or '',
        'query': query,
        'cta_block': get_cta_block('news_cta'),
    }
    return render(request, 'news/article_list.html', context)


def article_detail(request, slug):
    article = get_article_by_slug(slug)
    if article is None:
        raise Http404('Bài viết không tồn tại.')

    article.views_count = F('views_count') + 1
    article.save(update_fields=['views_count'])
    article.refresh_from_db(fields=['views_count'])

    context = {
        'page_banner': get_page_banner('news'),
        'article': article,
        'related_articles': get_related_articles(article),
        'cta_block': get_cta_block('news_cta'),
    }
    return render(request, 'news/article_detail.html', context)


def investor_document_list(request):
    doc_type_slug = request.GET.get('loai', '').strip() or None
    raw_year = request.GET.get('nam', '').strip()
    year = int(raw_year) if raw_year.isdigit() else None

    documents = get_investor_documents(doc_type_slug=doc_type_slug, year=year)
    context = {
        'page_banner': get_page_banner('investors'),
        'doc_types': get_investor_doc_types(),
        'years': get_investor_document_years(),
        'documents': documents,
        'active_doc_type': doc_type_slug or '',
        'active_year': year,
        'cta_block': get_cta_block('investors_cta'),
    }
    return render(request, 'news/investor_list.html', context)
