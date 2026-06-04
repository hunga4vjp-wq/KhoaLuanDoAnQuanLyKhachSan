# quản lý khách hàng

- Project: WebAppAdmin
- View liên quan: `Views/Customer/Customers.cshtml`
- Vai trò chính: Nhân viên lễ tân hoặc quản trị

## Luồng chức năng
1. Người dùng truy cập danh sách khách hàng.
2. View gọi `customers.js`, `customer-detail.js` và các script liên quan để tải dữ liệu từ API.
3. Hệ thống hiển thị thông tin khách hàng, liên hệ, lịch sử hoặc trạng thái cần thiết.
4. Người dùng tra cứu, xem chi tiết hoặc thực hiện các thao tác quản trị được phân quyền.
5. Kết quả thao tác như xóa hoặc cập nhật sẽ phản ánh lại trực tiếp trên bảng dữ liệu.

## Ghi chú
- Mô tả được tổng hợp từ màn hình view, script JS gắn với view và luồng điều hướng thực tế của hệ thống.
