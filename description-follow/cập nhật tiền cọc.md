# cập nhật tiền cọc

- Project: WebAppAdmin
- View liên quan: `Views/BookingRoom/Deposit.cshtml`
- Vai trò chính: Nhân viên lễ tân

## Luồng chức năng
1. Nhân viên mở màn hình cập nhật tiền cọc cho một booking đã tồn tại.
2. View gọi `deposit.js` để lấy thông tin booking và số tiền cọc hiện tại.
3. Người dùng nhập hoặc chỉnh sửa số tiền cọc, ghi chú và xác nhận cập nhật.
4. API lưu lại khoản cọc mới vào booking hoặc lịch sử thanh toán liên quan.
5. Giao diện cập nhật trạng thái để nhân viên biết booking đã được xử lý cọc.

## Ghi chú
- Mô tả được tổng hợp từ màn hình view, script JS gắn với view và luồng điều hướng thực tế của hệ thống.
