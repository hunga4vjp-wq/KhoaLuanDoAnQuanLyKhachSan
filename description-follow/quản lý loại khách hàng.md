# quản lý loại khách hàng

- Project: WebAppAdmin
- View liên quan: `Views/Customer/CustomerTypes.cshtml`
- Vai trò chính: Quản trị viên hoặc nhân viên

## Luồng chức năng
1. Người dùng vào màn hình quản lý loại khách hàng.
2. View gọi `customer-types.js`, `customer-types-detail.js` và `customer-type-update.js` để tải và chỉnh sửa dữ liệu.
3. Hệ thống hiển thị danh sách các loại khách cùng thuộc tính áp dụng trong nghiệp vụ.
4. Người dùng thêm mới, xem chi tiết hoặc cập nhật thông tin loại khách hàng.
5. API lưu thay đổi và giao diện cập nhật lại danh sách ngay sau khi thao tác xong.

## Ghi chú
- Mô tả được tổng hợp từ màn hình view, script JS gắn với view và luồng điều hướng thực tế của hệ thống.
