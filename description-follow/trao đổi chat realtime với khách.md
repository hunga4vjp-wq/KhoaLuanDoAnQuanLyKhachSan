# trao đổi chat realtime với khách

- Project: WebAppAdmin
- View liên quan: `Views/Shared/_Layout.cshtml`
- Vai trò chính: Lễ tân hoặc quản trị

## Luồng chức năng
1. Nhân viên đăng nhập khu vực quản trị và theo dõi khu vực chat trên layout chung.
2. Script `messenger-widget.js` tải danh sách hội thoại, số tin nhắn chưa đọc và kết nối SignalR.
3. Khi khách gửi tin nhắn, danh sách hội thoại và badge được cập nhật realtime.
4. Nhân viên chọn đúng hội thoại, xem lịch sử tin nhắn và gửi phản hồi trực tiếp.
5. Tin nhắn trả lời được đẩy realtime về phía khách hàng mà không cần tải lại trang.

## Ghi chú
- Mô tả được tổng hợp từ màn hình view, script JS gắn với view và luồng điều hướng thực tế của hệ thống.
