"""Trang công khai của app products (SDS v1.1: API-003, API-004)."""

from django.core.paginator import Paginator
from django.http import Http404
from django.shortcuts import redirect, render
from django.views.generic import DetailView, ListView

from apps.core.selectors import get_cta_block, get_cta_blocks, get_page_banner
from apps.news.selectors import get_product_announcements

from . import selectors

PRODUCTS_PER_PAGE = 12
ANNOUNCEMENTS_PER_PAGE = 9


def product_root(request):
    """/san-pham/ → mặc định mở nhóm Cá nhân."""
    return redirect('products:list', customer_path='ca-nhan')


class ProductListView(ListView):
    """API-003: GET /san-pham/<ca-nhan|doanh-nghiep>/?danh-muc=&page= (FR-022)."""

    template_name = 'main/products/product_list.html'
    context_object_name = 'products'
    paginate_by = PRODUCTS_PER_PAGE

    def setup(self, request, *args, **kwargs):
        super().setup(request, *args, **kwargs)
        customer_path = kwargs['customer_path']
        if customer_path not in selectors.CUSTOMER_TYPE_BY_PATH:
            raise Http404('Nhóm khách hàng không tồn tại.')
        self.customer_path = customer_path
        self.customer_type = selectors.CUSTOMER_TYPE_BY_PATH[customer_path]
        self.current_category = None

    def get_queryset(self):
        category_slug = self.request.GET.get('danh-muc', '').strip()
        if category_slug:
            self.current_category = selectors.get_visible_category(self.customer_type, category_slug)
            if self.current_category is None:
                raise Http404('Danh mục không tồn tại hoặc đang ẩn.')
        return selectors.get_products(self.customer_type, self.current_category)

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        counts = selectors.get_category_counts(self.customer_type)
        categories = list(selectors.get_categories(self.customer_type))
        for category in categories:
            category.product_count = counts.get(category.id, 0)
            for child in category.active_children:
                child.product_count = counts.get(child.id, 0)

        # Trang đầu, chưa lọc: sản phẩm nổi bật đầu tiên được trình bày thành ô lớn.
        page_products = list(context['object_list'])
        featured_product = None
        if self.current_category is None and context['page_obj'].number == 1:
            featured_product = next((item for item in page_products if item.is_featured), None)
        context.update(
            {
                'customer_path': self.customer_path,
                'customer_type': self.customer_type,
                'categories': categories,
                'current_category': self.current_category,
                'featured_product': featured_product,
                'hero_products': selectors.get_hero_products(self.customer_type),
                'grid_products': [item for item in page_products if item is not featured_product],
                'total_products': context['paginator'].count,
                'page_banner': get_page_banner('san-pham'),
            }
        )
        return context


class ProductDetailView(DetailView):
    """API-004: GET /san-pham/<slug>/ (FR-023)."""

    template_name = 'main/products/product_detail.html'
    context_object_name = 'product'

    def get_object(self, queryset=None):
        product = selectors.get_product_detail(self.kwargs['slug'])
        if product is None:
            raise Http404('Sản phẩm không tồn tại hoặc đang ẩn.')
        return product

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        product = self.object
        context.update(
            {
                'tabs': product.active_tabs,
                'documents': product.active_documents,
                'related': selectors.get_related_products(product),
                'consult_url': selectors.get_consult_url(product),
                'customer_path': selectors.PATH_BY_CUSTOMER_TYPE[product.category.customer_type],
            }
        )
        return context


def digital_products_page(request):
    """Trang Sản phẩm trên môi trường mạng (/san-pham/san-pham-tren-moi-truong-mang/)."""
    context = {
        'page_banner': get_page_banner('digital-products'),
        'pillars': get_cta_blocks('digital_supply', 'digital_process', 'digital_terms'),
        'online_products': selectors.get_online_products(),
        'cta_block': get_cta_block('home_consult'),
    }
    return render(request, 'main/products/digital_products.html', context)


def new_product_announcements(request):
    """Trang Công bố sản phẩm mới (/san-pham/cong-bo-san-pham-moi/?page=): tin mới nhất đứng đầu, trình bày lớn."""
    page_obj = Paginator(get_product_announcements(), ANNOUNCEMENTS_PER_PAGE).get_page(request.GET.get('page'))
    articles = list(page_obj)
    first_page = page_obj.number == 1
    context = {
        'page_banner': get_page_banner('new-products'),
        'page_obj': page_obj,
        'lead_article': articles[0] if articles and first_page else None,
        'articles': articles[1:] if first_page else articles,
        'latest_products': selectors.get_latest_products() if first_page else [],
        'cta_block': get_cta_block('home_consult'),
    }
    return render(request, 'main/products/new_announcements.html', context)
