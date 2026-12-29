import hashlib

from django.core.cache import cache
from django.http import JsonResponse
from django.shortcuts import render

from apps.core.selectors import get_cta_block, get_page_banner

from .models import Branch, Province
from .selectors import build_hierarchical_branch_rows, get_provinces

VALID_REGIONS = {choice[0] for choice in Province.Region.choices}


def branch_list(request):
    region = (request.GET.get('vung') or '').strip().upper()
    province_code = (request.GET.get('tinh') or '').strip()
    query = (request.GET.get('q') or '').strip()[:100]

    if region and region not in VALID_REGIONS:
        region = ''

    rows = build_hierarchical_branch_rows(region=region, province_code=province_code, query=query)
    branches = [r['branch'] for r in rows]
    featured_branch = next(
        (b for b in branches if b.latitude is not None and b.longitude is not None),
        branches[0] if branches else None,
    )
    network_stats = {
        'total': len(branches),
        'provinces': len({b.province_id for b in branches}),
        'members': sum(1 for b in branches if b.branch_type in (Branch.BranchType.HEAD_OFFICE, Branch.BranchType.MEMBER)),
        'offices': sum(1 for b in branches if b.branch_type in (Branch.BranchType.SALES_OFFICE, Branch.BranchType.POINT)),
    }
    context = {
        'page_banner': get_page_banner('network'),
        'cta_block': get_cta_block('home_consult'),
        'provinces': get_provinces(),
        'regions': Province.Region.choices,
        'active_region': region,
        'active_province': province_code,
        'query': query,
        'branch_rows': rows,
        'featured_branch': featured_branch,
        'network_stats': network_stats,
    }
    return render(request, 'network/branch_list.html', context)


def branch_json(request):
    """API-010: Trả danh sách mạng lưới dạng JSON (cache 10 phút theo tham số)."""
    region = (request.GET.get('vung') or '').strip().upper()
    province_code = (request.GET.get('tinh') or '').strip()
    query = (request.GET.get('q') or '').strip()

    if region and region not in VALID_REGIONS:
        return JsonResponse({'error': 'Tham số vùng không hợp lệ (NORTH, CENTRAL, SOUTH).'}, status=400)
    if len(province_code) > 10:
        return JsonResponse({'error': 'Mã tỉnh không hợp lệ.'}, status=400)
    if len(query) > 100:
        return JsonResponse({'error': 'Từ khóa tìm kiếm tối đa 100 ký tự.'}, status=400)

    raw_key = f'{region}:{province_code}:{query}:{getattr(request, "LANGUAGE_CODE", "vi")}'
    cache_key = 'network_json:' + hashlib.md5(raw_key.encode('utf-8')).hexdigest()
    payload = cache.get(cache_key)
    if payload is None:
        rows = build_hierarchical_branch_rows(region=region, province_code=province_code, query=query)
        payload = {
            'count': len(rows),
            'results': [
                {
                    'no': r['no'],
                    'name': r['branch'].name,
                    'type': r['branch'].branch_type,
                    'type_label': r['branch'].get_branch_type_display(),
                    'address': r['branch'].address,
                    'phone': r['branch'].phone,
                    'fax': r['branch'].fax,
                    'email': r['branch'].email,
                    'province': r['branch'].province.name,
                    'province_code': r['branch'].province.code,
                    'maps_url': r['branch'].maps_url(),
                }
                for r in rows
            ],
        }
        cache.set(cache_key, payload, timeout=600)
    return JsonResponse(payload)
