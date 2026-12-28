"""So khớp từ khóa tiếng Việt: gõ không dấu vẫn ra, và biết đúng chỗ cần tô trong câu gốc."""

import re
import unicodedata
from html import unescape

from django.utils.html import escape, format_html, strip_tags
from django.utils.safestring import mark_safe

QUERY_MIN = 2
QUERY_MAX = 100
# Từ ngắn phải khớp trọn từ: "xe" không ra "xem", "car" không ra "cargo". Từ dài hơn khớp từ đầu từ ("insur" ra "insurance").
WHOLE_WORD_MAX = 3
BLOCK_TAG = re.compile(r'<(?=/?(?:p|div|h[1-6]|li|ul|ol|br|t[dhr])\b)', re.IGNORECASE)
# "hoả/hỏa", "thuỷ/thủy": hai cách đặt dấu đều đúng, đưa về một cách để gõ kiểu nào cũng khớp.
TONE_PLACEMENT = {
    first + new: old + second
    for first, second, olds, news in (('o', 'a', 'òóỏõọ', 'àáảãạ'), ('o', 'e', 'òóỏõọ', 'èéẻẽẹ'), ('u', 'y', 'ùúủũụ', 'ỳýỷỹỵ'))
    for old, new in zip(olds, news)
}
TONE_RX = re.compile('|'.join(TONE_PLACEMENT))


def clean_query(raw):
    """Bỏ khoảng trắng thừa, cắt còn tối đa 100 ký tự (SRS FR-053)."""
    return ' '.join(unicodedata.normalize('NFC', raw or '').split())[:QUERY_MAX].strip()


def plain_text(value):
    """HTML từ trình soạn thảo → chữ thường một dòng, dùng để tìm và trích đoạn."""
    return ' '.join(unicodedata.normalize('NFC', unescape(strip_tags(BLOCK_TAG.sub(' <', value or '')))).split())


def _lower(text):
    """Chữ thường, giữ nguyên số ký tự để vị trí khớp trùng với câu gốc."""
    lowered = ''.join(low if len(low := char.lower()) == 1 else char for char in text)
    return TONE_RX.sub(lambda m: TONE_PLACEMENT[m[0]], lowered)


def fold(text):
    """Chữ thường không dấu, mỗi ký tự vẫn ra đúng một ký tự: "Xe Máy Điện" → "xe may dien"."""
    return ''.join('d' if char == 'đ' else unicodedata.normalize('NFD', char)[0] for char in _lower(text))


class Matcher:
    """Các từ trong một lần tìm. Từ gõ có dấu thì phải đúng dấu; từ gõ không dấu thì khớp cả có dấu lẫn không dấu."""

    def __init__(self, query):
        self.words = []
        for word in dict.fromkeys(re.findall(r'\w+', _lower(query))):
            has_marks = fold(word) != word
            end = r'(?!\w)' if len(word) <= WHOLE_WORD_MAX else ''
            self.words.append((has_marks, re.compile(rf'(?<!\w){re.escape(word)}{end}')))

    def _spans_by_word(self, text):
        exact, folded = _lower(text), fold(text)
        return [[m.span() for m in rx.finditer(exact if has_marks else folded)] for has_marks, rx in self.words]

    def count(self, text):
        """Bao nhiêu từ khóa có mặt trong câu."""
        return sum(1 for spans in self._spans_by_word(text) if spans)

    def matches(self, text):
        """Đủ mọi từ khóa mới tính là khớp."""
        return bool(self.words) and self.count(text) == len(self.words)

    def spans(self, text):
        """Các đoạn cần tô; từ khóa đứng liền nhau ("bảo hiểm xe") gộp thành một đoạn."""
        merged = []
        for start, end in sorted(span for spans in self._spans_by_word(text) for span in spans):
            if merged and not text[merged[-1][1]:start].strip():
                merged[-1][1] = max(merged[-1][1], end)
            else:
                merged.append([start, end])
        return merged

    def excerpt(self, text, length=190):
        """Đoạn chữ quanh từ khóa đầu tiên, cắt ở ranh giới từ."""
        if len(text) <= length:
            return text
        spans = self.spans(text)
        start = max(0, spans[0][0] - length // 3) if spans else 0
        if start:
            start = text.find(' ', start) + 1
        end = len(text)
        if start + length < end:
            end = text.rfind(' ', start, start + length)
            end = end if end > start else start + length
        return f"{'… ' if start else ''}{text[start:end]}{' …' if end < len(text) else ''}"

    def highlight(self, text):
        """Bọc từ khóa trong <mark>. Mọi phần chữ đều được escape nên nội dung không chèn được mã."""
        parts, last = [], 0
        for start, end in self.spans(text):
            parts += [escape(text[last:start]), format_html('<mark>{}</mark>', text[start:end])]
            last = end
        return mark_safe(''.join([*parts, escape(text[last:])]))
