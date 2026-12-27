from django.urls import path

from . import views

app_name = 'search'

urlpatterns = [
    path('tim-kiem/', views.search_results, name='results'),
]
