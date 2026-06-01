using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DoAnWebQuanLyKhachSan.Data.Migrations
{
    public partial class RefactorPaymentColumns : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("DROP VIEW IF EXISTS dbo.vw_ClientOnlinePaymentResult");
            migrationBuilder.Sql("DROP VIEW IF EXISTS dbo.vw_InvoiceDetail");
            migrationBuilder.Sql("DROP VIEW IF EXISTS dbo.vw_PaymentGrid");

            migrationBuilder.AddColumn<string>(
                name: "account_number",
                table: "Payments",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "bank_name",
                table: "Payments",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "method",
                table: "Payments",
                type: "nvarchar(max)",
                nullable: false,
                defaultValue: "Cash");

            migrationBuilder.AddColumn<string>(
                name: "name_account",
                table: "Payments",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.Sql(
                @"UPDATE p
                  SET
                      method = CASE
                          WHEN ISJSON(p.payment_details) = 1 THEN ISNULL(NULLIF(JSON_VALUE(p.payment_details, '$.Method'), N''), N'Cash')
                          ELSE N'Cash'
                      END,
                      name_account = CASE
                          WHEN ISJSON(p.payment_details) = 1 THEN NULLIF(JSON_VALUE(p.payment_details, '$.AccountName'), N'')
                          ELSE NULLIF(p.payment_details, N'')
                      END,
                      account_number = CASE
                          WHEN ISJSON(p.payment_details) = 1 THEN NULLIF(JSON_VALUE(p.payment_details, '$.AccountNumber'), N'')
                          ELSE NULL
                      END,
                      bank_name = CASE
                          WHEN ISJSON(p.payment_details) = 1 THEN NULLIF(JSON_VALUE(p.payment_details, '$.BankName'), N'')
                          ELSE NULL
                      END
                  FROM Payments p");

            migrationBuilder.DropColumn(
                name: "payment_details",
                table: "Payments");

            migrationBuilder.Sql(
                @"EXEC('CREATE VIEW dbo.vw_PaymentGrid AS
                  SELECT
                      p.id AS Id,
                      ISNULL(p.method, N''Cash'') AS Method,
                      ISNULL(p.name_account, N'''') AS AccountName,
                      ISNULL(p.account_number, N'''') AS AccountNumber,
                      ISNULL(p.bank_name, N'''') AS BankName,
                      CASE
                          WHEN ISNULL(p.method, N'''') IN (N''BankTransfer'', N''Momo'')
                           AND ISNULL(p.account_number, N'''') <> N''''
                          THEN CONCAT(
                              N''BANK:'', ISNULL(p.bank_name, N''''),
                              N''|ACCOUNT:'', ISNULL(p.account_number, N''''),
                              N''|NAME:'', ISNULL(p.name_account, N''''))
                          ELSE N''''
                      END AS QrContent,
                      i.id AS InvoiceId
                  FROM Payments p
                  LEFT JOIN Invoices i ON p.id = i.payment_id')");

            migrationBuilder.Sql(
                @"EXEC('CREATE VIEW dbo.vw_InvoiceDetail AS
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

            migrationBuilder.Sql(
                @"EXEC('CREATE VIEW dbo.vw_ClientOnlinePaymentResult AS
                  SELECT
                      p.id AS PaymentId,
                      i.id AS InvoiceId,
                      ISNULL(pg.Method, N''Cash'') AS Method,
                      ISNULL(pg.QrContent, N'''') AS QrContent,
                      CAST(ISNULL(iv.TotalAmount, 0) AS decimal(18,2)) AS TotalAmount,
                      i.issue_date AS IssueDate
                  FROM Invoices i
                  INNER JOIN Payments p ON i.payment_id = p.id
                  LEFT JOIN vw_PaymentGrid pg ON pg.Id = p.id
                  LEFT JOIN vw_InvoiceDetail iv ON iv.Id = i.id')");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("DROP VIEW IF EXISTS dbo.vw_ClientOnlinePaymentResult");
            migrationBuilder.Sql("DROP VIEW IF EXISTS dbo.vw_InvoiceDetail");
            migrationBuilder.Sql("DROP VIEW IF EXISTS dbo.vw_PaymentGrid");

            migrationBuilder.AddColumn<string>(
                name: "payment_details",
                table: "Payments",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.Sql(
                @"UPDATE p
                  SET payment_details =
                      CASE
                          WHEN ISNULL(p.method, N'Cash') = N'Cash'
                           AND ISNULL(p.account_number, N'') = N''
                           AND ISNULL(p.bank_name, N'') = N''
                          THEN NULLIF(p.name_account, N'')
                          ELSE (
                              SELECT
                                  ISNULL(p.method, N'Cash') AS [Method],
                                  p.name_account AS [AccountName],
                                  p.account_number AS [AccountNumber],
                                  p.bank_name AS [BankName]
                              FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
                          )
                      END
                  FROM Payments p");

            migrationBuilder.DropColumn(
                name: "account_number",
                table: "Payments");

            migrationBuilder.DropColumn(
                name: "bank_name",
                table: "Payments");

            migrationBuilder.DropColumn(
                name: "method",
                table: "Payments");

            migrationBuilder.DropColumn(
                name: "name_account",
                table: "Payments");

            migrationBuilder.Sql(
                @"EXEC('CREATE VIEW dbo.vw_PaymentGrid AS
                  SELECT
                      p.id AS Id,
                      CASE
                          WHEN ISJSON(p.payment_details) = 1 THEN ISNULL(JSON_VALUE(p.payment_details, ''$.Method''), ''Cash'')
                          ELSE ''Cash''
                      END AS Method,
                      CASE
                          WHEN ISJSON(p.payment_details) = 1 THEN ISNULL(JSON_VALUE(p.payment_details, ''$.AccountName''), N'''')
                          ELSE N''''
                      END AS AccountName,
                      CASE
                          WHEN ISJSON(p.payment_details) = 1 THEN ISNULL(JSON_VALUE(p.payment_details, ''$.AccountNumber''), N'''')
                          ELSE N''''
                      END AS AccountNumber,
                      CASE
                          WHEN ISJSON(p.payment_details) = 1 THEN ISNULL(JSON_VALUE(p.payment_details, ''$.BankName''), N'''')
                          ELSE N''''
                      END AS BankName,
                      CASE
                          WHEN ISJSON(p.payment_details) = 1 THEN CONCAT(
                              N''BANK:'', ISNULL(JSON_VALUE(p.payment_details, ''$.BankName''), N''''),
                              N''|ACCOUNT:'', ISNULL(JSON_VALUE(p.payment_details, ''$.AccountNumber''), N''''),
                              N''|NAME:'', ISNULL(JSON_VALUE(p.payment_details, ''$.AccountName''), N''''))
                          ELSE N''''
                      END AS QrContent,
                      i.id AS InvoiceId
                  FROM Payments p
                  LEFT JOIN Invoices i ON p.id = i.payment_id')");

            migrationBuilder.Sql(
                @"EXEC('CREATE VIEW dbo.vw_InvoiceDetail AS
                  SELECT
                      i.id AS Id,
                      i.booking_id AS BookingId,
                      ISNULL(c.fullname, ISNULL(customerUser.FullName, N'''')) AS CustomerName,
                      ISNULL(c.phone, ISNULL(customerUser.PhoneNumber, N'''')) AS CustomerPhone,
                      ISNULL(r.room_name, N'''') AS RoomName,
                      ISNULL(employee.FullName, N'''') AS EmployeeName,
                      i.issue_date AS IssueDate,
                      ISNULL(p.payment_details, N'''') AS PaymentDetails,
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

            migrationBuilder.Sql(
                @"EXEC('CREATE VIEW dbo.vw_ClientOnlinePaymentResult AS
                  SELECT
                      p.id AS PaymentId,
                      i.id AS InvoiceId,
                      ISNULL(pg.Method, N''Cash'') AS Method,
                      ISNULL(pg.QrContent, N'''') AS QrContent,
                      CAST(ISNULL(iv.TotalAmount, 0) AS decimal(18,2)) AS TotalAmount,
                      i.issue_date AS IssueDate
                  FROM Invoices i
                  INNER JOIN Payments p ON i.payment_id = p.id
                  LEFT JOIN vw_PaymentGrid pg ON pg.Id = p.id
                  LEFT JOIN vw_InvoiceDetail iv ON iv.Id = i.id')");
        }
    }
}
