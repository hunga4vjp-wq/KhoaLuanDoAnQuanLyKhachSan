# quản lý người dùng hệ thống

- Project: WebAppAdmin
- View liên quan: `Views/UserSystem/UserSystem.cshtml`
- Vai trò chính: Quản trị viên

## Luồng chức năng
1. Quản trị viên mở màn hình quản lý người dùng hệ thống.
2. View gọi `user-system.js` để tải danh sách tài khoản và thông tin liên quan.
3. Hệ thống hiển thị danh sách người dùng để theo dõi, tra cứu hoặc kiểm soát quyền sử dụng.
4. Người quản trị xem chi tiết từng tài khoản và thực hiện các thao tác hỗ trợ quản trị nếu được cấp quyền.
5. Kết quả thao tác được phản hồi trực tiếp trên giao diện bằng thông báo trạng thái.

## Ghi chú
- Mô tả được tổng hợp từ màn hình view, script JS gắn với view và luồng điều hướng thực tế của hệ thống.
