from django import template

from apps.search.text import Matcher

register = template.Library()


@register.filter
def highlight(text, query):
    """{{ result.title|highlight:query }} → tô nổi từ khóa bằng <mark>, phần còn lại được escape."""
    return Matcher(query).highlight(str(text or ''))
