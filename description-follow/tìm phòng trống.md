# tìm phòng trống

- Project: WebAppClient
- View liên quan: `Views/BookingRoom/AvailableRooms.cshtml`
- Vai trò chính: Khách vãng lai hoặc khách hàng

## Luồng chức năng
1. Khách nhập ngày nhận phòng, ngày trả phòng và loại phòng từ form tìm kiếm nhanh.
2. Sau khi gửi, hệ thống chuyển đến trang kết quả phòng trống.
3. View dùng `available-rooms.js` để gọi API kiểm tra số lượng phòng còn trống theo điều kiện đã chọn.
4. Danh sách kết quả được hiển thị, kèm số lượng tìm thấy, loại phòng và sắp xếp theo giá.
5. Người dùng chọn phòng phù hợp để chuyển sang bước tạo đặt phòng trực tuyến.

## Ghi chú
- Mô tả được tổng hợp từ màn hình view, script JS gắn với view và luồng điều hướng thực tế của hệ thống.
