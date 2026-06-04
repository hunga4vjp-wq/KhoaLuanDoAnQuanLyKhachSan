# trao đổi chat realtime với lễ tân

- Project: WebAppClient
- View liên quan: `Views/Shared/_Layout.cshtml`
- Vai trò chính: Khách vãng lai hoặc khách hàng

## Luồng chức năng
1. Người dùng mở widget chat nằm trên layout chung của website khách hàng.
2. Script `chat.js` kết nối SignalR, tạo hội thoại guest hoặc hội thoại theo tài khoản đăng nhập.
3. Nếu là khách vãng lai, người dùng điền tên, email và số điện thoại trước khi bắt đầu chat.
4. Tin nhắn được gửi realtime đến phía quản trị; phản hồi từ lễ tân cũng hiển thị ngay trên widget.
5. Khách có thể tiếp tục trao đổi trong cùng hội thoại mà không cần tải lại trang.

## Ghi chú
- Mô tả được tổng hợp từ màn hình view, script JS gắn với view và luồng điều hướng thực tế của hệ thống.
