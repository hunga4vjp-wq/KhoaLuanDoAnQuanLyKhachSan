# tạo cập nhật phòng

- Project: WebAppAdmin
- View liên quan: `Views/Room/CreateRoom.cshtml`
- Vai trò chính: Quản trị viên hoặc nhân viên

## Luồng chức năng
1. Người dùng mở form tạo mới hoặc cập nhật thông tin phòng.
2. View dùng `room-create.js` để tải loại phòng, trạng thái phòng và dữ liệu liên quan.
3. Người dùng nhập tên phòng, giá, mô tả, loại phòng và trạng thái sử dụng.
4. API tạo mới hoặc cập nhật bản ghi phòng trong cơ sở dữ liệu.
5. Kết quả được thông báo lại để người dùng quay về danh sách quản lý phòng.

## Ghi chú
- Mô tả được tổng hợp từ màn hình view, script JS gắn với view và luồng điều hướng thực tế của hệ thống.
