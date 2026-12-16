import json
import logging
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from django.conf import settings
from django.core.cache import cache

logger = logging.getLogger('baolong')


def get_client_ip(request):
    forwarded = request.META.get('HTTP_X_FORWARDED_FOR', '')
    if forwarded:
        return forwarded.split(',')[0].strip()
    return request.META.get('REMOTE_ADDR') or '127.0.0.1'


def is_rate_limited(request, scope, limit=5, window_seconds=3600):
    """Giới hạn tối đa `limit` lần gửi trong `window_seconds` theo IP và phạm vi (BR-011)."""
    ip = get_client_ip(request)
    cache_key = f'rate_limit:{scope}:{ip}'
    count = cache.get(cache_key)
    if count is None:
        cache.set(cache_key, 1, timeout=window_seconds)
        return False
    if count >= limit:
        return True
    try:
        cache.incr(cache_key)
    except ValueError:
        cache.set(cache_key, count + 1, timeout=window_seconds)
    return False


def verify_recaptcha(request):
    """Xác minh Google reCAPTCHA v3 nếu RECAPTCHA_SECRET_KEY được cấu hình; fail-open có log."""
    secret = getattr(settings, 'RECAPTCHA_SECRET_KEY', '') or ''
    if not secret:
        return True
    token = (request.POST.get('g-recaptcha-response') or '').strip()
    if not token:
        return False
    payload = urlencode({
        'secret': secret,
        'response': token,
        'remoteip': get_client_ip(request),
    }).encode('utf-8')
    try:
        req = Request('https://www.google.com/recaptcha/api/siteverify', data=payload, method='POST')
        with urlopen(req, timeout=5) as resp:
            data = json.loads(resp.read().decode('utf-8'))
        score = float(data.get('score', 1.0))
        return bool(data.get('success')) and score >= 0.5
    except Exception as exc:
        logger.warning('reCAPTCHA verification failed-open due to error: %s', exc)
        return True
