from django.conf import settings
from django.core.files.storage import FileSystemStorage
from django.utils.deconstruct import deconstructible


@deconstructible
class PrivateMediaStorage(FileSystemStorage):
    """Lưu trữ tệp nhạy cảm (CV, đính kèm tổn thất) tách biệt khỏi MEDIA_ROOT/Cloudinary công khai."""

    def __init__(self, *args, **kwargs):
        kwargs.setdefault('location', settings.PRIVATE_MEDIA_ROOT)
        kwargs.setdefault('base_url', None)
        super().__init__(*args, **kwargs)

    def url(self, name):
        raise ValueError('Tệp riêng tư không có URL công khai; hãy tải qua endpoint kiểm tra quyền.')


private_storage = PrivateMediaStorage()
