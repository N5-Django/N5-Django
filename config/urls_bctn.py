from django.conf import settings
from django.conf.urls.i18n import i18n_patterns
from django.conf.urls.static import static
from django.urls import include, path

from apps.core import views as core_views

urlpatterns = [
    path('healthz/', core_views.healthz, name='healthz'),
    path('i18n/', include('django.conf.urls.i18n')),
]

urlpatterns += i18n_patterns(
    path('', core_views.bctn_home, name='bctn_home'),
    path('<int:year>/', core_views.bctn_home, name='bctn_home_year'),
    path('<int:year>/<slug:section_slug>/', core_views.bctn_section, name='bctn_section_year'),
    path('<slug:section_slug>/', core_views.bctn_section, name='bctn_section'),
    prefix_default_language=False,
)

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
