# xem danh sách phòng

- Project: WebAppClient
- View liên quan: `Views/Room/Rooms.cshtml`
- Vai trò chính: Khách vãng lai hoặc khách hàng

## Luồng chức năng
1. Người dùng vào màn hình danh sách phòng.
2. View gọi `rooms.js` để tải danh sách phòng, loại phòng và thông tin giá từ API.
3. Hệ thống hiển thị các phòng để khách duyệt, lọc và so sánh nhanh.
4. Người dùng chọn một phòng cụ thể để đi sâu vào màn hình chi tiết phòng.
5. Trang này là bước trung gian trước khi khách quyết định đặt phòng.

## Ghi chú
- Mô tả được tổng hợp từ màn hình view, script JS gắn với view và luồng điều hướng thực tế của hệ thống.
