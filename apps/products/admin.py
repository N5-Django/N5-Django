"""Quản trị sản phẩm (UC-014: FR-019 → FR-021)."""

from django import forms
from django.contrib import admin, messages
from django.utils.html import format_html
from django_ckeditor_5.widgets import CKEditor5Widget
from modeltranslation.admin import TranslationAdmin, TranslationStackedInline, TranslationTabularInline

from .models import Product, ProductCategory, ProductDocument, ProductTab


@admin.register(ProductCategory)
class ProductCategoryAdmin(TranslationAdmin):
    list_display = ('name', 'customer_type', 'parent', 'product_count', 'sort_order', 'is_active')
    list_filter = ('customer_type', 'is_active', ('parent', admin.RelatedOnlyFieldListFilter))
    list_editable = ('sort_order', 'is_active')
    search_fields = ('name_vi', 'name_en', 'slug')
    prepopulated_fields = {'slug': ('name_vi',)}
    list_select_related = ('parent',)
    fields = ('customer_type', 'parent', 'name', 'slug', 'description', 'icon', 'image', 'sort_order', 'is_active')

    @admin.display(description='Số sản phẩm')
    def product_count(self, obj):
        return obj.products.count()

    def formfield_for_foreignkey(self, db_field, request, **kwargs):
        if db_field.name == 'parent':
            # Chỉ cho chọn danh mục cấp 1 làm cha (danh mục tối đa 2 cấp).
            kwargs['queryset'] = ProductCategory.objects.filter(parent__isnull=True).order_by(
                'customer_type', 'sort_order', 'id'
            )
        return super().formfield_for_foreignkey(db_field, request, **kwargs)


class ProductTabForm(forms.ModelForm):
    class Meta:
        model = ProductTab
        fields = '__all__'
        widgets = {
            'content_vi': CKEditor5Widget(config_name='default'),
            'content_en': CKEditor5Widget(config_name='default'),
        }


class ProductTabInline(TranslationStackedInline):
    model = ProductTab
    form = ProductTabForm
    extra = 0
    fields = ('title', 'content', 'sort_order', 'is_active')


class ProductDocumentInline(TranslationTabularInline):
    model = ProductDocument
    extra = 0
    fields = ('doc_type', 'title', 'file', 'sort_order', 'is_active')


@admin.register(Product)
class ProductAdmin(TranslationAdmin):
    list_display = (
        'name',
        'code',
        'category',
        'status',
        'is_featured',
        'is_online_sale',
        'sort_order',
        'view_on_site_link',
    )
    list_filter = ('status', 'is_featured', 'is_online_sale', 'category__customer_type', 'category')
    list_editable = ('sort_order',)
    search_fields = ('name_vi', 'name_en', 'code', 'slug')
    prepopulated_fields = {'slug': ('name_vi',)}
    list_select_related = ('category', 'category__parent')
    inlines = (ProductTabInline, ProductDocumentInline)
    actions = ('make_active', 'make_hidden')
    readonly_fields = ('created_at', 'updated_at')
    fieldsets = (
        ('Thông tin chung', {'fields': ('category', 'code', 'name', 'slug', 'summary', 'status', 'sort_order')}),
        ('Hình ảnh', {'fields': ('thumbnail', 'banner')}),
        ('Hiển thị & bán online', {'fields': ('is_featured', 'is_online_sale', 'buy_url')}),
        ('SEO', {'classes': ('collapse',), 'fields': ('seo_title', 'seo_description')}),
        ('Thời gian', {'classes': ('collapse',), 'fields': ('created_at', 'updated_at')}),
    )

    @admin.display(description='Xem trên web')
    def view_on_site_link(self, obj):
        if obj.status != Product.Status.ACTIVE:
            return '—'
        return format_html('<a href="{}" target="_blank" rel="noopener">Mở ↗</a>', obj.get_absolute_url())

    def _set_status(self, request, queryset, status, label):
        updated = 0
        for product in queryset.exclude(status=status):
            product.status = status
            product.save(update_fields=['status', 'updated_at'])
            self.log_change(request, product, f'Đổi trạng thái thành {label}.')
            updated += 1
        self.message_user(request, f'Đã chuyển {updated} sản phẩm sang trạng thái "{label}".', messages.SUCCESS)

    @admin.action(description='Xuất bản sản phẩm đã chọn (Đang hiển thị)', permissions=['change'])
    def make_active(self, request, queryset):
        self._set_status(request, queryset, Product.Status.ACTIVE, Product.Status.ACTIVE.label)

    @admin.action(description='Ẩn sản phẩm đã chọn', permissions=['change'])
    def make_hidden(self, request, queryset):
        self._set_status(request, queryset, Product.Status.HIDDEN, Product.Status.HIDDEN.label)
