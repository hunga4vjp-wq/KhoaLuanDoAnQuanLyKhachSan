# tạo đặt phòng tại quầy

- Project: WebAppAdmin
- View liên quan: `Views/BookingRoom/CreateBookingRoom.cshtml`
- Vai trò chính: Nhân viên lễ tân

## Luồng chức năng
1. Nhân viên mở form tạo đặt phòng trực tiếp tại quầy.
2. View dùng `create-booking-room.js` để lấy phòng trống, khách hàng và dữ liệu hỗ trợ.
3. Người dùng chọn khách, phòng, thời gian lưu trú, số lượng khách và các thông tin đặt cọc nếu có.
4. API lưu booking mới và gắn với khách hàng, phòng và thời gian nhận trả phòng.
5. Hệ thống trả về kết quả để nhân viên tiếp tục thu cọc hoặc lập hóa đơn khi cần.

## Ghi chú
- Mô tả được tổng hợp từ màn hình view, script JS gắn với view và luồng điều hướng thực tế của hệ thống.
