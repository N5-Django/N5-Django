import logging

from django.conf import settings
from django.contrib import messages
from django.core.mail import send_mail
from django.db import transaction
from django.http import HttpResponse
from django.shortcuts import redirect, render
from django.urls import reverse

from apps.core.selectors import get_cta_block, get_page_banner, get_site_settings
from apps.core.services import get_client_ip, is_rate_limited, verify_recaptcha
from apps.products.models import Product

from .forms import PublicContactForm
from .models import ContactRequest

logger = logging.getLogger('baolong')

CLAIM_CATEGORIES = {
    'suc-khoe-du-lich': ('Bảo hiểm Sức khỏe & Du lịch', 'Health & Travel Claims'),
    'xe-co-gioi': ('Bảo hiểm Xe cơ giới', 'Motor Insurance Claims'),
    'hang-hoa': ('Bảo hiểm Hàng hóa', 'Marine Cargo Claims'),
    'tau-thuyen': ('Bảo hiểm Tàu thuyền', 'Marine Hull Claims'),
    'tai-san-ky-thuat': ('Bảo hiểm Tài sản & Kỹ thuật', 'Property & Engineering Claims'),
}


def _handle_public_form(request, request_type, template_ctx):
    initial = {}
    if template_ctx.get('product_name'):
        initial['product_name'] = template_ctx['product_name']
    if template_ctx.get('default_subject'):
        initial['subject'] = template_ctx['default_subject']

    if request.method == 'POST':
        if is_rate_limited(request, scope='contact_public', limit=5, window_seconds=3600):
            return HttpResponse('Bạn gửi quá nhiều lần, vui lòng thử lại sau.', status=429)

        form = PublicContactForm(request.POST, request.FILES, request_type=request_type)
        if not verify_recaptcha(request):
            form.add_error(None, 'Xác minh reCAPTCHA không hợp lệ. Vui lòng thử lại.')
        elif form.is_valid():
            with transaction.atomic():
                obj = form.save(commit=False)
                obj.request_type = request_type
                obj.product_slug = template_ctx.get('product_slug', '')
                if template_ctx.get('product_obj') is not None:
                    obj.product = template_ctx['product_obj']
                obj.ip_address = get_client_ip(request)
                obj.save()

                def _notify():
                    recipient = get_site_settings().email or getattr(settings, 'DEFAULT_FROM_EMAIL', '')
                    if not recipient:
                        return
                    try:
                        send_mail(
                            subject=f'[Bảo Long] Yêu cầu mới ({obj.get_request_type_display()}) #{obj.pk}',
                            message=f'Hệ thống vừa tiếp nhận yêu cầu #{obj.pk} ({obj.get_request_type_display()}). Vui lòng mở Django Admin để xử lý.',
                            from_email=getattr(settings, 'DEFAULT_FROM_EMAIL', 'no-reply@baolong.local'),
                            recipient_list=[recipient],
                            fail_silently=False,
                        )
                    except Exception as exc:
                        logger.error('Failed to send contact notification email: %s', exc)

                transaction.on_commit(_notify)

            messages.success(request, 'Cảm ơn bạn! Yêu cầu của bạn đã được Bảo Long tiếp nhận.')
            return redirect(f"{reverse('contact:thank_you')}?loai={request_type}")
    else:
        form = PublicContactForm(request_type=request_type, initial=initial)

    context = {
        'form': form,
        'request_type': request_type,
        'cta_block': get_cta_block('home_consult'),
        **template_ctx,
    }
    return render(request, 'contact/contact_form.html', context)


def contact_view(request):
    return _handle_public_form(
        request,
        ContactRequest.RequestType.CONTACT,
        {
            'page_banner': get_page_banner('contact'),
            'page_title_vi': 'Liên hệ Bảo hiểm Bảo Long',
            'page_title_en': 'Contact Bao Long Insurance',
            'page_desc_vi': 'Gửi câu hỏi, yêu cầu hỗ trợ hoặc phản hồi trực tiếp tới đội ngũ Chăm sóc khách hàng.',
            'page_desc_en': 'Send your inquiry or feedback directly to our Customer Care team.',
        },
    )


def agent_registration_view(request):
    return _handle_public_form(
        request,
        ContactRequest.RequestType.AGENT,
        {
            'page_banner': get_page_banner('agent'),
            'page_title_vi': 'Đăng ký làm Đại lý Bảo hiểm',
            'page_title_en': 'Insurance Agent Registration',
            'page_desc_vi': 'Điền thông tin để bộ phận Nhân sự & Phát triển kinh doanh liên hệ hợp tác đại lý.',
            'page_desc_en': 'Submit your details to partner with Bao Long as an authorized insurance agent.',
        },
    )


def claim_report_view(request, category=None):
    cat_pair = CLAIM_CATEGORIES.get(category) if category else None
    default_subject = f'Thông báo tổn thất - {cat_pair[0]}' if cat_pair else ''
    return _handle_public_form(
        request,
        ContactRequest.RequestType.CLAIM,
        {
            'page_banner': get_page_banner('claims'),
            'page_title_vi': cat_pair[0] if cat_pair else 'Thông báo tổn thất / Hỗ trợ bồi thường',
            'page_title_en': cat_pair[1] if cat_pair else 'Initial Claim Notification',
            'page_desc_vi': 'Tiếp nhận thông tin tổn thất ban đầu 24/7 và ảnh hiện trường để Bảo Long liên hệ hướng dẫn nhanh nhất.',
            'page_desc_en': 'Submit initial loss details 24/7 so our claim specialists can contact and guide you promptly.',
            'is_claim': True,
            'claim_categories': CLAIM_CATEGORIES,
            'active_claim_category': category or '',
            'default_subject': default_subject,
        },
    )


def product_consult_view(request, product_slug):
    product_obj = Product.objects.filter(slug=product_slug).first()
    pretty_name = product_obj.name if product_obj else product_slug.replace('-', ' ').title()
    return _handle_public_form(
        request,
        ContactRequest.RequestType.CONSULT,
        {
            'page_banner': get_page_banner('contact'),
            'page_title_vi': f'Đăng ký tư vấn sản phẩm: {pretty_name}',
            'page_title_en': f'Product Consultation: {pretty_name}',
            'page_desc_vi': 'Để lại thông tin để chuyên viên Bảo Long tư vấn quyền lợi và mức phí phù hợp.',
            'page_desc_en': 'Leave your contact information for tailored insurance coverage and pricing advice.',
            'product_slug': product_slug,
            'product_name': pretty_name,
            'product_obj': product_obj,
        },
    )


def thank_you_view(request):
    return render(
        request,
        'contact/thank_you.html',
        {
            'request_type': request.GET.get('loai', ''),
            'cta_block': get_cta_block('home_consult'),
        },
    )
