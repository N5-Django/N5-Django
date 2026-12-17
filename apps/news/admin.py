from django import forms
from django.contrib import admin
from django_ckeditor_5.widgets import CKEditor5Widget
from modeltranslation.admin import TranslationAdmin

from .models import Article, InvestorDocType, InvestorDocument, NewsCategory


class ArticleAdminForm(forms.ModelForm):
    class Meta:
        model = Article
        fields = '__all__'
        widgets = {
            'content_vi': CKEditor5Widget(config_name='default'),
            'content_en': CKEditor5Widget(config_name='default'),
        }


@admin.register(NewsCategory)
class NewsCategoryAdmin(TranslationAdmin):
    list_display = ('name', 'slug', 'sort_order', 'is_active')
    list_filter = ('is_active',)
    list_editable = ('sort_order', 'is_active')
    search_fields = ('name', 'slug')
    prepopulated_fields = {'slug': ('name',)}


@admin.register(Article)
class ArticleAdmin(TranslationAdmin):
    form = ArticleAdminForm
    list_display = ('title', 'category', 'is_featured', 'is_published', 'published_at', 'views_count')
    list_filter = ('category', 'is_featured', 'is_published', 'published_at')
    list_editable = ('is_featured', 'is_published')
    search_fields = ('title', 'summary', 'author_name')
    prepopulated_fields = {'slug': ('title',)}
    date_hierarchy = 'published_at'


@admin.register(InvestorDocType)
class InvestorDocTypeAdmin(TranslationAdmin):
    list_display = ('name', 'slug', 'sort_order', 'is_active')
    list_filter = ('is_active',)
    list_editable = ('sort_order', 'is_active')
    search_fields = ('name', 'slug')
    prepopulated_fields = {'slug': ('name',)}


@admin.register(InvestorDocument)
class InvestorDocumentAdmin(TranslationAdmin):
    list_display = ('title', 'doc_type', 'year', 'published_date', 'is_published', 'download_count')
    list_filter = ('doc_type', 'year', 'is_published')
    list_editable = ('is_published',)
    search_fields = ('title', 'summary')
    date_hierarchy = 'published_date'
