from modeltranslation.translator import TranslationOptions, register

from .models import Banner, MenuItem, SiteSetting


@register(SiteSetting)
class SiteSettingTranslationOptions(TranslationOptions):
    fields = ('company_name', 'short_name', 'slogan', 'address', 'working_hours', 'footer_copyright')


@register(MenuItem)
class MenuItemTranslationOptions(TranslationOptions):
    fields = ('title',)


@register(Banner)
class BannerTranslationOptions(TranslationOptions):
    fields = ('title', 'subtitle', 'cta_label')
