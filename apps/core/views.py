from pathlib import Path

from django.apps import apps
from django.conf import settings
from django.contrib.admin.views.decorators import staff_member_required
from django.contrib.auth.decorators import login_required
from django.db import connections
from django.http import FileResponse, Http404, HttpResponseForbidden, JsonResponse
from django.shortcuts import get_object_or_404, render

from .models import Banner
from .selectors import get_active_banners, get_cta_block, get_faqs, get_page_banner

ALLOWED_PRIVATE_FIELDS = {
    ('careers', 'jobapplication', 'cv_file'),
    ('contact', 'contactrequest', 'attachment'),
    ('contact', 'agentregistration', 'attachment'),
}


def home(request):
    # Kim Long (12/2026): trang chủ lấy thêm sản phẩm nổi bật và tin mới qua selector của từng app.
    from apps.news.selectors import get_published_articles
    from apps.products.models import Product
    from apps.products.selectors import get_featured_products

    context = {
        'hero_banners': get_active_banners(Banner.Placement.HOME_HERO),
        'promo_banners': get_active_banners(Banner.Placement.HOME_PROMO),
        'featured_faqs': get_faqs(featured_only=True),
        'home_cta': get_cta_block('home_consult'),
        'featured_products': get_featured_products(limit=6),
        'product_total': Product.objects.visible().count(),
        'latest_articles': get_published_articles()[:3],
    }
    return render(request, 'main/home.html', context)


def bctn_home(request, year=None):
    context = {
        'bctn_year': year or 2025,
        'page_banner': get_page_banner('bctn'),
    }
    return render(request, 'bctn/home.html', context)


def healthz(request):
    try:
        with connections['default'].cursor() as cursor:
            cursor.execute('SELECT 1')
            cursor.fetchone()
    except Exception as exc:
        return JsonResponse({'status': 'error', 'detail': str(exc)}, status=503)
    return JsonResponse({'status': 'ok'})


@login_required
def private_file(request, file_path):
    if not (request.user.is_staff or request.user.is_superuser):
        return HttpResponseForbidden('Bạn không có quyền truy cập tệp này.')

    private_root = Path(settings.PRIVATE_MEDIA_ROOT).resolve()
    target = (private_root / file_path).resolve()
    try:
        target.relative_to(private_root)
    except ValueError as exc:
        raise Http404('Đường dẫn tệp không hợp lệ.') from exc

    if not target.is_file():
        raise Http404('Không tìm thấy tệp.')

    return FileResponse(target.open('rb'), as_attachment=False, filename=target.name)


@staff_member_required
def admin_private_file(request, app_label, model_name, pk, field_name):
    """Tải tệp nhạy cảm theo đúng quyền model (API-025, AR-004)."""
    key = (app_label.lower(), model_name.lower(), field_name.lower())
    if key not in ALLOWED_PRIVATE_FIELDS:
        return HttpResponseForbidden('Trường tệp không được phép tải.')

    if not request.user.has_perm(f'{key[0]}.view_{key[1]}'):
        return HttpResponseForbidden('Bạn không có quyền xem tệp này.')

    try:
        model_cls = apps.get_model(key[0], key[1])
    except LookupError as exc:
        raise Http404('Model không tồn tại.') from exc

    obj = get_object_or_404(model_cls, pk=pk)
    file_field = getattr(obj, key[2], None)
    if not file_field or not file_field.name:
        raise Http404('Bản ghi không có tệp đính kèm.')

    private_root = Path(settings.PRIVATE_MEDIA_ROOT).resolve()
    target = Path(file_field.path).resolve()
    try:
        target.relative_to(private_root)
    except ValueError as exc:
        raise Http404('Đường dẫn tệp không hợp lệ.') from exc

    if not target.is_file():
        raise Http404('Không tìm thấy tệp trên máy chủ.')

    return FileResponse(target.open('rb'), as_attachment=True, filename=target.name)
