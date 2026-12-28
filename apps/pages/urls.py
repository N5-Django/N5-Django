from django.urls import path
from django.views.generic import RedirectView

from . import views

app_name = 'pages'

urlpatterns = [
    path('gioi-thieu/', views.about_overview, name='about'),
    path('gioi-thieu/lich-su/', views.history_page, name='history'),
    path('gioi-thieu/ban-lanh-dao/', views.leadership_page, name='leadership'),
    path('gioi-thieu/giai-thuong/', views.awards_page, name='awards'),
    path('ho-so-nang-luc/', views.brochure_page, name='brochure'),
    path('brochure/', views.brochure_page, name='brochure_alias'),
    path('tra-cuu/', views.lookup_portal_page, name='lookup_portal'),
    path('tra-cuu/thong-tin/', RedirectView.as_view(url='https://tracuu.baolonginsurance.com.vn', permanent=False)),
    path('tra-cuu/thanh-toan/', RedirectView.as_view(url='https://thanhtoan.baolonginsurance.com.vn', permanent=False)),
    path('chinh-sach/', views.policy_page, name='policy'),
    path('trang/<slug:slug>/', views.static_page_detail, name='static_detail'),
]

