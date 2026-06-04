# quên mật khẩu

- Project: WebAppClient
- View liên quan: `Views/Auth/ForgotPassword.cshtml`
- Vai trò chính: Khách hàng

## Luồng chức năng
1. Khách hàng mở trang quên mật khẩu khi không nhớ thông tin đăng nhập.
2. View gọi `forgotpassword.js` để nhận email hoặc dữ liệu xác minh từ người dùng.
3. API kiểm tra tài khoản tương ứng và xử lý bước khôi phục mật khẩu theo cơ chế đang hỗ trợ.
4. Hệ thống phản hồi kết quả hoặc hướng dẫn tiếp theo ngay trên giao diện.
5. Người dùng sau đó quay lại đăng nhập bằng mật khẩu mới hoặc thông tin đã được cấp lại.

## Ghi chú
- Mô tả được tổng hợp từ màn hình view, script JS gắn với view và luồng điều hướng thực tế của hệ thống.
