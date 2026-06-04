# tổng quan hệ thống

- Project: Tổng hợp
- View liên quan: `WebAppAdmin + WebAppClient`
- Vai trò chính: Quản trị viên, nhân viên và khách hàng

## Luồng chức năng
1. Phía khách hàng dùng WebAppClient để xem thông tin, tìm phòng, đặt phòng, thanh toán và chat.
2. Phía quản trị dùng WebAppAdmin để quản lý phòng, booking, khách hàng, hóa đơn, thanh toán và nhân sự.
3. Hai website cùng trao đổi dữ liệu với API trung tâm để đọc và ghi nghiệp vụ.
4. Database lưu toàn bộ dữ liệu cốt lõi như tài khoản, phòng, booking, hóa đơn, thanh toán và chat.
5. SignalR hỗ trợ đồng bộ realtime cho luồng chat giữa khách hàng và lễ tân.

## Ghi chú
- Mô tả được tổng hợp từ màn hình view, script JS gắn với view và luồng điều hướng thực tế của hệ thống.
