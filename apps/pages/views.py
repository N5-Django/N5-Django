from urllib.parse import urlsplit

from django.http import Http404
from django.shortcuts import render

from apps.core.selectors import get_cta_block, get_cta_blocks, get_page_banner
from .models import Leader, StaticPage
from .selectors import (
    get_awards,
    get_core_values,
    get_history_milestones,
    get_leaders,
    get_static_page_by_slug,
    get_static_page_by_type,
)


def about_overview(request):
    context = {
        'page_banner': get_page_banner('about'),
        'about_page': get_static_page_by_type(StaticPage.PageType.ABOUT),
        'vision_page': get_static_page_by_type(StaticPage.PageType.VISION_MISSION),
        'core_values': get_core_values(),
        'milestones': get_history_milestones()[:4],
        'leaders': get_leaders()[:4],
        'awards': get_awards()[:4],
        'cta_block': get_cta_block('about_cta'),
    }
    return render(request, 'pages/about.html', context)


def history_page(request):
    context = {
        'page_banner': get_page_banner('history') or get_page_banner('about'),
        'static_page': get_static_page_by_type(StaticPage.PageType.HISTORY),
        'milestones': get_history_milestones(),
        'cta_block': get_cta_block('about_cta'),
    }
    return render(request, 'pages/history.html', context)


def leadership_page(request):
    context = {
        'page_banner': get_page_banner('leadership') or get_page_banner('about'),
        'static_page': get_static_page_by_type(StaticPage.PageType.LEADERSHIP),
        'bod_leaders': get_leaders(Leader.Group.BOD),
        'exec_leaders': get_leaders(Leader.Group.EXEC),
        'supervisory_leaders': get_leaders(Leader.Group.SUPERVISORY),
        'cta_block': get_cta_block('about_cta'),
    }
    return render(request, 'pages/leadership.html', context)


def awards_page(request):
    context = {
        'page_banner': get_page_banner('awards') or get_page_banner('about'),
        'static_page': get_static_page_by_type(StaticPage.PageType.AWARDS),
        'awards': get_awards(),
        'cta_block': get_cta_block('about_cta'),
    }
    return render(request, 'pages/awards.html', context)


def static_page_detail(request, slug):
    page = get_static_page_by_slug(slug)
    if page is None:
        raise Http404('Trang không tồn tại.')
    context = {
        'page_banner': get_page_banner(slug) or get_page_banner('about'),
        'static_page': page,
        'cta_block': get_cta_block('about_cta'),
    }
    return render(request, 'pages/static_page.html', context)


def brochure_page(request):
    """Trang Hồ sơ năng lực / Corporate Brochure lật trang 3D (BL-14)."""
    from apps.network.models import Branch, Province
    from apps.products.models import Product, ProductCategory

    personal_cats = ProductCategory.objects.filter(
        is_active=True,
        customer_type=ProductCategory.CustomerType.PERSONAL,
        parent__isnull=False,
    )[:6]
    business_cats = ProductCategory.objects.filter(
        is_active=True,
        customer_type=ProductCategory.CustomerType.BUSINESS,
        parent__isnull=False,
    )[:6]

    context = {
        'about_page': get_static_page_by_type(StaticPage.PageType.ABOUT),
        'core_values': get_core_values()[:4],
        'milestones': get_history_milestones()[:4],
        'leaders': get_leaders()[:4],
        'awards': get_awards()[:4],
        'personal_cats': personal_cats,
        'business_cats': business_cats,
        'product_count': Product.objects.visible().count(),
        'province_count': Province.objects.count(),
        'branch_count': Branch.objects.filter(is_active=True).count(),
    }
    return render(request, 'pages/brochure.html', context)


def policy_page(request):
    """Trang Chính sách bảo vệ và xử lý dữ liệu cá nhân (/chinh-sach/)."""
    from apps.news.models import InvestorDocument

    policy_doc = (
        InvestorDocument.objects.filter(is_published=True, title__icontains='dữ liệu cá nhân').first()
        or InvestorDocument.objects.filter(is_published=True, title__icontains='chính sách').first()
    )
    context = {
        'page_banner': get_page_banner('policy') or get_page_banner('about'),
        'static_page': get_static_page_by_slug('chinh-sach'),
        'policy_doc': policy_doc,
        'cta_block': get_cta_block('about_cta'),
    }
    return render(request, 'pages/policy.html', context)


def _external_host(url):
    """Tên miền của link ngoài (để báo trước cho khách); link nội bộ hoặc link gõ hỏng trả về chuỗi rỗng."""
    try:
        return urlsplit(url).hostname or ''
    except ValueError:
        return ''


def lookup_portal_page(request):
    """Trang Cổng tra cứu (/tra-cuu/). Nội dung sửa trong admin: Banner trang con, Khối CTA, Trang tĩnh."""
    context = {
        'page_banner': get_page_banner('lookup'),
        'lookup_cards': [
            {'block': block, 'host': _external_host(block.primary_url)}
            for block in get_cta_blocks('lookup_info', 'lookup_payment')
        ],
        'guide': get_static_page_by_slug('huong-dan-tra-cuu'),
        'cta_block': get_cta_block('about_cta'),
    }
    return render(request, 'pages/lookup_portal.html', context)

