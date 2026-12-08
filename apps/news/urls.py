from django.urls import path

from . import views

app_name = 'news'

urlpatterns = [
    path('tin-tuc/', views.article_list, name='article_list'),
    path('tin-tuc/<slug:slug>/', views.article_detail, name='article_detail'),
    path('quan-he-co-dong/', views.investor_document_list, name='investor_list'),
]
