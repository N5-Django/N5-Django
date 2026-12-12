from django.urls import path, re_path

from . import views

app_name = 'products'

urlpatterns = [
    path('', views.product_root, name='root'),
    # Đường dẫn cố định đặt trước <slug> để không bị hiểu nhầm là sản phẩm.
    re_path(r'^(?P<customer_path>ca-nhan|doanh-nghiep)/$', views.ProductListView.as_view(), name='list'),
    path('<slug:slug>/', views.ProductDetailView.as_view(), name='detail'),
]
