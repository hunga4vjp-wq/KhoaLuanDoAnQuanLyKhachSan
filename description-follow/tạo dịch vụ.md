# tạo dịch vụ

- Project: WebAppAdmin
- View liên quan: `Views/Other/CreateService.cshtml`
- Vai trò chính: Quản trị viên hoặc nhân viên

## Luồng chức năng
1. Người dùng mở form tạo dịch vụ mới.
2. View dùng `service-create.js` để tải loại dịch vụ và kiểm tra dữ liệu đầu vào.
3. Người dùng nhập tên dịch vụ, mô tả, giá và loại dịch vụ tương ứng.
4. API tạo bản ghi dịch vụ mới trong hệ thống.
5. Sau khi thành công, dịch vụ có thể được sử dụng khi lập hóa đơn hoặc phục vụ khách.

## Ghi chú
- Mô tả được tổng hợp từ màn hình view, script JS gắn với view và luồng điều hướng thực tế của hệ thống.
