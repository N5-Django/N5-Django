from django.http import Http404
from django.shortcuts import render

from apps.core.selectors import get_cta_block, get_page_banner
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

