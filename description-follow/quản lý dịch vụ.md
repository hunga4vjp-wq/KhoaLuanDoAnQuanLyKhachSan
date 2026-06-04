# quản lý dịch vụ

- Project: WebAppAdmin
- View liên quan: `Views/Other/Services.cshtml`
- Vai trò chính: Quản trị viên hoặc nhân viên

## Luồng chức năng
1. Người dùng vào màn hình danh sách dịch vụ của khách sạn.
2. View gọi `services.js`, `service-detail.js` và các script liên quan để tải dữ liệu dịch vụ.
3. Hệ thống hiển thị thông tin dịch vụ, giá, loại dịch vụ và trạng thái sử dụng.
4. Người dùng tra cứu, xem chi tiết hoặc thực hiện các thao tác chỉnh sửa hay xóa theo quyền.
5. Giao diện cập nhật lại danh sách sau khi API xác nhận thao tác hoàn tất.

## Ghi chú
- Mô tả được tổng hợp từ màn hình view, script JS gắn với view và luồng điều hướng thực tế của hệ thống.
