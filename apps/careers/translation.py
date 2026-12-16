from modeltranslation.translator import TranslationOptions, register

from .models import JobPosting


@register(JobPosting)
class JobPostingTranslationOptions(TranslationOptions):
    fields = ('title', 'description', 'requirements', 'benefits')
