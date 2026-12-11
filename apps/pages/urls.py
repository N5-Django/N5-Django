from django.urls import path

from . import views

app_name = 'pages'

urlpatterns = [
    path('gioi-thieu/', views.about_overview, name='about'),
    path('gioi-thieu/lich-su/', views.history_page, name='history'),
    path('gioi-thieu/ban-lanh-dao/', views.leadership_page, name='leadership'),
    path('gioi-thieu/giai-thuong/', views.awards_page, name='awards'),
    path('trang/<slug:slug>/', views.static_page_detail, name='static_detail'),
]

