from modeltranslation.translator import TranslationOptions, register

from .models import Award, CoreValue, HistoryMilestone, Leader, StaticPage


@register(StaticPage)
class StaticPageTranslationOptions(TranslationOptions):
    fields = ('title', 'summary', 'content', 'seo_title', 'seo_description')


@register(CoreValue)
class CoreValueTranslationOptions(TranslationOptions):
    fields = ('title', 'description')


@register(HistoryMilestone)
class HistoryMilestoneTranslationOptions(TranslationOptions):
    fields = ('title', 'description')


@register(Leader)
class LeaderTranslationOptions(TranslationOptions):
    fields = ('position', 'bio')


@register(Award)
class AwardTranslationOptions(TranslationOptions):
    fields = ('title', 'organization', 'description')

