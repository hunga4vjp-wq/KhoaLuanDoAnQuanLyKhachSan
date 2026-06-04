# đổi mật khẩu quản trị

- Project: WebAppAdmin
- View liên quan: `Views/UserSystem/ChangePassword.cshtml`
- Vai trò chính: Quản trị viên hoặc nhân viên

## Luồng chức năng
1. Người dùng mở trang đổi mật khẩu trong khu vực quản trị.
2. Người dùng nhập mật khẩu cũ, mật khẩu mới và xác nhận mật khẩu mới.
3. View gửi dữ liệu đến API để kiểm tra tính hợp lệ của mật khẩu hiện tại.
4. Nếu đúng, hệ thống cập nhật mật khẩu mới cho tài khoản đang đăng nhập.
5. Giao diện hiển thị thông báo thành công hoặc lỗi để người dùng xử lý tiếp.

## Ghi chú
- Mô tả được tổng hợp từ màn hình view, script JS gắn với view và luồng điều hướng thực tế của hệ thống.
