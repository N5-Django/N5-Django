from django.urls import path

from . import views

app_name = 'contact'

urlpatterns = [
    path('lien-he/', views.contact_view, name='contact_form'),
    path('lien-he/cam-on/', views.thank_you_view, name='thank_you'),
    path('dang-ky-dai-ly/', views.agent_registration_view, name='agent_registration'),
    path('tuyen-dung-dai-ly/dai-ly/', views.agent_registration_view, name='agent_registration_alias'),
    path('thong-bao-ton-that/', views.claim_report_view, name='claim_report'),
    path('boi-thuong/', views.claim_report_view, name='claims_hub'),
    path('boi-thuong/<slug:category>/', views.claim_report_view, name='claims_category'),
    path('san-pham/<slug:product_slug>/tu-van/', views.product_consult_view, name='product_consult'),
]
