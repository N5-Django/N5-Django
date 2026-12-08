from modeltranslation.translator import TranslationOptions, register

from .models import Banner, CTABlock, FAQ, MenuItem, PageBanner, SiteSetting


@register(SiteSetting)
class SiteSettingTranslationOptions(TranslationOptions):
    fields = ('company_name', 'short_name', 'slogan', 'address', 'working_hours', 'footer_copyright')


@register(MenuItem)
class MenuItemTranslationOptions(TranslationOptions):
    fields = ('title',)


@register(Banner)
class BannerTranslationOptions(TranslationOptions):
    fields = ('title', 'subtitle', 'cta_label')


@register(FAQ)
class FAQTranslationOptions(TranslationOptions):
    fields = ('question', 'answer')


@register(PageBanner)
class PageBannerTranslationOptions(TranslationOptions):
    fields = ('title', 'subtitle')


@register(CTABlock)
class CTABlockTranslationOptions(TranslationOptions):
    fields = ('title', 'description', 'primary_label', 'secondary_label')
