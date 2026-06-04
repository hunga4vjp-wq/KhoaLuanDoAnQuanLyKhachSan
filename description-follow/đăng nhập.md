# đăng nhập

- Project: WebAppClient
- View liên quan: `Views/Auth/Login.cshtml`
- Vai trò chính: Khách hàng

## Luồng chức năng
1. Khách hàng mở trang đăng nhập của website.
2. View dùng `login.js` để kiểm tra dữ liệu và gửi yêu cầu xác thực lên API.
3. API kiểm tra tài khoản khách hàng và trả về token nếu thông tin hợp lệ.
4. Trình duyệt lưu phiên đăng nhập để dùng cho đặt phòng, lịch sử và đổi mật khẩu.
5. Nếu đăng nhập thành công, người dùng được chuyển về trang phù hợp hoặc tiếp tục luồng đang thực hiện.

## Ghi chú
- Mô tả được tổng hợp từ màn hình view, script JS gắn với view và luồng điều hướng thực tế của hệ thống.
