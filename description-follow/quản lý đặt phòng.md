# quản lý đặt phòng

- Project: WebAppAdmin
- View liên quan: `Views/BookingRoom/BookingRoom.cshtml`
- Vai trò chính: Nhân viên lễ tân hoặc quản trị

## Luồng chức năng
1. Người dùng mở danh sách đặt phòng trong khu vực quản trị.
2. View gọi `booking-room.js` để lấy danh sách booking, trạng thái và thông tin khách hàng.
3. Hệ thống hiển thị bảng dữ liệu phục vụ tìm kiếm, lọc, xem chi tiết hoặc theo dõi tiến độ.
4. Nhân viên từ đây có thể chuyển sang tạo booking mới, cập nhật cọc hoặc xử lý các bước tiếp theo.
5. Mọi thay đổi trạng thái được phản hồi lại giao diện sau khi API xử lý xong.

## Ghi chú
- Mô tả được tổng hợp từ màn hình view, script JS gắn với view và luồng điều hướng thực tế của hệ thống.
