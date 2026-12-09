from modeltranslation.translator import TranslationOptions, register

from .models import Article, InvestorDocType, InvestorDocument, NewsCategory


@register(NewsCategory)
class NewsCategoryTranslationOptions(TranslationOptions):
    fields = ('name', 'description')


@register(Article)
class ArticleTranslationOptions(TranslationOptions):
    fields = ('title', 'summary', 'content')


@register(InvestorDocType)
class InvestorDocTypeTranslationOptions(TranslationOptions):
    fields = ('name', 'description')


@register(InvestorDocument)
class InvestorDocumentTranslationOptions(TranslationOptions):
    fields = ('title', 'summary')
