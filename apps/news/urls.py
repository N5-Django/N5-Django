from django.urls import path
from django.views.generic import RedirectView

from . import views

app_name = 'news'

urlpatterns = [
    path('tin-tuc/', views.article_list, name='article_list'),
    path('tin-tuc/tin-noi-bat/', RedirectView.as_view(pattern_name='news:article_list', permanent=False)),
    path('tin-tuc/tin-hoat-dong/', RedirectView.as_view(url='/tin-tuc/?chuyen_muc=su-kien-cong-dong', permanent=False)),
    path('tin-tuc/tin-cong-ty/', RedirectView.as_view(url='/tin-tuc/?chuyen_muc=tin-bao-long', permanent=False)),
    path('tin-tuc/tin-tuc-co-dong/', RedirectView.as_view(pattern_name='news:investor_list', permanent=False)),
    path('tin-tuc/<slug:slug>/', views.article_detail, name='article_detail'),
    path('quan-he-co-dong/', views.investor_document_list, name='investor_list'),
    path('nha-dau-tu/', RedirectView.as_view(pattern_name='news:investor_list', permanent=False)),
]
