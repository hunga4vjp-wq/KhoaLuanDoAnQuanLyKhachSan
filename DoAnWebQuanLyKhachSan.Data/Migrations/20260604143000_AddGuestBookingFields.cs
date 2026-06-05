using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DoAnWebQuanLyKhachSan.Data.Migrations
{
    public partial class AddGuestBookingFields : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "guest_access_token",
                table: "Bookings",
                type: "nvarchar(128)",
                maxLength: 128,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "guest_email",
                table: "Bookings",
                type: "nvarchar(255)",
                maxLength: 255,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "guest_full_name",
                table: "Bookings",
                type: "nvarchar(255)",
                maxLength: 255,
                nullable: true);

            migrationBuilder.Sql(
                @"DROP VIEW IF EXISTS dbo.vw_BookingGrid;
                  EXEC('CREATE VIEW dbo.vw_BookingGrid AS
                  SELECT
                      b.id AS Id,
                      c.id AS CustomerId,
                      ISNULL(c.fullname, ISNULL(u.FullName, ISNULL(b.guest_full_name, N''''))) AS CustomerName,
                      b.room_id AS RoomId,
                      ISNULL(r.room_name, N'''') AS RoomName,
                      b.date_booking AS DateBooking,
                      b.date_start AS DateStart,
                      b.date_end AS DateEnd,
                      b.deposit AS Deposit,
                      b.employee_id AS EmployeeId,
                      b.voucher_id AS VoucherId
                  FROM Bookings b
                  LEFT JOIN Customers c ON b.user_id = c.userid
                  LEFT JOIN Users u ON b.user_id = u.Id
                  LEFT JOIN Rooms r ON b.room_id = r.id')");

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

            migrationBuilder.Sql(
                @"DROP VIEW IF EXISTS dbo.vw_InvoiceGrid;
                  EXEC('CREATE VIEW dbo.vw_InvoiceGrid AS
                  SELECT
                      i.id AS Id,
                      i.booking_id AS BookingId,
                      ISNULL(c.fullname, ISNULL(customerUser.FullName, ISNULL(b.guest_full_name, N''''))) AS CustomerName,
                      ISNULL(r.room_name, N'''') AS RoomName,
                      ISNULL(employee.FullName, N'''') AS EmployeeName,
                      i.issue_date AS IssueDate,
                      CAST(ISNULL(roomCalc.RoomCharge, 0) AS decimal(18,2)) AS RoomCharge,
                      CAST(ISNULL(serviceCalc.ServiceCharge, 0) AS decimal(18,2)) AS ServiceCharge,
                      CAST(ISNULL(roomCalc.RoomCharge, 0) + ISNULL(serviceCalc.ServiceCharge, 0) AS decimal(18,2)) AS TotalAmount
                  FROM Invoices i
                  LEFT JOIN Bookings b ON i.booking_id = b.id
                  LEFT JOIN Customers c ON b.user_id = c.userid
                  LEFT JOIN Users customerUser ON b.user_id = customerUser.Id
                  LEFT JOIN Rooms r ON b.room_id = r.id
                  LEFT JOIN Users employee ON i.employee_id = employee.Id
                  LEFT JOIN Vouchers bookingVoucher ON b.voucher_id = bookingVoucher.id
                  OUTER APPLY
                  (
                      SELECT CAST(
                          (CASE
                              WHEN b.date_start IS NULL OR b.date_end IS NULL THEN 1
                              WHEN DATEDIFF(DAY, CONVERT(date, b.date_start), CONVERT(date, b.date_end)) <= 0 THEN 1
                              ELSE DATEDIFF(DAY, CONVERT(date, b.date_start), CONVERT(date, b.date_end))
                           END)
                          * ISNULL(r.price, 0)
                          * (1 - (
                              CASE
                                  WHEN bookingVoucher.id IS NOT NULL
                                   AND (bookingVoucher.date_start IS NULL OR CONVERT(date, bookingVoucher.date_start) <= CONVERT(date, GETDATE()))
                                   AND (bookingVoucher.date_end IS NULL OR CONVERT(date, bookingVoucher.date_end) >= CONVERT(date, GETDATE()))
                                  THEN ISNULL(bookingVoucher.voucher_percent, 0)
                                  ELSE 0
                              END
                          ) / 100.0)
                      AS decimal(18,2)) AS RoomCharge
                  ) roomCalc
                  OUTER APPLY
                  (
                      SELECT CAST(ISNULL(SUM(
                          (CASE
                              WHEN invoiceDetail.quantity IS NULL OR invoiceDetail.quantity <= 0 THEN 1
                              ELSE invoiceDetail.quantity
                           END)
                          * ISNULL(serviceDetail.price, 0)
                          * (1 - (
                              CASE
                                  WHEN detailVoucher.id IS NOT NULL
                                   AND (detailVoucher.date_start IS NULL OR CONVERT(date, detailVoucher.date_start) <= CONVERT(date, GETDATE()))
                                   AND (detailVoucher.date_end IS NULL OR CONVERT(date, detailVoucher.date_end) >= CONVERT(date, GETDATE()))
                                  THEN ISNULL(detailVoucher.voucher_percent, 0)
                                  ELSE 0
                              END
                          ) / 100.0)
                      ), 0) AS decimal(18,2)) AS ServiceCharge
                      FROM InvoiceDetails invoiceDetail
                      LEFT JOIN ServiceDetails serviceDetail ON invoiceDetail.servicedetail_id = serviceDetail.id
                      LEFT JOIN Vouchers detailVoucher ON invoiceDetail.voucher_id = detailVoucher.id
                      WHERE invoiceDetail.invoice_id = i.id
                  ) serviceCalc')");

            migrationBuilder.Sql(
                @"DROP VIEW IF EXISTS dbo.vw_InvoiceDetail;
                  EXEC('CREATE VIEW dbo.vw_InvoiceDetail AS
                  SELECT
                      i.id AS Id,
                      i.booking_id AS BookingId,
                      ISNULL(c.fullname, ISNULL(customerUser.FullName, ISNULL(b.guest_full_name, N''''))) AS CustomerName,
                      ISNULL(c.phone, ISNULL(customerUser.PhoneNumber, N'''')) AS CustomerPhone,
                      ISNULL(r.room_name, N'''') AS RoomName,
                      ISNULL(employee.FullName, N'''') AS EmployeeName,
                      i.issue_date AS IssueDate,
                      CASE
                          WHEN p.id IS NULL THEN N''''
                          WHEN ISNULL(p.method, N''Cash'') = N''Cash'' AND ISNULL(p.name_account, N'''') <> N''''
                              THEN p.name_account
                          WHEN ISNULL(p.method, N''Cash'') = N''Cash''
                              THEN N''Cash''
                          ELSE CONCAT(
                              ISNULL(p.method, N''Cash''),
                              CASE WHEN ISNULL(p.name_account, N'''') = N'''' THEN N'''' ELSE N'' | Ten TK: '' + p.name_account END,
                              CASE WHEN ISNULL(p.account_number, N'''') = N'''' THEN N'''' ELSE N'' | So TK: '' + p.account_number END,
                              CASE WHEN ISNULL(p.bank_name, N'''') = N'''' THEN N'''' ELSE N'' | Ngan hang: '' + p.bank_name END)
                      END AS PaymentDetails,
                      CAST(CASE
                          WHEN b.date_start IS NULL OR b.date_end IS NULL THEN 1
                          WHEN DATEDIFF(DAY, CONVERT(date, b.date_start), CONVERT(date, b.date_end)) <= 0 THEN 1
                          ELSE DATEDIFF(DAY, CONVERT(date, b.date_start), CONVERT(date, b.date_end))
                      END AS int) AS Nights,
                      CAST(ISNULL(r.price, 0) AS decimal(18,2)) AS RoomUnitPrice,
                      CAST(ISNULL(roomCalc.RoomCharge, 0) AS decimal(18,2)) AS RoomCharge,
                      CAST(ISNULL(serviceCalc.ServiceCharge, 0) AS decimal(18,2)) AS ServiceCharge,
                      CAST(ISNULL(roomCalc.RoomCharge, 0) + ISNULL(serviceCalc.ServiceCharge, 0) AS decimal(18,2)) AS TotalAmount
                  FROM Invoices i
                  LEFT JOIN Bookings b ON i.booking_id = b.id
                  LEFT JOIN Customers c ON b.user_id = c.userid
                  LEFT JOIN Users customerUser ON b.user_id = customerUser.Id
                  LEFT JOIN Rooms r ON b.room_id = r.id
                  LEFT JOIN Users employee ON i.employee_id = employee.Id
                  LEFT JOIN Payments p ON i.payment_id = p.id
                  LEFT JOIN Vouchers bookingVoucher ON b.voucher_id = bookingVoucher.id
                  OUTER APPLY
                  (
                      SELECT CAST(
                          (CASE
                              WHEN b.date_start IS NULL OR b.date_end IS NULL THEN 1
                              WHEN DATEDIFF(DAY, CONVERT(date, b.date_start), CONVERT(date, b.date_end)) <= 0 THEN 1
                              ELSE DATEDIFF(DAY, CONVERT(date, b.date_start), CONVERT(date, b.date_end))
                           END)
                          * ISNULL(r.price, 0)
                          * (1 - (
                              CASE
                                  WHEN bookingVoucher.id IS NOT NULL
                                   AND (bookingVoucher.date_start IS NULL OR CONVERT(date, bookingVoucher.date_start) <= CONVERT(date, GETDATE()))
                                   AND (bookingVoucher.date_end IS NULL OR CONVERT(date, bookingVoucher.date_end) >= CONVERT(date, GETDATE()))
                                  THEN ISNULL(bookingVoucher.voucher_percent, 0)
                                  ELSE 0
                              END
                          ) / 100.0)
                      AS decimal(18,2)) AS RoomCharge
                  ) roomCalc
                  OUTER APPLY
                  (
                      SELECT CAST(ISNULL(SUM(
                          (CASE
                              WHEN invoiceDetail.quantity IS NULL OR invoiceDetail.quantity <= 0 THEN 1
                              ELSE invoiceDetail.quantity
                           END)
                          * ISNULL(serviceDetail.price, 0)
                          * (1 - (
                              CASE
                                  WHEN detailVoucher.id IS NOT NULL
                                   AND (detailVoucher.date_start IS NULL OR CONVERT(date, detailVoucher.date_start) <= CONVERT(date, GETDATE()))
                                   AND (detailVoucher.date_end IS NULL OR CONVERT(date, detailVoucher.date_end) >= CONVERT(date, GETDATE()))
                                  THEN ISNULL(detailVoucher.voucher_percent, 0)
                                  ELSE 0
                              END
                          ) / 100.0)
                      ), 0) AS decimal(18,2)) AS ServiceCharge
                      FROM InvoiceDetails invoiceDetail
                      LEFT JOIN ServiceDetails serviceDetail ON invoiceDetail.servicedetail_id = serviceDetail.id
                      LEFT JOIN Vouchers detailVoucher ON invoiceDetail.voucher_id = detailVoucher.id
                      WHERE invoiceDetail.invoice_id = i.id
                  ) serviceCalc')");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                @"DROP VIEW IF EXISTS dbo.vw_BookingGrid;
                  EXEC('CREATE VIEW dbo.vw_BookingGrid AS
                  SELECT
                      b.id AS Id,
                      c.id AS CustomerId,
                      ISNULL(c.fullname, ISNULL(u.FullName, N'''')) AS CustomerName,
                      b.room_id AS RoomId,
                      ISNULL(r.room_name, N'''') AS RoomName,
                      b.date_booking AS DateBooking,
                      b.date_start AS DateStart,
                      b.date_end AS DateEnd,
                      b.deposit AS Deposit,
                      b.employee_id AS EmployeeId,
                      b.voucher_id AS VoucherId
                  FROM Bookings b
                  LEFT JOIN Customers c ON b.user_id = c.userid
                  LEFT JOIN Users u ON b.user_id = u.Id
                  LEFT JOIN Rooms r ON b.room_id = r.id')");

            migrationBuilder.Sql(
                @"DROP VIEW IF EXISTS dbo.vw_BookingDetail;
                  EXEC('CREATE VIEW dbo.vw_BookingDetail AS
                  SELECT
                      b.id AS Id,
                      c.id AS CustomerId,
                      ISNULL(c.fullname, ISNULL(u.FullName, N'''')) AS CustomerName,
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

            migrationBuilder.Sql(
                @"DROP VIEW IF EXISTS dbo.vw_InvoiceGrid;
                  EXEC('CREATE VIEW dbo.vw_InvoiceGrid AS
                  SELECT
                      i.id AS Id,
                      i.booking_id AS BookingId,
                      ISNULL(c.fullname, ISNULL(customerUser.FullName, N'''')) AS CustomerName,
                      ISNULL(r.room_name, N'''') AS RoomName,
                      ISNULL(employee.FullName, N'''') AS EmployeeName,
                      i.issue_date AS IssueDate,
                      CAST(ISNULL(roomCalc.RoomCharge, 0) AS decimal(18,2)) AS RoomCharge,
                      CAST(ISNULL(serviceCalc.ServiceCharge, 0) AS decimal(18,2)) AS ServiceCharge,
                      CAST(ISNULL(roomCalc.RoomCharge, 0) + ISNULL(serviceCalc.ServiceCharge, 0) AS decimal(18,2)) AS TotalAmount
                  FROM Invoices i
                  LEFT JOIN Bookings b ON i.booking_id = b.id
                  LEFT JOIN Customers c ON b.user_id = c.userid
                  LEFT JOIN Users customerUser ON b.user_id = customerUser.Id
                  LEFT JOIN Rooms r ON b.room_id = r.id
                  LEFT JOIN Users employee ON i.employee_id = employee.Id
                  LEFT JOIN Vouchers bookingVoucher ON b.voucher_id = bookingVoucher.id
                  OUTER APPLY
                  (
                      SELECT CAST(
                          (CASE
                              WHEN b.date_start IS NULL OR b.date_end IS NULL THEN 1
                              WHEN DATEDIFF(DAY, CONVERT(date, b.date_start), CONVERT(date, b.date_end)) <= 0 THEN 1
                              ELSE DATEDIFF(DAY, CONVERT(date, b.date_start), CONVERT(date, b.date_end))
                           END)
                          * ISNULL(r.price, 0)
                          * (1 - (
                              CASE
                                  WHEN bookingVoucher.id IS NOT NULL
                                   AND (bookingVoucher.date_start IS NULL OR CONVERT(date, bookingVoucher.date_start) <= CONVERT(date, GETDATE()))
                                   AND (bookingVoucher.date_end IS NULL OR CONVERT(date, bookingVoucher.date_end) >= CONVERT(date, GETDATE()))
                                  THEN ISNULL(bookingVoucher.voucher_percent, 0)
                                  ELSE 0
                              END
                          ) / 100.0)
                      AS decimal(18,2)) AS RoomCharge
                  ) roomCalc
                  OUTER APPLY
                  (
                      SELECT CAST(ISNULL(SUM(
                          (CASE
                              WHEN invoiceDetail.quantity IS NULL OR invoiceDetail.quantity <= 0 THEN 1
                              ELSE invoiceDetail.quantity
                           END)
                          * ISNULL(serviceDetail.price, 0)
                          * (1 - (
                              CASE
                                  WHEN detailVoucher.id IS NOT NULL
                                   AND (detailVoucher.date_start IS NULL OR CONVERT(date, detailVoucher.date_start) <= CONVERT(date, GETDATE()))
                                   AND (detailVoucher.date_end IS NULL OR CONVERT(date, detailVoucher.date_end) >= CONVERT(date, GETDATE()))
                                  THEN ISNULL(detailVoucher.voucher_percent, 0)
                                  ELSE 0
                              END
                          ) / 100.0)
                      ), 0) AS decimal(18,2)) AS ServiceCharge
                      FROM InvoiceDetails invoiceDetail
                      LEFT JOIN ServiceDetails serviceDetail ON invoiceDetail.servicedetail_id = serviceDetail.id
                      LEFT JOIN Vouchers detailVoucher ON invoiceDetail.voucher_id = detailVoucher.id
                      WHERE invoiceDetail.invoice_id = i.id
                  ) serviceCalc')");

            migrationBuilder.Sql(
                @"DROP VIEW IF EXISTS dbo.vw_InvoiceDetail;
                  EXEC('CREATE VIEW dbo.vw_InvoiceDetail AS
                  SELECT
                      i.id AS Id,
                      i.booking_id AS BookingId,
                      ISNULL(c.fullname, ISNULL(customerUser.FullName, N'''')) AS CustomerName,
                      ISNULL(c.phone, ISNULL(customerUser.PhoneNumber, N'''')) AS CustomerPhone,
                      ISNULL(r.room_name, N'''') AS RoomName,
                      ISNULL(employee.FullName, N'''') AS EmployeeName,
                      i.issue_date AS IssueDate,
                      CASE
                          WHEN p.id IS NULL THEN N''''
                          WHEN ISNULL(p.method, N''Cash'') = N''Cash'' AND ISNULL(p.name_account, N'''') <> N''''
                              THEN p.name_account
                          WHEN ISNULL(p.method, N''Cash'') = N''Cash''
                              THEN N''Cash''
                          ELSE CONCAT(
                              ISNULL(p.method, N''Cash''),
                              CASE WHEN ISNULL(p.name_account, N'''') = N'''' THEN N'''' ELSE N'' | Ten TK: '' + p.name_account END,
                              CASE WHEN ISNULL(p.account_number, N'''') = N'''' THEN N'''' ELSE N'' | So TK: '' + p.account_number END,
                              CASE WHEN ISNULL(p.bank_name, N'''') = N'''' THEN N'''' ELSE N'' | Ngan hang: '' + p.bank_name END)
                      END AS PaymentDetails,
                      CAST(CASE
                          WHEN b.date_start IS NULL OR b.date_end IS NULL THEN 1
                          WHEN DATEDIFF(DAY, CONVERT(date, b.date_start), CONVERT(date, b.date_end)) <= 0 THEN 1
                          ELSE DATEDIFF(DAY, CONVERT(date, b.date_start), CONVERT(date, b.date_end))
                      END AS int) AS Nights,
                      CAST(ISNULL(r.price, 0) AS decimal(18,2)) AS RoomUnitPrice,
                      CAST(ISNULL(roomCalc.RoomCharge, 0) AS decimal(18,2)) AS RoomCharge,
                      CAST(ISNULL(serviceCalc.ServiceCharge, 0) AS decimal(18,2)) AS ServiceCharge,
                      CAST(ISNULL(roomCalc.RoomCharge, 0) + ISNULL(serviceCalc.ServiceCharge, 0) AS decimal(18,2)) AS TotalAmount
                  FROM Invoices i
                  LEFT JOIN Bookings b ON i.booking_id = b.id
                  LEFT JOIN Customers c ON b.user_id = c.userid
                  LEFT JOIN Users customerUser ON b.user_id = customerUser.Id
                  LEFT JOIN Rooms r ON b.room_id = r.id
                  LEFT JOIN Users employee ON i.employee_id = employee.Id
                  LEFT JOIN Payments p ON i.payment_id = p.id
                  LEFT JOIN Vouchers bookingVoucher ON b.voucher_id = bookingVoucher.id
                  OUTER APPLY
                  (
                      SELECT CAST(
                          (CASE
                              WHEN b.date_start IS NULL OR b.date_end IS NULL THEN 1
                              WHEN DATEDIFF(DAY, CONVERT(date, b.date_start), CONVERT(date, b.date_end)) <= 0 THEN 1
                              ELSE DATEDIFF(DAY, CONVERT(date, b.date_start), CONVERT(date, b.date_end))
                           END)
                          * ISNULL(r.price, 0)
                          * (1 - (
                              CASE
                                  WHEN bookingVoucher.id IS NOT NULL
                                   AND (bookingVoucher.date_start IS NULL OR CONVERT(date, bookingVoucher.date_start) <= CONVERT(date, GETDATE()))
                                   AND (bookingVoucher.date_end IS NULL OR CONVERT(date, bookingVoucher.date_end) >= CONVERT(date, GETDATE()))
                                  THEN ISNULL(bookingVoucher.voucher_percent, 0)
                                  ELSE 0
                              END
                          ) / 100.0)
                      AS decimal(18,2)) AS RoomCharge
                  ) roomCalc
                  OUTER APPLY
                  (
                      SELECT CAST(ISNULL(SUM(
                          (CASE
                              WHEN invoiceDetail.quantity IS NULL OR invoiceDetail.quantity <= 0 THEN 1
                              ELSE invoiceDetail.quantity
                           END)
                          * ISNULL(serviceDetail.price, 0)
                          * (1 - (
                              CASE
                                  WHEN detailVoucher.id IS NOT NULL
                                   AND (detailVoucher.date_start IS NULL OR CONVERT(date, detailVoucher.date_start) <= CONVERT(date, GETDATE()))
                                   AND (detailVoucher.date_end IS NULL OR CONVERT(date, detailVoucher.date_end) >= CONVERT(date, GETDATE()))
                                  THEN ISNULL(detailVoucher.voucher_percent, 0)
                                  ELSE 0
                              END
                          ) / 100.0)
                      ), 0) AS decimal(18,2)) AS ServiceCharge
                      FROM InvoiceDetails invoiceDetail
                      LEFT JOIN ServiceDetails serviceDetail ON invoiceDetail.servicedetail_id = serviceDetail.id
                      LEFT JOIN Vouchers detailVoucher ON invoiceDetail.voucher_id = detailVoucher.id
                      WHERE invoiceDetail.invoice_id = i.id
                  ) serviceCalc')");

            migrationBuilder.DropColumn(
                name: "guest_access_token",
                table: "Bookings");

            migrationBuilder.DropColumn(
                name: "guest_email",
                table: "Bookings");

            migrationBuilder.DropColumn(
                name: "guest_full_name",
                table: "Bookings");
        }
    }
}
