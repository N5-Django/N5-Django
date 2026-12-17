from django.contrib import admin
from modeltranslation.admin import TranslationAdmin

from .models import Branch, Province


@admin.register(Province)
class ProvinceAdmin(TranslationAdmin):
    list_display = ('code', 'name', 'region', 'sort_order')
    list_filter = ('region',)
    list_editable = ('sort_order',)
    search_fields = ('code', 'name')


@admin.register(Branch)
class BranchAdmin(TranslationAdmin):
    list_display = ('name', 'branch_type', 'province', 'parent', 'phone', 'sort_order', 'is_active')
    list_filter = ('branch_type', 'province__region', 'province', 'is_active')
    list_editable = ('sort_order', 'is_active')
    search_fields = ('name', 'address', 'phone', 'fax', 'email')
    autocomplete_fields = ('province', 'parent')
