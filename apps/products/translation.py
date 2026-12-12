from modeltranslation.translator import TranslationOptions, register

from .models import Product, ProductCategory, ProductDocument, ProductTab


@register(ProductCategory)
class ProductCategoryTranslationOptions(TranslationOptions):
    fields = ('name', 'description')
    required_languages = {'vi': ('name',), 'en': ('name',)}


@register(Product)
class ProductTranslationOptions(TranslationOptions):
    fields = ('name', 'summary', 'seo_title', 'seo_description')
    required_languages = {'vi': ('name',), 'en': ('name',)}


@register(ProductTab)
class ProductTabTranslationOptions(TranslationOptions):
    fields = ('title', 'content')
    required_languages = ('vi', 'en')


@register(ProductDocument)
class ProductDocumentTranslationOptions(TranslationOptions):
    fields = ('title',)
    required_languages = ('vi', 'en')
