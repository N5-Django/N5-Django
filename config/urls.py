from django.conf import settings
from django.conf.urls.i18n import i18n_patterns
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path

from apps.core import views as core_views

urlpatterns = [
    path('healthz/', core_views.healthz, name='healthz'),
    path('sitemap.xml', core_views.sitemap_xml, name='sitemap_xml'),
    path('i18n/', include('django.conf.urls.i18n')),
    path('ckeditor5/', include('django_ckeditor_5.urls')),
    path('private/<path:file_path>', core_views.private_file, name='private_file'),
    path(
        'admin/private/<str:app_label>/<str:model_name>/<int:pk>/<str:field_name>/',
        core_views.admin_private_file,
        name='admin_private_file',
    ),
]

urlpatterns += i18n_patterns(
    path('admin/', admin.site.urls),
    path('', core_views.home, name='home'),
    path('san-pham/', include('apps.products.urls')),
    path('bctn/', core_views.bctn_home, name='bctn_home_fallback'),
    path('bctn/<int:year>/', core_views.bctn_home, name='bctn_home_year_fallback'),
    path('bctn/<int:year>/<slug:section_slug>/', core_views.bctn_section, name='bctn_section_year'),
    path('bctn/<slug:section_slug>/', core_views.bctn_section, name='bctn_section'),
    path('', include('apps.network.urls')),
    path('', include('apps.careers.urls')),
    path('', include('apps.contact.urls')),
    path('', include('apps.news.urls')),
    path('', include('apps.pages.urls')),
    path('', include('apps.search.urls')),
    prefix_default_language=False,
)

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
