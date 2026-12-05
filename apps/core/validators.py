from pathlib import Path

from django.core.exceptions import ValidationError

ALLOWED_IMAGE_EXTENSIONS = {'.jpg', '.jpeg', '.png', '.webp', '.svg', '.gif'}
ALLOWED_VIDEO_EXTENSIONS = {'.mp4', '.webm'}

MAX_IMAGE_SIZE_MB = 10
MAX_VIDEO_SIZE_MB = 50
MAX_HERO_VIDEO_SIZE_MB = 30


def validate_image_file(value):
    if not value:
        return
    ext = Path(value.name).suffix.lower()
    if ext not in ALLOWED_IMAGE_EXTENSIONS:
        raise ValidationError(
            f'Định dạng ảnh không hợp lệ ({ext}). Chỉ hỗ trợ: {", ".join(sorted(ALLOWED_IMAGE_EXTENSIONS))}.'
        )
    if value.size > MAX_IMAGE_SIZE_MB * 1024 * 1024:
        raise ValidationError(f'Dung lượng ảnh vượt quá {MAX_IMAGE_SIZE_MB}MB.')


def validate_video_file(value, max_mb=MAX_VIDEO_SIZE_MB):
    if not value:
        return
    ext = Path(value.name).suffix.lower()
    if ext not in ALLOWED_VIDEO_EXTENSIONS:
        raise ValidationError(
            f'Định dạng video không hợp lệ ({ext}). Chỉ hỗ trợ: {", ".join(sorted(ALLOWED_VIDEO_EXTENSIONS))}.'
        )
    if value.size > max_mb * 1024 * 1024:
        raise ValidationError(f'Dung lượng video vượt quá {max_mb}MB.')


def validate_banner_video_file(value):
    validate_video_file(value, max_mb=MAX_HERO_VIDEO_SIZE_MB)
