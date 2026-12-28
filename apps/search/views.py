from django.core.paginator import Paginator
from django.shortcuts import render
from django.utils.translation import gettext as _
from django.views.decorators.http import require_safe

from apps.products.selectors import get_category_names, get_featured_products

from .selectors import KIND_LABELS, search_site
from .text import QUERY_MAX, QUERY_MIN, clean_query

RESULTS_PER_PAGE = 12


@require_safe
def search_results(request):
    """GET /tim-kiem/?q=&loai=&page= (UC-009, FR-053). Không lưu từ khóa của khách."""
    query = clean_query(request.GET.get('q'))
    kind = request.GET.get('loai', '')
    kind = kind if kind in KIND_LABELS else ''
    too_short = 0 < len(query) < QUERY_MIN

    results = search_site(query) if query and not too_short else []
    counts = {key: sum(1 for item in results if item.kind == key) for key in KIND_LABELS}
    filters = [('', _('Tất cả'), len(results))] + [(key, label, counts[key]) for key, label in KIND_LABELS.items()]
    page_obj = Paginator([item for item in results if not kind or item.kind == kind], RESULTS_PER_PAGE).get_page(
        request.GET.get('page')
    )

    context = {
        'query': query,
        'kind': kind,
        'too_short': too_short,
        'searched': bool(query) and not too_short,
        'filters': filters,
        'total': len(results),
        'page_obj': page_obj,
        'query_max': QUERY_MAX,
        'suggested_terms': [] if results else get_category_names(limit=6),
        'suggested_products': [] if results else get_featured_products(limit=3),
    }
    return render(request, 'main/search/results.html', context)
