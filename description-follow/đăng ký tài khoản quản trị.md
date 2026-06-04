# đăng ký tài khoản quản trị

- Project: WebAppAdmin
- View liên quan: `Views/Auth/Register.cshtml`
- Vai trò chính: Nhân viên đăng ký tài khoản quản trị

## Luồng chức năng
1. Người dùng mở màn hình đăng ký và nhập thông tin tài khoản quản trị mới.
2. View gọi `register.js` để kiểm tra định dạng dữ liệu trước khi gửi lên API.
3. API tạo tài khoản mới với trạng thái chờ duyệt, chưa cho phép đăng nhập ngay.
4. Hệ thống trả về thông báo yêu cầu chờ quản trị viên cấp cao kích hoạt tài khoản.
5. Người dùng quay lại màn hình đăng nhập và chỉ đăng nhập được sau khi được duyệt.

## Ghi chú
- Mô tả được tổng hợp từ màn hình view, script JS gắn với view và luồng điều hướng thực tế của hệ thống.
