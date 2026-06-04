# tạo khách hàng

- Project: WebAppAdmin
- View liên quan: `Views/Customer/CreateCustomer.cshtml`
- Vai trò chính: Nhân viên lễ tân

## Luồng chức năng
1. Nhân viên mở form tạo khách hàng mới trong hệ thống.
2. View dùng `customer-create.js` để kiểm tra dữ liệu như họ tên, email, số điện thoại và loại khách.
3. Sau khi gửi, API tạo hồ sơ khách hàng mới trong cơ sở dữ liệu.
4. Nếu dữ liệu hợp lệ, hệ thống trả về thông báo thành công và có thể dùng khách hàng này cho booking.
5. Nhân viên tiếp tục điều hướng sang tạo booking hoặc quay về danh sách khách hàng.

## Ghi chú
- Mô tả được tổng hợp từ màn hình view, script JS gắn với view và luồng điều hướng thực tế của hệ thống.
