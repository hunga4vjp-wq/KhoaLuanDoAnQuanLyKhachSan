# DoAnWebQuanLyKhachSan

Hệ thống quản lý khách sạn viết bằng `.NET 8`, tổ chức theo mô hình nhiều project để tách API, nghiệp vụ, truy cập dữ liệu và web app.

## Công nghệ chính

- `.NET 8`
- `ASP.NET Core Web API`
- `Entity Framework Core`
- `SQL Server`
- `ASP.NET Core Identity`
- `JWT Authentication`
- `Swagger`
- `SignalR`

## Cấu trúc solution

Solution: [DoAnWebQuanLyKhachSan.sln](D:/DoAnWebQuanLyKhachSan/DoAnWebQuanLyKhachSan.sln:1)

- `DoAnWebQuanLyKhachSan.API`: backend API chính
- `DoAnWebQuanLyKhachSan.Service`: tầng nghiệp vụ, DTO, AutoMapper
- `DoAnWebQuanLyKhachSan.Data`: `DbContext`, entity, migration, seed
- `DoAnWebQuanLyKhachSan.Utils.Repository`: repository và transaction helper
- `DoAnWebQuanLyKhachSan.Utils.Service`: base service, paging, filter
- `DoAnWebQuanLyKhachSan.Common`: helper dùng chung
- `DoAnWebQuanLyKhachSan.WebAppAdmin`: web app admin
- `DoAnWebQuanLyKhachSan.WebAppClient`: web app client

## Luồng kiến trúc

```text
Client / Admin WebApp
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

## Chức năng hiện có

- Quản lý phòng, loại phòng, trạng thái phòng
- Quản lý khách hàng và loại khách hàng
- Đặt phòng
- Thanh toán
- Hóa đơn và dịch vụ sử dụng kèm
- Phân quyền người dùng
- API admin và client tách riêng theo controller

## Các thay đổi nghiệp vụ gần đây

- `RoomStatus.id` đã đổi từ `int` sang `string`
- `RoomType.id` đã đổi từ `int` sang `string`
- Đã thêm CRUD cho `RoomType`
- Đã thêm `vw_CustomerLookup` để lấy list/detail khách hàng
- Đã bật seed dữ liệu khi app khởi động cho:
  - `RoomType`
  - `RoomStatus`
  - `CustomerType`
  - `Customer`
  - `Room`
  - `ServiceType`
  - `ServiceDetail`
  - `Voucher`
  - `Booking`
  - `Payment`
  - `Invoice`
  - `InvoiceDetail`

## Seed dữ liệu khi chạy app

File seed chính: [DbInitializer.cs](D:/DoAnWebQuanLyKhachSan/DoAnWebQuanLyKhachSan.Data/DbInitializer.cs:1)

Seed được gọi tại: [Startup.cs](D:/DoAnWebQuanLyKhachSan/DoAnWebQuanLyKhachSan.API/Startup.cs:164)

Khi API chạy:

1. `Database.Migrate()` sẽ chạy trước
2. Dữ liệu nền sẽ được insert nếu chưa có
3. Seed hiện có sẵn dữ liệu mẫu cho `Booking` và `Invoice`

Seed mặc định tạo:

- `RoomType`: `STANDARD`, `DELUXE`, `VIP`
- `RoomStatus`: `AVAILABLE`, `OCCUPIED`, `MAINTENANCE`
- 2 booking mẫu
- 2 invoice mẫu
- một số dịch vụ như `NUOC_SUOI`, `MI_LY`, `GIAT_UI`
- voucher `BOOKING10`, `SERVICE5`

## Cấu hình API

File cấu hình: [appsettings.json](D:/DoAnWebQuanLyKhachSan/DoAnWebQuanLyKhachSan.API/appsettings.json:1)

Những phần cần chú ý:

- `ConnectionStrings:HM`: kết nối SQL Server
- `Audience`: cấu hình JWT
- `EmailConfiguration`: cấu hình SMTP

Lưu ý:

- Repo hiện đang chứa trực tiếp connection string và thông tin SMTP trong `appsettings.json`
- Nên chuyển các giá trị này sang `appsettings.Development.json`, user secrets hoặc biến môi trường trước khi deploy

## Chạy dự án

### Yêu cầu

- `Visual Studio 2022` hoặc `dotnet SDK 8`
- `SQL Server`
- Database tên `HotelManagement`

### Chạy bằng CLI

```powershell
dotnet restore
dotnet run --project .\DoAnWebQuanLyKhachSan.API\DoAnWebQuanLyKhachSan.API.csproj
```

### URL local mặc định của API

Theo [launchSettings.json](D:/DoAnWebQuanLyKhachSan/DoAnWebQuanLyKhachSan.API/Properties/launchSettings.json:1):

- `http://localhost:5010`
- `https://localhost:7003`

Swagger:

- `http://localhost:5010/swagger`
- `https://localhost:7003/swagger`

## Migration

Migration nằm trong thư mục:

- [DoAnWebQuanLyKhachSan.Data/Migrations](D:/DoAnWebQuanLyKhachSan/DoAnWebQuanLyKhachSan.Data/Migrations:1)

Thông thường có thể chạy:

```powershell
dotnet ef database update --project .\DoAnWebQuanLyKhachSan.Data\DoAnWebQuanLyKhachSan.Data.csproj --startup-project .\DoAnWebQuanLyKhachSan.API\DoAnWebQuanLyKhachSan.API.csproj
```

Tuy nhiên trong môi trường làm việc gần đây, `dotnet build` và `dotnet ef` có lúc fail sớm ở bước restore/build mà không in lỗi chi tiết. Nếu gặp trường hợp đó, cần kiểm tra lại SDK, workload resolver và môi trường máy.

## Postman

Thư mục collection:

- [postman](D:/DoAnWebQuanLyKhachSan/postman:1)

Các collection riêng hiện có:

- [RoomTypeController.postman_collection.json](D:/DoAnWebQuanLyKhachSan/postman/RoomTypeController.postman_collection.json:1)
- [RoomStatusController.postman_collection.json](D:/DoAnWebQuanLyKhachSan/postman/RoomStatusController.postman_collection.json:1)
- [AdminControllers.postman_collection.json](D:/DoAnWebQuanLyKhachSan/postman/AdminControllers.postman_collection.json:1)

## Một số lưu ý kỹ thuật hiện tại

- `Invoice` hiện chưa lưu snapshot tổng tiền vào DB, tổng đang được tính khi đọc dữ liệu
- `InvoiceDetail` hiện chủ yếu lưu danh sách dịch vụ đã dùng
- `RoomType` và `RoomStatus` đang dùng ID dạng `string`, nên dữ liệu/request cũ dùng `int` sẽ không còn phù hợp
- Có một số file backup `*.csproj` trong repo, không nằm trong flow runtime chính

## Gợi ý dọn repo tiếp theo

- Đưa secret ra khỏi source
- Rà lại các migration đã apply thực tế vào SQL
- Tách seed nghiệp vụ lớn ra service riêng
- Xem lại phần hóa đơn nếu muốn lưu cố định `RoomCharge`, `ServiceCharge`, `TotalAmount`

