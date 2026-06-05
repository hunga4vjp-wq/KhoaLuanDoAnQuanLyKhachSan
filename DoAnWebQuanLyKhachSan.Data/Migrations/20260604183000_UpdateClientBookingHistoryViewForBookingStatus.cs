using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DoAnWebQuanLyKhachSan.Data.Migrations
{
    public partial class UpdateClientBookingHistoryViewForBookingStatus : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                @"DROP VIEW IF EXISTS dbo.vw_ClientBookingHistory;
                  EXEC('CREATE VIEW dbo.vw_ClientBookingHistory AS
                  SELECT
                      bh.id AS BookingHistoryId,
                      b.id AS BookingId,
                      i.id AS InvoiceId,
                      b.user_id AS UserId,
                      c.id AS CustomerId,
                      ISNULL(c.fullname, ISNULL(u.FullName, N'''')) AS CustomerName,
                      ISNULL(c.phone, ISNULL(u.PhoneNumber, N'''')) AS CustomerPhone,
                      ISNULL(c.mail, ISNULL(u.Email, N'''')) AS CustomerMail,
                      b.room_id AS RoomId,
                      ISNULL(r.room_name, N'''') AS RoomName,
                      b.date_booking AS DateBooking,
                      b.booking_expire AS BookingExpire,
                      b.booking_status AS BookingStatus,
                      b.date_start AS DateStart,
                      b.date_end AS DateEnd,
                      b.deposit AS Deposit,
                      CAST(ISNULL(invoiceDetail.TotalAmount, 0) AS decimal(18,2)) AS TotalAmount,
                      ISNULL(rv.feedback, N'''') AS Feedback,
                      CASE
                          WHEN ISNULL(b.booking_status, 0) = -1 THEN N''Cancelled''
                          WHEN ISNULL(b.booking_status, 0) = 1 THEN N''Paid''
                          ELSE N''Pending''
                      END AS Status
                  FROM Bookings b
                  LEFT JOIN Customers c ON b.user_id = c.userid
                  LEFT JOIN Users u ON b.user_id = u.Id
                  LEFT JOIN Rooms r ON b.room_id = r.id
                  LEFT JOIN BookingHistories bh ON bh.booking_id = b.id
                  LEFT JOIN Reviews rv ON rv.booking_id = b.id
                  LEFT JOIN Invoices i ON i.booking_id = b.id
                  LEFT JOIN vw_InvoiceDetail invoiceDetail ON invoiceDetail.Id = i.id')");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                @"DROP VIEW IF EXISTS dbo.vw_ClientBookingHistory;
                  EXEC('CREATE VIEW dbo.vw_ClientBookingHistory AS
                  SELECT
                      bh.id AS BookingHistoryId,
                      b.id AS BookingId,
                      i.id AS InvoiceId,
                      b.user_id AS UserId,
                      c.id AS CustomerId,
                      ISNULL(c.fullname, ISNULL(u.FullName, N'''')) AS CustomerName,
                      ISNULL(c.phone, ISNULL(u.PhoneNumber, N'''')) AS CustomerPhone,
                      ISNULL(c.mail, ISNULL(u.Email, N'''')) AS CustomerMail,
                      b.room_id AS RoomId,
                      ISNULL(r.room_name, N'''') AS RoomName,
                      b.date_booking AS DateBooking,
                      b.date_start AS DateStart,
                      b.date_end AS DateEnd,
                      b.deposit AS Deposit,
                      CAST(ISNULL(invoiceDetail.TotalAmount, 0) AS decimal(18,2)) AS TotalAmount,
                      ISNULL(rv.feedback, N'''') AS Feedback,
                      CASE
                          WHEN b.date_end IS NOT NULL AND CONVERT(date, b.date_end) < CONVERT(date, GETDATE()) THEN N''Completed''
                          WHEN b.date_start IS NOT NULL AND CONVERT(date, b.date_start) > CONVERT(date, GETDATE()) THEN N''Upcoming''
                          ELSE N''Ongoing''
                      END AS Status
                  FROM Bookings b
                  LEFT JOIN Customers c ON b.user_id = c.userid
                  LEFT JOIN Users u ON b.user_id = u.Id
                  LEFT JOIN Rooms r ON b.room_id = r.id
                  LEFT JOIN BookingHistories bh ON bh.booking_id = b.id
                  LEFT JOIN Reviews rv ON rv.booking_id = b.id
                  LEFT JOIN Invoices i ON i.booking_id = b.id
                  LEFT JOIN vw_InvoiceDetail invoiceDetail ON invoiceDetail.Id = i.id')");
        }
    }
}
