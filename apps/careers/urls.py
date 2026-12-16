from django.urls import path

from . import views

app_name = 'careers'

urlpatterns = [
    path('tuyen-dung-dai-ly/', views.careers_hub, name='careers_hub'),
    path('tuyen-dung-dai-ly/tuyen-dung/', views.job_list, name='job_list_alias'),
    path('tuyen-dung/', views.job_list, name='job_list'),
    path('tuyen-dung/<slug:slug>/', views.job_detail, name='job_detail'),
    path('tuyen-dung/<slug:slug>/ung-tuyen/', views.job_apply, name='job_apply'),
]
