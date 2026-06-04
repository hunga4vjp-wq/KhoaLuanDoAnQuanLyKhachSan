# quản lý hóa đơn

- Project: WebAppAdmin
- View liên quan: `Views/Invoice/Invoices.cshtml`
- Vai trò chính: Nhân viên kế toán hoặc quản trị

## Luồng chức năng
1. Người dùng truy cập danh sách hóa đơn đã tạo.
2. View gọi `invoices.js` để tải danh sách hóa đơn từ API theo trạng thái hoặc từ khóa tìm kiếm.
3. Hệ thống hiển thị bảng hóa đơn để người dùng tra cứu, xem chi tiết và theo dõi thanh toán.
4. Khi chọn một hóa đơn, giao diện có thể mở chi tiết thông qua `invoice-detail.js`.
5. Người dùng kiểm soát toàn bộ tiến trình lập hóa đơn và đối chiếu các khoản thu.

## Ghi chú
- Mô tả được tổng hợp từ màn hình view, script JS gắn với view và luồng điều hướng thực tế của hệ thống.
