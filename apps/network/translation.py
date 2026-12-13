from modeltranslation.translator import TranslationOptions, register

from .models import Branch, Province


@register(Province)
class ProvinceTranslationOptions(TranslationOptions):
    fields = ('name',)


@register(Branch)
class BranchTranslationOptions(TranslationOptions):
    fields = ('name', 'address')
