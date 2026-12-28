from django.urls import path, re_path
from django.views.generic import RedirectView

from . import views

app_name = 'products'

urlpatterns = [
    path('', views.product_root, name='root'),
    # Đường dẫn cố định và alias từ menu cũ đặt trước <slug> để không bị 404.
    re_path(r'^(?P<customer_path>ca-nhan|doanh-nghiep)/$', views.ProductListView.as_view(), name='list'),
    path('san-pham-ca-nhan/', RedirectView.as_view(url='/san-pham/ca-nhan/', permanent=False)),
    path('san-pham-doanh-nghiep/', RedirectView.as_view(url='/san-pham/doanh-nghiep/', permanent=False)),
    path('san-pham-tren-moi-truong-mang/', views.digital_products_page, name='digital_products'),
    path('cong-bo-san-pham-moi/', views.new_product_announcements, name='new_announcements'),
    path('<slug:slug>/', views.ProductDetailView.as_view(), name='detail'),
]
