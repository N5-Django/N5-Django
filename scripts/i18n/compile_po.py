"""Biên dịch file dịch .po thành .mo bằng Python thuần, dành cho máy không cài GNU gettext.

Cách dùng: python scripts/i18n/compile_po.py apps/products/locale/en/LC_MESSAGES/django.po
Chỉ hỗ trợ những gì dự án dùng: msgid, msgid_plural, msgstr, msgstr[n]; bỏ qua mục "fuzzy" và mục chưa dịch.
"""

import ast
import re
import struct
import sys
from pathlib import Path

LINE = re.compile(r'(msgid_plural|msgid|msgstr)(?:\[(\d+)\])?\s+(".*")$')


def read_po(path):
    """Đọc .po → {msgid: msgstr}; dạng số nhiều nối bằng ký tự NUL đúng như định dạng .mo."""
    messages = {}
    for block in re.split(r'\n\s*\n', path.read_text(encoding='utf-8')):
        fields, current, fuzzy = {}, None, False
        for line in map(str.strip, block.splitlines()):
            if line.startswith('#'):
                fuzzy = fuzzy or (line.startswith('#,') and 'fuzzy' in line)
                continue
            match = LINE.match(line)
            if match:
                current = (match[1], int(match[2] or 0))
                fields[current] = ast.literal_eval(match[3])
            elif line and current:
                fields[current] += ast.literal_eval(line)
        forms = [text for (kind, _), text in sorted(fields.items()) if kind == 'msgstr']
        if fuzzy or not forms or not all(forms):
            continue
        key = fields[('msgid', 0)]
        if ('msgid_plural', 0) in fields:
            key += '\0' + fields[('msgid_plural', 0)]
        if key in messages:
            raise SystemExit(f'Chuỗi bị lặp trong {path}: {key!r}')
        messages[key] = '\0'.join(forms)
    return messages


def write_mo(messages, path):
    """Ghi .mo: đầu file, bảng vị trí chuỗi gốc, bảng vị trí bản dịch, rồi tới nội dung (chuỗi gốc xếp theo byte)."""
    pairs = sorted((key.encode(), text.encode()) for key, text in messages.items())
    offset = 28 + 16 * len(pairs)
    tables, body = [], b''
    for column in (0, 1):
        for pair in pairs:
            tables += [len(pair[column]), offset + len(body)]
            body += pair[column] + b'\0'
    header = struct.pack('<7I', 0x950412DE, 0, len(pairs), 28, 28 + 8 * len(pairs), 0, offset)
    path.write_bytes(header + struct.pack(f'<{len(tables)}I', *tables) + body)


if __name__ == '__main__':
    for name in sys.argv[1:] or sys.exit(__doc__):
        source = Path(name)
        catalog = read_po(source)
        write_mo(catalog, source.with_suffix('.mo'))
        print(f'{source.with_suffix(".mo")}: {len(catalog) - ("" in catalog)} chuỗi')
