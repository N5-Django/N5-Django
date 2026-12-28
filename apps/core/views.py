from pathlib import Path

from django.apps import apps
from django.conf import settings
from django.contrib.admin.views.decorators import staff_member_required
from django.contrib.auth.decorators import login_required
from django.db import connections
from django.http import FileResponse, Http404, HttpResponse, HttpResponseForbidden, JsonResponse
from django.shortcuts import get_object_or_404, render
from django.urls import reverse
from django.utils.html import escape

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


BCTN_SECTIONS = {
    'cac-con-so-noi-bat-nam-2025': {
        'eyebrow': 'BCTN • Điểm nhấn tài chính',
        'title': 'Các con số nổi bật',
        'lead': 'Tổng hợp các chỉ tiêu kinh doanh, lợi nhuận, vốn chủ sở hữu và tổng tài sản của Bảo hiểm Bảo Long.',
        'highlights': [
            ('1.605 tỷ đ', 'Tổng doanh thu phí bảo hiểm'),
            ('41,9 tỷ đ', 'Lợi nhuận trước thuế'),
            ('929 tỷ đ', 'Vốn chủ sở hữu'),
            ('2.774 tỷ đ', 'Tổng tài sản'),
        ],
        'body': (
            'Năm bản lề đánh dấu hành trình 30 năm (1995–2025) của Bảo hiểm Bảo Long với nền tảng tài chính vững mạnh, '
            'biên khả năng thanh toán an toàn và tốc độ chuyển đổi số toàn diện.'
        ),
    },
    'thong-diep-cua-chu-tich-hdqt': {
        'eyebrow': 'Thông điệp lãnh đạo',
        'title': 'Thông điệp của Chủ tịch Hội đồng Quản trị',
        'lead': 'Giữ vững niềm tin, đổi mới công nghệ và phát triển bền vững cùng khách hàng, cổ đông và đối tác.',
        'highlights': [
            ('30 năm', 'Xây dựng & phát triển (1995–2025)'),
            ('4 trọng tâm', 'Chuyển đổi số · Sản phẩm · Mạng lưới · Quản trị'),
        ],
        'body': (
            'Trước bối cảnh thị trường bảo hiểm nhiều biến động, Bảo Long kiên định chiến lược tăng trưởng hiệu quả, '
            'lấy khách hàng làm trung tâm, chuẩn hóa quy trình bồi thường minh bạch và đầu tư mạnh mẽ vào nền tảng số.'
        ),
    },
    'gioi-thieu-tong-cong-ty': {
        'eyebrow': 'Chương 01',
        'title': 'Giới thiệu Tổng công ty Cổ phần Bảo hiểm Bảo Long',
        'lead': 'Thông tin chung, tầm nhìn sứ mệnh, các mốc lịch sử tiêu biểu và cơ cấu quản trị.',
        'highlights': [
            ('1995', 'Năm thành lập tại TP. Hồ Chí Minh'),
            ('29+ đối tác', 'Ngân hàng & định chế tài chính liên kết'),
        ],
        'body': (
            'Tổng công ty Cổ phần Bảo hiểm Bảo Long (BLI) là một trong những doanh nghiệp bảo hiểm phi nhân thọ đầu tiên '
            'tại Việt Nam, hoạt động trên toàn quốc với danh mục sản phẩm đa dạng cho cá nhân và doanh nghiệp.'
        ),
    },
    'bao-cao-ket-qua-kinh-doanh': {
        'eyebrow': 'Chương 02',
        'title': 'Báo cáo Kết quả kinh doanh & Kế hoạch hoạt động',
        'lead': 'Đánh giá kết quả thực hiện theo nghiệp vụ bảo hiểm, triển vọng ngành và kế hoạch tài chính năm tiếp theo.',
        'highlights': [
            ('5 nhóm giải pháp', 'Kinh doanh · Bồi thường · Đầu tư · Công nghệ · Nhân sự'),
            ('981 nhân sự', 'Đội ngũ cán bộ nhân viên toàn hệ thống'),
        ],
        'body': (
            'Tập trung kiểm soát tỷ lệ bồi thường, mở rộng kênh bán hàng trực tuyến và nâng cao chất lượng dịch vụ '
            'tư vấn – giải quyết quyền lợi bảo hiểm 24/7.'
        ),
    },
    'bao-cao-phat-trien-ben-vung': {
        'eyebrow': 'Chương 03',
        'title': 'Báo cáo Phát triển bền vững',
        'lead': 'Quản trị ESG, trách nhiệm đối với các bên liên quan, môi trường và cộng đồng xã hội.',
        'highlights': [
            ('ESG', 'Minh bạch quản trị & phát triển bền vững'),
            ('Số hóa', 'Giảm thiểu hồ sơ giấy qua GCNBH điện tử'),
        ],
        'body': (
            'Bảo Long lồng ghép các tiêu chí môi trường, xã hội và quản trị vào vận hành doanh nghiệp, đẩy mạnh '
            'giấy chứng nhận bảo hiểm điện tử và các chương trình an sinh xã hội.'
        ),
    },
    'bao-cao-tai-chinh': {
        'eyebrow': 'Chương 04',
        'title': 'Báo cáo Tài chính đã kiểm toán',
        'lead': 'Bảng cân đối kế toán, Báo cáo kết quả hoạt động kinh doanh và Lưu chuyển tiền tệ.',
        'highlights': [
            ('Kiểm toán độc lập', 'Tuân thủ chuẩn mực kế toán Việt Nam'),
            ('Thanh khoản cao', 'Đảm bảo nghĩa vụ chi trả quyền lợi bảo hiểm'),
        ],
        'body': (
            'Quý cổ đông và nhà đầu tư có thể xem và tải toàn văn Báo cáo tài chính từng kỳ tại chuyên mục Quan hệ cổ đông.'
        ),
    },
    'mang-luoi-hoat-dong': {
        'eyebrow': 'Hệ thống phân phối',
        'title': 'Mạng lưới hoạt động toàn quốc',
        'lead': 'Danh sách Trụ sở chính, Công ty thành viên, Chi nhánh và Văn phòng kinh doanh Bảo Long.',
        'highlights': [],
        'body': (
            'Hệ thống chi nhánh và phòng kinh doanh trải rộng khắp các tỉnh thành trọng điểm, sẵn sàng phục vụ khách hàng '
            'cá nhân và doanh nghiệp trên cả nước.'
        ),
    },
}


def bctn_section(request, section_slug, year=None):
    """Các trang con của Microsite Báo cáo thường niên (/bctn/<slug>/)."""
    section = BCTN_SECTIONS.get(section_slug)
    if section is None:
        raise Http404('Trang báo cáo thường niên không tồn tại.')

    branches = []
    if section_slug == 'mang-luoi-hoat-dong':
        from apps.network.models import Branch
        branches = Branch.objects.select_related('province').filter(is_active=True)[:50]

    context = {
        'bctn_year': year or 2025,
        'section_slug': section_slug,
        'section': section,
        'sections_nav': BCTN_SECTIONS,
        'branches': branches,
    }
    return render(request, 'bctn/section.html', context)


def sitemap_xml(request):
    """Sinh sitemap.xml chuẩn SEO cho trang chính, sản phẩm, tin tức và trang tĩnh."""
    from apps.news.selectors import get_published_articles
    from apps.pages.models import StaticPage
    from apps.products.models import Product

    static_paths = [
        reverse('home'),
        reverse('pages:about'),
        reverse('pages:history'),
        reverse('pages:leadership'),
        reverse('pages:awards'),
        reverse('pages:brochure'),
        reverse('pages:policy'),
        reverse('pages:lookup_portal'),
        reverse('products:root'),
        reverse('news:article_list'),
        reverse('news:investor_list'),
        reverse('network:branch_list'),
        reverse('careers:careers_hub'),
        reverse('contact:claims_hub'),
        reverse('contact:contact_form'),
        reverse('bctn_home_fallback'),
    ]

    urls = list(static_paths)
    for product in Product.objects.visible().only('slug'):
        urls.append(product.get_absolute_url())
    for article in get_published_articles()[:100]:
        urls.append(reverse('news:article_detail', kwargs={'slug': article.slug}))
    for page in StaticPage.objects.filter(is_published=True).only('slug'):
        urls.append(reverse('pages:static_detail', kwargs={'slug': page.slug}))

    items = '\n'.join(
        f'  <url><loc>{escape(request.build_absolute_uri(path))}</loc></url>'
        for path in dict.fromkeys(urls)
    )
    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        f'{items}\n'
        '</urlset>\n'
    )
    return HttpResponse(xml, content_type='application/xml; charset=utf-8')
