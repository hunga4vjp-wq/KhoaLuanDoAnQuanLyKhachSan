# thanh toán đặt phòng

- Project: WebAppClient
- View liên quan: `Views/Payment/Checkout.cshtml`
- Vai trò chính: Khách hàng

## Luồng chức năng
1. Khách mở màn hình thanh toán sau khi tạo booking.
2. View gọi `payment-checkout.js` để tải thông tin booking, số tiền cần thanh toán và dữ liệu QR hoặc phương thức trả tiền.
3. Người dùng kiểm tra lại khoản tiền, nội dung booking và tiến hành thanh toán.
4. API ghi nhận thông tin thanh toán hoặc đối soát trạng thái thanh toán cho booking.
5. Sau khi hoàn tất, hệ thống phản hồi kết quả để khách tiếp tục theo dõi lịch sử đặt phòng.

## Ghi chú
- Mô tả được tổng hợp từ màn hình view, script JS gắn với view và luồng điều hướng thực tế của hệ thống.
