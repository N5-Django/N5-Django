from django.conf import settings

from .models import MenuItem
from .selectors import get_menu_tree, get_site_settings


def site_context(request):
    site_mode = getattr(request, 'site_mode', 'main')
    return {
        'site_settings': get_site_settings(),
        'site_mode': site_mode,
        'header_menus': get_menu_tree(MenuItem.Position.HEADER),
        'footer_col1_menus': get_menu_tree(MenuItem.Position.FOOTER_COL1),
        'footer_col2_menus': get_menu_tree(MenuItem.Position.FOOTER_COL2),
        'bctn_menus': get_menu_tree(MenuItem.Position.BCTN_HEADER),
        'main_host': getattr(settings, 'MAIN_HOST', 'localhost:8000'),
        'bctn_host': getattr(settings, 'BCTN_HOST', 'bctn2025.localhost:8000'),
    }
