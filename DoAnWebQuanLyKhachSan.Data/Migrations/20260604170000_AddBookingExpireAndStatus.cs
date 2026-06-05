using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DoAnWebQuanLyKhachSan.Data.Migrations
{
    public partial class AddBookingExpireAndStatus : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "booking_expire",
                table: "Bookings",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "booking_status",
                table: "Bookings",
                type: "int",
                nullable: true,
                defaultValue: 0);

            migrationBuilder.Sql(
                @"UPDATE b
                  SET
                      booking_expire = ISNULL(b.booking_expire, DATEADD(MINUTE, 15, ISNULL(b.date_booking, GETDATE()))),
                      booking_status = CASE
                          WHEN EXISTS (SELECT 1 FROM Invoices i WHERE i.booking_id = b.id) THEN 1
                          ELSE ISNULL(b.booking_status, 0)
                      END
                  FROM Bookings b");

            migrationBuilder.Sql(
                @"DROP VIEW IF EXISTS dbo.vw_BookingDetail;
                  EXEC('CREATE VIEW dbo.vw_BookingDetail AS
                  SELECT
                      b.id AS Id,
                      c.id AS CustomerId,
                      ISNULL(c.fullname, ISNULL(u.FullName, ISNULL(b.guest_full_name, N''''))) AS CustomerName,
                      ISNULL(c.phone, ISNULL(u.PhoneNumber, N'''')) AS CustomerPhone,
                      b.room_id AS RoomId,
                      ISNULL(r.room_name, N'''') AS RoomName,
                      r.price AS RoomPrice,
                      b.date_booking AS DateBooking,
                      b.booking_expire AS BookingExpire,
                      b.booking_status AS BookingStatus,
                      b.date_start AS DateStart,
                      b.date_end AS DateEnd,
                      b.deposit AS Deposit,
                      b.employee_id AS EmployeeId,
                      b.voucher_id AS VoucherId,
                      ISNULL(v.voucher_code, N'''') AS VoucherCode
                  FROM Bookings b
                  LEFT JOIN Customers c ON b.user_id = c.userid
                  LEFT JOIN Users u ON b.user_id = u.Id
                  LEFT JOIN Rooms r ON b.room_id = r.id
                  LEFT JOIN Vouchers v ON b.voucher_id = v.id')");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                @"DROP VIEW IF EXISTS dbo.vw_BookingDetail;
                  EXEC('CREATE VIEW dbo.vw_BookingDetail AS
                  SELECT
                      b.id AS Id,
                      c.id AS CustomerId,
                      ISNULL(c.fullname, ISNULL(u.FullName, ISNULL(b.guest_full_name, N''''))) AS CustomerName,
                      ISNULL(c.phone, ISNULL(u.PhoneNumber, N'''')) AS CustomerPhone,
                      b.room_id AS RoomId,
                      ISNULL(r.room_name, N'''') AS RoomName,
                      r.price AS RoomPrice,
                      b.date_booking AS DateBooking,
                      b.date_start AS DateStart,
                      b.date_end AS DateEnd,
                      b.deposit AS Deposit,
                      b.employee_id AS EmployeeId,
                      b.voucher_id AS VoucherId,
                      ISNULL(v.voucher_code, N'''') AS VoucherCode
                  FROM Bookings b
                  LEFT JOIN Customers c ON b.user_id = c.userid
                  LEFT JOIN Users u ON b.user_id = u.Id
                  LEFT JOIN Rooms r ON b.room_id = r.id
                  LEFT JOIN Vouchers v ON b.voucher_id = v.id')");

            migrationBuilder.DropColumn(
                name: "booking_expire",
                table: "Bookings");

            migrationBuilder.DropColumn(
                name: "booking_status",
                table: "Bookings");
        }
    }
}
