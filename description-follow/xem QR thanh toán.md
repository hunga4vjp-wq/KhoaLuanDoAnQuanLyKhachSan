# xem QR thanh toán

- Project: WebAppAdmin
- View liên quan: `Views/Payment/PaymentQr.cshtml`
- Vai trò chính: Nhân viên lễ tân hoặc kế toán

## Luồng chức năng
1. Người dùng mở màn hình xem mã QR thanh toán.
2. View gọi `payment-qr.js` để lấy thông tin tài khoản nhận tiền và nội dung chuyển khoản.
3. Hệ thống sinh hoặc hiển thị mã QR để khách hàng quét thanh toán nhanh.
4. Nhân viên dùng màn hình này để hướng dẫn khách hoàn tất giao dịch.
5. Sau khi thanh toán, dữ liệu có thể được đối chiếu lại trong phần quản lý thanh toán.

## Ghi chú
- Mô tả được tổng hợp từ màn hình view, script JS gắn với view và luồng điều hướng thực tế của hệ thống.
