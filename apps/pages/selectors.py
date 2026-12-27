from .models import Award, CoreValue, HistoryMilestone, Leader, StaticPage


def get_static_page_by_slug(slug: str):
    return StaticPage.objects.filter(slug=slug, is_published=True).first()


def get_static_page_by_type(page_type: str):
    return StaticPage.objects.filter(page_type=page_type, is_published=True).order_by('sort_order', 'id').first()


def get_published_pages():
    return StaticPage.objects.filter(is_published=True).order_by('sort_order', 'id')


def get_core_values():
    return CoreValue.objects.filter(is_active=True).order_by('sort_order', 'id')


def get_history_milestones():
    return HistoryMilestone.objects.filter(is_active=True).order_by('year', 'sort_order', 'id')


def get_leaders(group: str | None = None):
    qs = Leader.objects.filter(is_active=True)
    if group:
        qs = qs.filter(group=group)
    return qs.order_by('group', 'sort_order', 'id')


def get_awards():
    return Award.objects.filter(is_active=True).order_by('-year', 'sort_order', 'id')

