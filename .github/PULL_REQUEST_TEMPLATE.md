Jira: [<JIRA-KEY>](https://<domain>.atlassian.net/browse/<JIRA-KEY>)

## Đã làm
-
-

## Cách kiểm tra
1.

## Ảnh chụp (nếu có giao diện)

## Checklist
- [ ] Đã tạo, duyệt và commit file kế hoạch trong `docs/KeHoach/Sprint_<x>/`
- [ ] Base là nhánh chính của module (không phải main/develop)
- [ ] Đã pull nhánh chính về và không còn xung đột
- [ ] Migration mới, không sửa migration cũ đã merge
- [ ] `manage.py check`, `makemigrations --check --dry-run` và `manage.py test` pass
- [ ] Model đã đăng ký Admin, có `__str__`, `verbose_name` tiếng Việt
- [ ] Trường hiển thị cho người dùng hỗ trợ song ngữ VN/EN
- [ ] Không commit .env, db.sqlite3, media/, SECRET_KEY

## Lưu ý cho người review
<Chỗ cần soi kỹ, quyết định thiết kế đáng bàn.>
