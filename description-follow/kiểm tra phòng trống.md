# kiểm tra phòng trống

- Project: WebAppAdmin
- View liên quan: `Views/BookingRoom/CheckAvailableRoom.cshtml`
- Vai trò chính: Nhân viên lễ tân

## Luồng chức năng
1. Nhân viên nhập ngày nhận phòng, ngày trả phòng và điều kiện tìm kiếm.
2. View gọi `check-available-room.js` để gửi yêu cầu kiểm tra phòng trống lên API.
3. API đối chiếu lịch đặt phòng hiện có với khoảng thời gian yêu cầu.
4. Hệ thống trả về danh sách phòng còn trống và các thông tin liên quan để lựa chọn.
5. Nhân viên dùng kết quả này làm đầu vào cho bước tạo đặt phòng tại quầy.

## Ghi chú
- Mô tả được tổng hợp từ màn hình view, script JS gắn với view và luồng điều hướng thực tế của hệ thống.
