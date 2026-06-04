# tạo đặt phòng trực tuyến

- Project: WebAppClient
- View liên quan: `Views/BookingRoom/CreateBooking.cshtml`
- Vai trò chính: Khách hàng

## Luồng chức năng
1. Khách chọn một phòng trống và mở màn hình tạo đặt phòng.
2. View dùng `booking-room.js` để tải thông tin phòng, giá, ngày ở và biểu mẫu đặt phòng.
3. Nếu chưa đăng nhập, người dùng được yêu cầu đăng nhập hoặc khai báo thông tin cần thiết theo luồng hỗ trợ.
4. Khách xác nhận thông tin lưu trú, số khách, liên hệ và gửi booking lên API.
5. Hệ thống tạo booking mới và chuyển khách sang bước thanh toán nếu cần đặt cọc hoặc trả trước.

## Ghi chú
- Mô tả được tổng hợp từ màn hình view, script JS gắn với view và luồng điều hướng thực tế của hệ thống.
