import logging

from django.conf import settings
from django.contrib import messages
from django.core.mail import send_mail
from django.core.paginator import Paginator
from django.db import IntegrityError, transaction
from django.db.models import Case, IntegerField, Value, When
from django.http import HttpResponse
from django.shortcuts import get_object_or_404, redirect, render
from django.urls import reverse
from django.utils import timezone
from django.views.decorators.http import require_POST

from apps.core.selectors import get_cta_block, get_page_banner, get_site_settings
from apps.core.services import get_client_ip, is_rate_limited, verify_recaptcha
from apps.network.selectors import get_provinces

from .forms import JobApplicationForm
from .models import JobApplication, JobPosting

logger = logging.getLogger('baolong')


def careers_hub(request):
    """Trang tổng hợp Tuyển dụng & Đại lý cho link menu /tuyen-dung-dai-ly/."""
    return render(
        request,
        'careers/careers_agent_hub.html',
        {
            'page_banner': get_page_banner('careers'),
            'cta_block': get_cta_block('home_consult'),
        },
    )


def job_list(request):
    today = timezone.localdate()
    province_code = (request.GET.get('tinh') or '').strip()
    department = (request.GET.get('phong_ban') or '').strip()

    qs = (
        JobPosting.objects.filter(status=JobPosting.Status.OPEN)
        .select_related('province')
        .annotate(
            expired_rank=Case(
                When(deadline__lt=today, then=Value(1)),
                default=Value(0),
                output_field=IntegerField(),
            )
        )
        .order_by('expired_rank', 'deadline', '-created_at')
    )
    if province_code:
        qs = qs.filter(province__code__iexact=province_code)
    if department:
        qs = qs.filter(department__icontains=department)

    departments = (
        JobPosting.objects.filter(status=JobPosting.Status.OPEN)
        .values_list('department', flat=True)
        .distinct()
        .order_by('department')
    )
    paginator = Paginator(qs, 10)
    page_obj = paginator.get_page(request.GET.get('page'))

    return render(
        request,
        'careers/job_list.html',
        {
            'page_banner': get_page_banner('careers'),
            'cta_block': get_cta_block('home_consult'),
            'provinces': get_provinces(),
            'departments': departments,
            'active_province': province_code,
            'active_department': department,
            'page_obj': page_obj,
        },
    )


def job_detail(request, slug):
    job = get_object_or_404(JobPosting.objects.select_related('province'), slug=slug)
    form = JobApplicationForm()
    return render(
        request,
        'careers/job_detail.html',
        {
            'job': job,
            'form': form,
            'submitted': request.GET.get('da-gui') == '1',
            'cta_block': get_cta_block('home_consult'),
        },
    )


@require_POST
def job_apply(request, slug):
    job = get_object_or_404(JobPosting.objects.select_related('province'), slug=slug)
    if not job.accepting_applications:
        return HttpResponse('Tin tuyển dụng đã hết hạn hoặc đã đóng.', status=410)

    if is_rate_limited(request, scope='careers_apply', limit=5, window_seconds=3600):
        return HttpResponse('Bạn gửi quá nhiều lần, vui lòng thử lại sau.', status=429)

    form = JobApplicationForm(request.POST, request.FILES)
    if not verify_recaptcha(request):
        form.add_error(None, 'Xác minh reCAPTCHA không hợp lệ. Vui lòng thử lại.')
        return render(request, 'careers/job_detail.html', {'job': job, 'form': form})

    if form.is_valid():
        email = form.cleaned_data['email'].strip().lower()
        if JobApplication.objects.filter(job=job, email__iexact=email).exists():
            form.add_error('email', 'Bạn đã ứng tuyển vị trí này.')
            return render(request, 'careers/job_detail.html', {'job': job, 'form': form})

        try:
            with transaction.atomic():
                application = form.save(commit=False)
                application.job = job
                application.email = email
                application.ip_address = get_client_ip(request)
                application.save()

                def _notify_hr():
                    recipient = get_site_settings().email or getattr(settings, 'DEFAULT_FROM_EMAIL', '')
                    if not recipient:
                        return
                    try:
                        send_mail(
                            subject=f'[Bảo Long Tuyển dụng] Hồ sơ mới cho vị trí {job.title}',
                            message=f'Có hồ sơ ứng tuyển mới (#{application.pk}) cho vị trí {job.title}. Vui lòng đăng nhập Admin để xem chi tiết.',
                            from_email=getattr(settings, 'DEFAULT_FROM_EMAIL', 'no-reply@baolong.local'),
                            recipient_list=[recipient],
                            fail_silently=False,
                        )
                    except Exception as exc:
                        logger.error('Failed to send HR notification email: %s', exc)

                transaction.on_commit(_notify_hr)
        except IntegrityError:
            form.add_error('email', 'Bạn đã ứng tuyển vị trí này.')
            return render(request, 'careers/job_detail.html', {'job': job, 'form': form})

        messages.success(request, 'Đã nhận hồ sơ ứng tuyển của bạn.')
        return redirect(f"{reverse('careers:job_detail', args=[job.slug])}?da-gui=1")

    return render(request, 'careers/job_detail.html', {'job': job, 'form': form})
