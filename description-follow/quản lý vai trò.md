# quản lý vai trò

- Project: WebAppAdmin
- View liên quan: `Views/Role/Roles.cshtml`
- Vai trò chính: Quản trị viên

## Luồng chức năng
1. Quản trị viên mở màn hình danh sách vai trò.
2. View gọi `roles.js`, `role-detail.js`, `role-create.js` và `role-privileges.js` để xử lý dữ liệu.
3. Hệ thống hiển thị các vai trò và quyền hạn tương ứng trong khu vực quản trị.
4. Người dùng tạo mới, cập nhật hoặc phân quyền cho từng vai trò theo nhu cầu bảo mật.
5. API lưu cấu hình quyền và giao diện cập nhật lại để phản ánh trạng thái mới.

## Ghi chú
- Mô tả được tổng hợp từ màn hình view, script JS gắn với view và luồng điều hướng thực tế của hệ thống.
