from django.conf import settings


class SiteRouterMiddleware:
    """Route requests by host between the main site and the BCTN microsite."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        host = request.get_host().lower()
        host_no_port = host.split(':', 1)[0]
        bctn_host = getattr(settings, 'BCTN_HOST', '').lower()
        bctn_host_no_port = bctn_host.split(':', 1)[0]

        if bctn_host and (host == bctn_host or host_no_port == bctn_host_no_port):
            request.urlconf = 'config.urls_bctn'
            request.site_mode = 'bctn'
        else:
            request.urlconf = 'config.urls'
            request.site_mode = 'main'

        return self.get_response(request)
