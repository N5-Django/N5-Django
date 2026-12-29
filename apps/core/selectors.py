from django.db.models import Prefetch, Q
from django.utils import timezone

from .models import Banner, CTABlock, FAQ, MenuItem, PageBanner, SiteSetting


def get_site_settings():
    return SiteSetting.get_solo()


def get_menu_tree(position):
    active_children = MenuItem.objects.filter(is_active=True).order_by('sort_order', 'id')
    return (
        MenuItem.objects.filter(position=position, parent__isnull=True, is_active=True)
        .prefetch_related(
            Prefetch('children', queryset=active_children),
            Prefetch('children__children', queryset=active_children),
        )
        .order_by('sort_order', 'id')
    )


def get_active_banners(placement=Banner.Placement.HOME_HERO):
    now = timezone.now()
    return (
        Banner.objects.filter(placement=placement, is_active=True)
        .filter(Q(start_at__isnull=True) | Q(start_at__lte=now))
        .filter(Q(end_at__isnull=True) | Q(end_at__gte=now))
        .order_by('sort_order', '-created_at')
    )


def get_faqs(category=None, featured_only=False):
    qs = FAQ.objects.filter(is_active=True)
    if category:
        qs = qs.filter(category=category)
    if featured_only:
        qs = qs.filter(is_featured=True)
    return qs.order_by('sort_order', 'id')


def get_page_banner(page_key):
    return PageBanner.objects.filter(page_key=page_key, is_active=True).first()


def get_cta_block(block_key):
    return CTABlock.objects.filter(block_key=block_key, is_active=True).first()


def get_cta_blocks(*block_keys):
    """Các khối CTA đang bật, theo đúng thứ tự khóa truyền vào."""
    blocks = {block.block_key: block for block in CTABlock.objects.filter(block_key__in=block_keys, is_active=True)}
    return [blocks[key] for key in block_keys if key in blocks]
