from django.db.models import Q

from .models import Branch, Province


def get_provinces(region=None):
    qs = Province.objects.all()
    if region:
        qs = qs.filter(region=region)
    return qs.order_by('sort_order', 'name', 'id')


def get_active_branches(region='', province_code='', query=''):
    qs = (
        Branch.objects.filter(is_active=True)
        .select_related('province', 'parent')
        .order_by('sort_order', 'id')
    )
    if region:
        qs = qs.filter(province__region=region)
    if province_code:
        qs = qs.filter(province__code__iexact=province_code)
    if query:
        qs = qs.filter(
            Q(name__icontains=query)
            | Q(address__icontains=query)
            | Q(phone__icontains=query)
            | Q(province__name__icontains=query)
        )
    return qs


def build_hierarchical_branch_rows(region='', province_code='', query=''):
    """Trả về danh sách dict có STT phân cấp theo cây đơn vị."""
    branches = list(get_active_branches(region=region, province_code=province_code, query=query))
    if region or province_code or query:
        return [
            {
                'no': b.display_no(),
                'branch': b,
            }
            for b in branches
        ]

    by_parent = {}
    for b in branches:
        by_parent.setdefault(b.parent_id, []).append(b)

    rows = []

    def walk(parent_id, prefix=''):
        children = by_parent.get(parent_id, [])
        for idx, b in enumerate(children, start=1):
            no = f'{prefix}.{idx}' if prefix else str(idx)
            rows.append({'no': no, 'branch': b})
            walk(b.pk, no)

    walk(None)
    return rows
