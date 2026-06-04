# quản lý trạng thái phòng

- Project: WebAppAdmin
- View liên quan: `Views/Room/RoomStatuses.cshtml`
- Vai trò chính: Quản trị viên

## Luồng chức năng
1. Quản trị viên vào màn hình quản lý trạng thái phòng.
2. View gọi `room-statuses.js` và `room-status-update.js` để tải danh sách trạng thái hiện có.
3. Hệ thống hiển thị các trạng thái như trống, đã đặt, bảo trì hoặc đang sử dụng.
4. Người dùng chỉnh sửa hoặc cập nhật các trạng thái phục vụ quản trị nghiệp vụ.
5. API lưu thay đổi và danh sách trạng thái được đồng bộ lại trên giao diện.

## Ghi chú
- Mô tả được tổng hợp từ màn hình view, script JS gắn với view và luồng điều hướng thực tế của hệ thống.
