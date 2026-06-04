# tạo hóa đơn

- Project: WebAppAdmin
- View liên quan: `Views/Invoice/CreateInvoice.cshtml`
- Vai trò chính: Nhân viên lễ tân hoặc kế toán

## Luồng chức năng
1. Nhân viên mở màn hình tạo hóa đơn từ thông tin đặt phòng hoặc lưu trú.
2. View dùng `create-invoice.js` và `calculate-invoice.js` để lấy dữ liệu dịch vụ, phòng và tính tiền.
3. Người dùng chọn booking, dịch vụ phát sinh, số lượng và xác nhận các khoản thanh toán.
4. API tạo hóa đơn mới, lưu chi tiết hóa đơn và tổng tiền vào hệ thống.
5. Giao diện thông báo kết quả và cho phép điều hướng sang danh sách hoặc chi tiết hóa đơn.

## Ghi chú
- Mô tả được tổng hợp từ màn hình view, script JS gắn với view và luồng điều hướng thực tế của hệ thống.
