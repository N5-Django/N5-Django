from django import forms
from django.contrib import admin
from django_ckeditor_5.widgets import CKEditor5Widget
from modeltranslation.admin import TranslationAdmin

from .models import Award, CoreValue, HistoryMilestone, Leader, StaticPage


class StaticPageAdminForm(forms.ModelForm):
    class Meta:
        model = StaticPage
        fields = '__all__'
        widgets = {
            'content_vi': CKEditor5Widget(config_name='default'),
            'content_en': CKEditor5Widget(config_name='default'),
        }


class LeaderAdminForm(forms.ModelForm):
    class Meta:
        model = Leader
        fields = '__all__'
        widgets = {
            'bio_vi': CKEditor5Widget(config_name='default'),
            'bio_en': CKEditor5Widget(config_name='default'),
        }


@admin.register(StaticPage)
class StaticPageAdmin(TranslationAdmin):
    form = StaticPageAdminForm
    list_display = ('title', 'slug', 'page_type', 'sort_order', 'is_published', 'updated_at')
    list_filter = ('page_type', 'is_published')
    list_editable = ('sort_order', 'is_published')
    search_fields = ('title', 'slug', 'summary')
    prepopulated_fields = {'slug': ('title',)}


@admin.register(CoreValue)
class CoreValueAdmin(TranslationAdmin):
    list_display = ('title', 'icon', 'sort_order', 'is_active')
    list_filter = ('is_active',)
    list_editable = ('sort_order', 'is_active')
    search_fields = ('title', 'description')


@admin.register(HistoryMilestone)
class HistoryMilestoneAdmin(TranslationAdmin):
    list_display = ('year', 'title', 'sort_order', 'is_active')
    list_filter = ('is_active', 'year')
    list_editable = ('sort_order', 'is_active')
    search_fields = ('title', 'description')


@admin.register(Leader)
class LeaderAdmin(TranslationAdmin):
    form = LeaderAdminForm
    list_display = ('full_name', 'position', 'group', 'sort_order', 'is_active')
    list_filter = ('group', 'is_active')
    list_editable = ('sort_order', 'is_active')
    search_fields = ('full_name', 'position')


@admin.register(Award)
class AwardAdmin(TranslationAdmin):
    list_display = ('title', 'organization', 'year', 'sort_order', 'is_active')
    list_filter = ('year', 'is_active')
    list_editable = ('sort_order', 'is_active')
    search_fields = ('title', 'organization', 'description')

