"""Truy vấn dùng chung của app products – app khác (trang chủ, tìm kiếm) gọi lại, không viết trùng."""

from urllib.parse import urlencode

from django.db.models import Count, Prefetch, Q
from django.urls import reverse

from .models import Product, ProductCategory, ProductDocument, ProductTab

# Đường dẫn trên website ↔ nhóm khách hàng.
CUSTOMER_TYPE_BY_PATH = {
    'ca-nhan': ProductCategory.CustomerType.PERSONAL,
    'doanh-nghiep': ProductCategory.CustomerType.BUSINESS,
}
PATH_BY_CUSTOMER_TYPE = {value: key for key, value in CUSTOMER_TYPE_BY_PATH.items()}

# Biểu mẫu "Đăng ký tư vấn" thuộc app contact (chưa xây). Khi có route thật chỉ cần đổi ở đây.
CONSULT_FORM_PATH = 'lien-he/'


def get_categories(customer_type):
    """Danh mục cấp 1 đang bật của 1 nhóm khách hàng, kèm danh mục con đang bật."""
    active_children = ProductCategory.objects.filter(is_active=True).order_by('sort_order', 'id')
    return (
        ProductCategory.objects.filter(customer_type=customer_type, parent__isnull=True, is_active=True)
        .prefetch_related(Prefetch('children', queryset=active_children, to_attr='active_children'))
        .order_by('sort_order', 'id')
    )


def get_visible_category(customer_type, slug):
    """Danh mục (cấp 1 hoặc 2) đang hiển thị theo slug; None nếu không có."""
    category = (
        ProductCategory.objects.select_related('parent')
        .filter(customer_type=customer_type, slug=slug, is_active=True)
        .first()
    )
    if category is None or not category.is_visible:
        return None
    return category


def get_products(customer_type, category=None):
    """Sản phẩm hiển thị (BR-002) của 1 nhóm khách hàng; lọc theo danh mục và danh mục con của nó."""
    queryset = Product.objects.visible().filter(category__customer_type=customer_type)
    if category is not None:
        queryset = queryset.filter(Q(category=category) | Q(category__parent=category))
    return queryset.select_related('category', 'category__parent').order_by('sort_order', 'id')


def get_category_counts(customer_type):
    """Số sản phẩm hiển thị theo id danh mục; danh mục cấp 1 cộng cả sản phẩm của danh mục con."""
    rows = (
        Product.objects.visible()
        .filter(category__customer_type=customer_type)
        .values('category_id', 'category__parent_id')
        .annotate(total=Count('id'))
    )
    counts = {}
    for row in rows:
        counts[row['category_id']] = counts.get(row['category_id'], 0) + row['total']
        if row['category__parent_id']:
            parent_id = row['category__parent_id']
            counts[parent_id] = counts.get(parent_id, 0) + row['total']
    return counts


def get_hero_products(customer_type, limit=3):
    """Ảnh cho phần mở đầu trang danh sách: ưu tiên sản phẩm nổi bật của nhóm khách hàng."""
    return list(
        Product.objects.visible()
        .filter(category__customer_type=customer_type)
        .exclude(thumbnail='')
        .order_by('-is_featured', 'sort_order', 'id')[:limit]
    )


def get_featured_products(limit=8):
    """Sản phẩm nổi bật cho trang chủ."""
    return Product.objects.visible().filter(is_featured=True).select_related('category').order_by(
        'sort_order', 'id'
    )[:limit]


def get_online_products():
    """Sản phẩm hiển thị đang bật "Bán online"."""
    return Product.objects.visible().filter(is_online_sale=True).select_related('category').order_by(
        'category__sort_order', 'sort_order', 'id'
    )


def get_latest_products(limit=6):
    """Sản phẩm hiển thị mới thêm vào website."""
    return Product.objects.visible().select_related('category').order_by('-created_at', '-id')[:limit]


def get_searchable_products():
    """Mọi sản phẩm hiển thị, kèm danh mục và tab đang bật, cho trang tìm kiếm."""
    return (
        Product.objects.visible()
        .select_related('category')
        .prefetch_related(
            Prefetch('tabs', queryset=ProductTab.objects.filter(is_active=True), to_attr='active_tabs')
        )
        .order_by('sort_order', 'id')
    )


def get_category_names(limit=6):
    """Tên các danh mục đang có sản phẩm hiển thị, dùng làm gợi ý từ khóa."""
    categories = ProductCategory.objects.filter(products__in=Product.objects.visible()).distinct()
    return [category.name for category in categories.order_by('sort_order', 'id')[:limit]]


def get_product_detail(slug):
    """Sản phẩm hiển thị theo slug, kèm tab và tài liệu đang bật; None nếu không hiển thị."""
    return (
        Product.objects.visible()
        .select_related('category', 'category__parent')
        .prefetch_related(
            Prefetch('tabs', queryset=ProductTab.objects.filter(is_active=True), to_attr='active_tabs'),
            Prefetch(
                'documents', queryset=ProductDocument.objects.filter(is_active=True), to_attr='active_documents'
            ),
        )
        .filter(slug=slug)
        .first()
    )


def get_related_products(product, limit=4):
    """Tối đa `limit` sản phẩm hiển thị cùng danh mục, không gồm chính nó."""
    return (
        Product.objects.visible()
        .filter(category_id=product.category_id)
        .exclude(pk=product.pk)
        .order_by('sort_order', 'id')[:limit]
    )


def get_consult_url(product):
    """Link tới biểu mẫu tư vấn (CONSULT) điền sẵn sản phẩm – FR-023.

    Tiền tố ngôn ngữ ("/" hoặc "/en/") lấy từ reverse('home') của i18n_patterns, không rẽ nhánh thủ công.
    """
    query = urlencode({'loai': 'CONSULT', 'san-pham': product.slug})
    return f"{reverse('home')}{CONSULT_FORM_PATH}?{query}"
