# đăng nhập hệ thống

- Project: WebAppAdmin
- View liên quan: `Views/Auth/Login.cshtml`
- Vai trò chính: Quản trị viên hoặc nhân viên

## Luồng chức năng
1. Người dùng mở màn hình đăng nhập quản trị để nhập tài khoản và mật khẩu.
2. View nạp script `login.js`, kiểm tra dữ liệu đầu vào và gửi yêu cầu đăng nhập đến API.
3. API xác thực thông tin, kiểm tra quyền truy cập và trạng thái kích hoạt của tài khoản.
4. Nếu hợp lệ, hệ thống lưu token hoặc phiên đăng nhập cho khu vực quản trị.
5. Trình duyệt chuyển người dùng đến dashboard; nếu sai thông tin thì hiển thị thông báo lỗi.

## Ghi chú
- Mô tả được tổng hợp từ màn hình view, script JS gắn với view và luồng điều hướng thực tế của hệ thống.
