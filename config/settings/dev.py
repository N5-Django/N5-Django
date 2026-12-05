from .base import *  # noqa: F403

DEBUG = True
ALLOWED_HOSTS = env.list(  # noqa: F405
    'ALLOWED_HOSTS',
    default=['localhost', '127.0.0.1', 'bctn2025.localhost'],
)
