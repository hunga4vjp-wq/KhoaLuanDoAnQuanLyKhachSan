SET NOCOUNT ON;

IF OBJECT_ID(N'dbo.Reviews', N'U') IS NULL
BEGIN
    RAISERROR(N'Bang dbo.Reviews khong ton tai.', 16, 1);
    RETURN;
END;

INSERT INTO dbo.Reviews (booking_id, customer_id, rating, feedback, created_at, updated_at)
SELECT seed.booking_id,
       seed.customer_id,
       seed.rating,
       seed.feedback,
       seed.created_at,
       seed.updated_at
FROM
(
    SELECT
        1 AS booking_id,
        5 AS customer_id,
        5 AS rating,
        N'Phong sach se, thu tuc nhan phong nhanh. Nhan vien ho tro rat nhiet tinh va than thien.' AS feedback,
        CAST('2026-05-18T09:15:00' AS datetime2) AS created_at,
        NULL AS updated_at
    UNION ALL
    SELECT
        2, 6, 4,
        N'Phong rong va yen tinh, vi tri di lai thuan tien. Bua sang on nhung co the da dang hon.',
        CAST('2026-05-18T10:05:00' AS datetime2),
        CAST('2026-05-18T16:40:00' AS datetime2)
    UNION ALL
    SELECT
        3, 5, 5,
        N'Lan thu hai quay lai van hai long. Phong gon gang, may lanh chay em va wifi on dinh.',
        CAST('2026-05-10T13:20:00' AS datetime2),
        NULL
    UNION ALL
    SELECT
        4, 6, 3,
        N'Tong the on, nhung dem dau hoi on o hanh lang. Le tan xu ly nhanh khi minh phan hoi.',
        CAST('2026-05-14T11:10:00' AS datetime2),
        NULL
    UNION ALL
    SELECT
        5, 7, 5,
        N'Gia hop ly, phong moi va rat sach. Co dip se quay lai dat tiep cho cong tac.',
        CAST('2026-06-02T09:00:00' AS datetime2),
        NULL
    UNION ALL
    SELECT
        6, 8, 4,
        N'Nhan vien de thuong, check-in nhanh. Phong tot, chi co nha tam can them moc treo do.',
        CAST('2026-06-05T08:45:00' AS datetime2),
        NULL
    UNION ALL
    SELECT
        7, 9, 5,
        N'Dich vu tot, phong nhin dep va giuong nam em. Rat phu hop cho ky nghi ngan ngay.',
        CAST('2026-06-08T14:30:00' AS datetime2),
        NULL
    UNION ALL
    SELECT
        8, 10, 4,
        N'Khong gian on, he thong nuoc nong hoat dong tot. Neu them nuoc uong mien phi se tot hon.',
        CAST('2026-06-08T18:05:00' AS datetime2),
        NULL
    UNION ALL
    SELECT
        9, 11, 5,
        N'Rat hai long voi thai do phuc vu. Can phong dung nhu hinh, sach va thoang.',
        CAST('2026-06-11T09:25:00' AS datetime2),
        NULL
    UNION ALL
    SELECT
        10, 12, 4,
        N'Phong dep, cach am kha tot. Luc tra phong hoi dong mot chut nhung van chap nhan duoc.',
        CAST('2026-06-14T10:50:00' AS datetime2),
        NULL
    UNION ALL
    SELECT
        11, 13, 5,
        N'Le tan than thien, xu ly yeu cau nhanh. Minh danh gia cao su chuyen nghiep cua khach san.',
        CAST('2026-06-14T12:10:00' AS datetime2),
        NULL
    UNION ALL
    SELECT
        12, 14, 4,
        N'Trai nghiem tot, phong sach va day du tien nghi co ban. Gia phong hop ly voi chat luong.',
        CAST('2026-06-17T08:20:00' AS datetime2),
        NULL
) AS seed
WHERE EXISTS
(
    SELECT 1
    FROM dbo.Bookings b
    WHERE b.id = seed.booking_id
      AND ISNULL(b.customer_id, 0) = seed.customer_id
)
AND NOT EXISTS
(
    SELECT 1
    FROM dbo.Reviews r
    WHERE r.booking_id = seed.booking_id
);
