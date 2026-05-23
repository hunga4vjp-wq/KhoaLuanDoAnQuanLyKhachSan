SET NOCOUNT ON;

IF OBJECT_ID(N'dbo.Messages', N'U') IS NULL
BEGIN
    RAISERROR(N'Bang dbo.Messages khong ton tai.', 16, 1);
    RETURN;
END;

INSERT INTO dbo.Messages (customerName, userid, createDate, content, seen)
SELECT seed.customerName,
       seed.userid,
       seed.createDate,
       seed.content,
       seed.seen
FROM
(
    SELECT
        N'Nguyen Van A' AS customerName,
        2 AS userid,
        CAST('2026-05-23T08:15:00' AS datetime) AS createDate,
        N'Chao anh chi, toi muon tu van phong doi cho 2 nguoi vao ngay 25/05.' AS content,
        CAST(0 AS bit) AS seen
    UNION ALL
    SELECT
        N'Nguyen Van A', 2, CAST('2026-05-23T08:17:00' AS datetime),
        N'Khach san con phong Deluxe trong ngay nay khong va gia bao nhieu 1 dem?',
        CAST(1 AS bit)
    UNION ALL
    SELECT
        N'Tran Thi B', 3, CAST('2026-05-23T09:05:00' AS datetime),
        N'Toi can dat phong co ban cong, check-in sau 20h thi co duoc ho tro khong?',
        CAST(0 AS bit)
    UNION ALL
    SELECT
        N'Tran Thi B', 3, CAST('2026-05-23T09:08:00' AS datetime),
        N'Neu o 3 dem thi khach san co uu dai gi khong?',
        CAST(1 AS bit)
    UNION ALL
    SELECT
        N'Khach Seed 01', 2, CAST('2026-05-23T09:45:00' AS datetime),
        N'Toi di cong tac 1 dem, can phong yen tinh va co hoa don VAT.',
        CAST(1 AS bit)
    UNION ALL
    SELECT
        N'Khach Seed 02', 4, CAST('2026-05-23T10:10:00' AS datetime),
        N'Toi muon hoi phong gia dinh cho 4 nguoi lon va 1 tre em nho.',
        CAST(0 AS bit)
    UNION ALL
    SELECT
        N'Khach Seed 03', 4, CAST('2026-05-23T10:35:00' AS datetime),
        N'Khach san co dich vu don san bay khong? Phi nhu the nao?',
        CAST(1 AS bit)
    UNION ALL
    SELECT
        N'Khach Seed 04', 2, CAST('2026-05-23T11:00:00' AS datetime),
        N'Toi muon giu phong tam truoc, chieu toi toi moi xac nhan thanh toan.',
        CAST(0 AS bit)
    UNION ALL
    SELECT
        N'Khach Seed 05', 3, CAST('2026-05-23T11:25:00' AS datetime),
        N'Phong co bao gom bua sang khong va gio tra phong la may gio?',
        CAST(1 AS bit)
    UNION ALL
    SELECT
        N'Khach Seed 06', 3, CAST('2026-05-23T13:20:00' AS datetime),
        N'Toi can 2 phong gan nhau cho gia dinh di du lich cuoi tuan.',
        CAST(0 AS bit)
    UNION ALL
    SELECT
        N'Khach Seed 07', 4, CAST('2026-05-23T14:05:00' AS datetime),
        N'Cho toi hoi phong VIP con trong ngay 01/06 khong? Toi muon o 2 dem.',
        CAST(1 AS bit)
    UNION ALL
    SELECT
        N'Khach Seed 08', 2, CAST('2026-05-23T14:50:00' AS datetime),
        N'Toi den som luc 11h, khach san co ho tro check-in som neu co phong trong khong?',
        CAST(0 AS bit)
) AS seed
WHERE EXISTS
(
    SELECT 1
    FROM dbo.Users u
    WHERE u.Id = seed.userid
)
AND NOT EXISTS
(
    SELECT 1
    FROM dbo.Messages m
    WHERE m.customerName = seed.customerName
      AND m.userid = seed.userid
      AND m.createDate = seed.createDate
      AND m.content = seed.content
);
