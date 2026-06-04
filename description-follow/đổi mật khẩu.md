# đổi mật khẩu

- Project: WebAppClient
- View liên quan: `Views/UserSystem/ChangePassword.cshtml`
- Vai trò chính: Khách hàng đã đăng nhập

## Luồng chức năng
1. Khách hàng vào trang đổi mật khẩu trong khu vực tài khoản.
2. View gọi `change-password.js` để kiểm tra dữ liệu nhập và gửi yêu cầu lên API.
3. API xác minh mật khẩu cũ rồi cập nhật mật khẩu mới nếu dữ liệu hợp lệ.
4. Hệ thống trả về thông báo thành công hoặc lỗi cụ thể cho người dùng.
5. Người dùng tiếp tục sử dụng tài khoản với mật khẩu mới đã thay đổi.

## Ghi chú
- Mô tả được tổng hợp từ màn hình view, script JS gắn với view và luồng điều hướng thực tế của hệ thống.
