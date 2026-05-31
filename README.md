# DoAnWebQuanLyKhachSan

Hệ thống quản lý khách sạn viết bằng `.NET 8`, tách thành nhiều project cho API, nghiệp vụ, dữ liệu và 2 web app riêng cho admin và client.

## Công nghệ chính

- `.NET 8`
- `ASP.NET Core Web API`
- `ASP.NET Core MVC`
- `Entity Framework Core`
- `SQL Server`
- `ASP.NET Core Identity` sử dụng để login
- `JWT Authentication` xác thực người dùng
- `SignalR` realtime
- `Swagger` giao diện để chạy api

## Cấu trúc solution

Solution: [DoAnWebQuanLyKhachSan.sln](/d:/DoAnWebQuanLyKhachSan/DoAnWebQuanLyKhachSan.sln)

- `DoAnWebQuanLyKhachSan.API`: API admin, client, auth, SignalR hub
- `DoAnWebQuanLyKhachSan.Service`: service nghiệp vụ, DTO, AutoMapper profile
- `DoAnWebQuanLyKhachSan.Data`: entity, `DbContext`, migration, seed
- `DoAnWebQuanLyKhachSan.Utils.Repository`: repository, transaction helper
- `DoAnWebQuanLyKhachSan.Utils.Service`: base service, paging, filter
- `DoAnWebQuanLyKhachSan.Common`: helper dùng chung
- `DoAnWebQuanLyKhachSan.WebAppAdmin`: giao diện quản trị
- `DoAnWebQuanLyKhachSan.WebAppClient`: giao diện client
- `DoAnWebQuanLyKhachSan.Model`: model phụ trợ của solution

## Kiến trúc tổng quát

```text
WebAppAdmin / WebAppClient
            |
            v
           API
            |
            v
         Service
            |
            v
     Utils.Service
            |
            v
   Utils.Repository
            |
            v
           Data
            |
            v
        SQL Server
```

## Các module chính đang có

### Admin API

Thư mục: [DoAnWebQuanLyKhachSan.API/Controllers/Admin](/d:/DoAnWebQuanLyKhachSan/DoAnWebQuanLyKhachSan.API/Controllers/Admin)

- `DashboardController`
- `BookingRoomController`
- `InvoiceController`
- `PaymentController`
- `RoomController`
- `OtherController`
- `CustomerController`
- `ReviewController`
- `EmployeeController`
- `RoleController`
- `MessageController`
- `UserSystemController`

### Client API

Thư mục: [DoAnWebQuanLyKhachSan.API/Controllers/Client](/d:/DoAnWebQuanLyKhachSan/DoAnWebQuanLyKhachSan.API/Controllers/Client)

- `BookingController`
- `BookingHistoryController`
- `PaymentController`
- `ReviewController`
- `RoomController`

### WebAppAdmin hiện có

Thư mục: [DoAnWebQuanLyKhachSan.WebAppAdmin/Views](/d:/DoAnWebQuanLyKhachSan/DoAnWebQuanLyKhachSan.WebAppAdmin/Views)

- Đăng nhập / đăng ký
- Dashboard
- Đặt phòng, phòng trống, tiền cọc
- Hóa đơn
- Thanh toán, QR thanh toán
- Phòng, loại phòng, trạng thái phòng
- Dịch vụ, loại dịch vụ
- Khách hàng
- Loại khách hàng
- Review khách hàng
- Nhân viên
- Vai trò
- Tư vấn / tin nhắn
- Đổi mật khẩu

## Những phần admin đã được dựng gần đây

### Khách hàng

- Danh sách khách hàng ở navbar đã nối API và có:
  - tìm kiếm, lọc, phân trang
  - modal `Detail` có nút `Save`
  - modal cập nhật loại khách hàng
  - modal xóa
- Trang tạo riêng:
  - [Views/Customer/CreateCustomer.cshtml](/d:/DoAnWebQuanLyKhachSan/DoAnWebQuanLyKhachSan.WebAppAdmin/Views/Customer/CreateCustomer.cshtml)
- JS tách riêng trong:
  - [wwwroot/custom/customer](/d:/DoAnWebQuanLyKhachSan/DoAnWebQuanLyKhachSan.WebAppAdmin/wwwroot/custom/customer)

### Review khách hàng

- Trang:
  - [Views/Review/Reviews.cshtml](/d:/DoAnWebQuanLyKhachSan/DoAnWebQuanLyKhachSan.WebAppAdmin/Views/Review/Reviews.cshtml)
- Layout dạng 2 cột:
  - trái: danh sách khách hàng
  - phải: lịch sử review

### Nhân viên

- Trang danh sách:
  - [Views/Employee/Employees.cshtml](/d:/DoAnWebQuanLyKhachSan/DoAnWebQuanLyKhachSan.WebAppAdmin/Views/Employee/Employees.cshtml)
- Trang tạo riêng:
  - [Views/Employee/CreateEmployee.cshtml](/d:/DoAnWebQuanLyKhachSan/DoAnWebQuanLyKhachSan.WebAppAdmin/Views/Employee/CreateEmployee.cshtml)
- Chức năng:
  - list, filter, phân trang
  - modal chi tiết để cập nhật
  - modal xóa
  - gọi lookup role từ API

### Vai trò

- Trang:
  - [Views/Role/Roles.cshtml](/d:/DoAnWebQuanLyKhachSan/DoAnWebQuanLyKhachSan.WebAppAdmin/Views/Role/Roles.cshtml)
- Chức năng:
  - danh sách role
  - modal tạo
  - modal cập nhật
  - modal phân quyền qua `PUT /api/admin/role/{id}/saveroles`
  - modal xóa

### Tư vấn / tin nhắn

- Trang:
  - [Views/Message/Messages.cshtml](/d:/DoAnWebQuanLyKhachSan/DoAnWebQuanLyKhachSan.WebAppAdmin/Views/Message/Messages.cshtml)
- Bố cục:
  - trái: danh sách hội thoại
  - phải: khung chat
- Có:
  - sort theo `createDate`
  - phân biệt `seen`
  - gọi API cập nhật trạng thái đã xem
  - hỗ trợ đính kèm hình ảnh ở mức UI

## Module dữ liệu mới

### Bảng `Messages`

Entity:
- [Data/Entities/Message.cs](/d:/DoAnWebQuanLyKhachSan/DoAnWebQuanLyKhachSan.Data/Entities/Message.cs)

Các cột hiện có:
- `id int identity`
- `customerName`
- `userid`
- `createDate`
- `content`
- `seen bit not null`

API admin:
- [API/Controllers/Admin/MessageController.cs](/d:/DoAnWebQuanLyKhachSan/DoAnWebQuanLyKhachSan.API/Controllers/Admin/MessageController.cs)

Service:
- [Service/MessageService.cs](/d:/DoAnWebQuanLyKhachSan/DoAnWebQuanLyKhachSan.Service/MessageService.cs)

Migrations liên quan:
- [20260523134500_AddMessageTable.cs](/d:/DoAnWebQuanLyKhachSan/DoAnWebQuanLyKhachSan.Data/Migrations/20260523134500_AddMessageTable.cs)
- [20260523152000_AddSeenToMessage.cs](/d:/DoAnWebQuanLyKhachSan/DoAnWebQuanLyKhachSan.Data/Migrations/20260523152000_AddSeenToMessage.cs)

Seed SQL:
- [Seed/seed-messages.sql](/d:/DoAnWebQuanLyKhachSan/DoAnWebQuanLyKhachSan.Data/Seed/seed-messages.sql)
- [Seed/seed-reviews.sql](/d:/DoAnWebQuanLyKhachSan/DoAnWebQuanLyKhachSan.Data/Seed/seed-reviews.sql)

## Seed và khởi tạo dữ liệu

File khởi tạo chính:
- [DbInitializer.cs](/d:/DoAnWebQuanLyKhachSan/DoAnWebQuanLyKhachSan.Data/DbInitializer.cs)

Seed được gọi trong:
- [Startup.cs](/d:/DoAnWebQuanLyKhachSan/DoAnWebQuanLyKhachSan.API/Startup.cs)

Repo hiện có 2 kiểu seed:

- seed C# trong `DbInitializer`
- seed SQL bổ sung cho một số dữ liệu test như `Messages`, `Reviews`

## Cấu hình quan trọng

### API

File:
- [DoAnWebQuanLyKhachSan.API/appsettings.json](/d:/DoAnWebQuanLyKhachSan/DoAnWebQuanLyKhachSan.API/appsettings.json)
- [DoAnWebQuanLyKhachSan.API/appsettings.Development.json](/d:/DoAnWebQuanLyKhachSan/DoAnWebQuanLyKhachSan.API/appsettings.Development.json)

Cần chú ý:
- `ConnectionStrings`
- `Audience` cho JWT
- `EmailConfiguration`

### WebAppAdmin

File:
- [DoAnWebQuanLyKhachSan.WebAppAdmin/appsettings.json](/d:/DoAnWebQuanLyKhachSan/DoAnWebQuanLyKhachSan.WebAppAdmin/appsettings.json)

JS nền dùng chung:
- [wwwroot/custom/api-admin.js](/d:/DoAnWebQuanLyKhachSan/DoAnWebQuanLyKhachSan.WebAppAdmin/wwwroot/custom/api-admin.js)
- [wwwroot/custom/layout/navbar-privileges.js](/d:/DoAnWebQuanLyKhachSan/DoAnWebQuanLyKhachSan.WebAppAdmin/wwwroot/custom/layout/navbar-privileges.js)

## Chạy dự án

### Yêu cầu

- `Visual Studio 2022` hoặc `dotnet SDK 8`
- `SQL Server`
- database `HotelManagement`

### Chạy API

```powershell
dotnet restore
dotnet run --project .\DoAnWebQuanLyKhachSan.API\DoAnWebQuanLyKhachSan.API.csproj
```

Theo [launchSettings.json](/d:/DoAnWebQuanLyKhachSan/DoAnWebQuanLyKhachSan.API/Properties/launchSettings.json):

- `http://localhost:5010`
- `https://localhost:7003`

Swagger:

- `http://localhost:5010/swagger`
- `https://localhost:7003/swagger`

### Chạy WebAppAdmin

```powershell
dotnet run --project .\DoAnWebQuanLyKhachSan.WebAppAdmin\DoAnWebQuanLyKhachSan.WebAppAdmin.csproj
```

## Migration

Migration nằm trong:
- [DoAnWebQuanLyKhachSan.Data/Migrations](/d:/DoAnWebQuanLyKhachSan/DoAnWebQuanLyKhachSan.Data/Migrations)

Lệnh thường dùng:

```powershell
dotnet ef database update --project .\DoAnWebQuanLyKhachSan.Data\DoAnWebQuanLyKhachSan.Data.csproj --startup-project .\DoAnWebQuanLyKhachSan.API\DoAnWebQuanLyKhachSan.API.csproj
```

Lưu ý:

- trong môi trường làm việc này, `dotnet ef` có lúc lỗi restore/build sớm
- một số migration gần đây đã được tạo thủ công theo format của repo rồi apply trực tiếp vào SQL Server

## Postman

Thư mục:
- [postman](/d:/DoAnWebQuanLyKhachSan/postman)

Collection hiện có:
- [AdminControllers.postman_collection.json](/d:/DoAnWebQuanLyKhachSan/postman/AdminControllers.postman_collection.json)
- [RoomStatusController.postman_collection.json](/d:/DoAnWebQuanLyKhachSan/postman/RoomStatusController.postman_collection.json)
- [RoomTypeController.postman_collection.json](/d:/DoAnWebQuanLyKhachSan/postman/RoomTypeController.postman_collection.json)

## Lưu ý kỹ thuật hiện tại

- repo vẫn đang chứa trực tiếp một số cấu hình nhạy cảm trong `appsettings`
- có các file backup `*.csproj` trong repo, không thuộc flow runtime chính
- một số màn admin mới dùng JS thuần tách file theo chức năng trong `wwwroot/custom/*`
- màn `Role` hiện lấy danh sách quyền gốc từ mã nguồn front-end để gọi endpoint lưu phân quyền

## Hướng dọn repo tiếp theo

- đưa secret ra khỏi source
- gom lại tài liệu migration đã apply thực tế vào SQL Server
- tối ưu API/list ở một số màn admin đang gọi thêm request phụ để lấy thống kê
- bổ sung tài liệu cấu hình chạy `WebAppClient`
