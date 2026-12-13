from django.urls import path

from . import views

app_name = 'network'

urlpatterns = [
    path('mang-luoi/', views.branch_list, name='branch_list'),
    path('mang-luoi/data.json', views.branch_json, name='branch_json'),
]
