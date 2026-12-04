# Kế hoạch triển khai (Implementation Plans)

## Quy tắc bắt buộc (Không có ngoại lệ)
1. **Mọi task trước khi code đều bắt buộc phải tạo file kế hoạch** tại:
   `docs/KeHoach/Sprint_<x>/<JIRA-KEY>_<mô-tả>.md`
   *(Ví dụ: `docs/KeHoach/Sprint_1/BL-12_category-model.md`)*
2. Trình bày kế hoạch cho người phụ trách / reviewer duyệt **trước khi bắt đầu sửa code**.
3. **Bắt buộc commit và push file kế hoạch này lên cùng với code trong Pull Request.**

---

## Mẫu file kế hoạch chuẩn

```markdown
# <JIRA-KEY>: <Tên task ngắn gọn>

- **Thẻ Jira:** <JIRA-KEY> (gắn link Jira nếu có)
- **Sprint:** Sprint_<x>
- **Nhánh chính:** `feature/<module>`
- **Nhánh con:** `<module>-<JIRA-KEY>-<mô-tả>`
- **Người thực hiện:** <Tên>

## 1. Mục tiêu
<Mô tả ngắn gọn task này giải quyết yêu cầu gì theo đặc tả/SDS.>

## 2. Phạm vi & File dự kiến thay đổi
- App: `apps/<app_name>/`
- Files tạo mới / chỉnh sửa:
  - `apps/<app_name>/models.py`
  - `apps/<app_name>/admin.py`
  - ...

## 3. Các bước thực hiện
1. ...
2. ...
3. ...

## 4. Lưu ý kỹ thuật (Migration / Env / Phụ thuộc)
- Có tạo migration mới không? Có phụ thuộc model từ app khác không?
- Có thêm biến môi trường vào `.env.example` không?

## 5. Cách kiểm tra (Verification)
- [ ] `python manage.py check`
- [ ] `python manage.py makemigrations --check --dry-run`
- [ ] `python manage.py test`
- [ ] Kiểm tra thủ công luồng chính (Admin / UI / API)
```
