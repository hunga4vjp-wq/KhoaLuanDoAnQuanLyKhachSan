# Chat Description

## Muc tieu

He thong chat duoc tach thanh 2 luong:

- Nguoi dung da dang nhap: nhan dien bang `CustomerId`
- Khach vang lai: nhan dien bang `Email` va `So dien thoai`, con `guestToken` chi dung de giu session chat hien tai

## Thanh phan chinh

- `ChatConversation`: luu dinh danh hoi thoai, thong tin guest, admin phu trach, thong tin tin nhan cuoi
- `Message`: chi luu log tin nhan theo `ConversationId`
- `guestToken`: session key tam thoi cho browser hien tai, khong dung lam dinh danh chinh cua guest

## Cac case nghiep vu

### 1. User da dang nhap mo popup chat

- Client goi `GET /api/client/chat/context`
- Backend tim `ChatConversation` theo `CustomerId`
- Neu chua co thi tao moi conversation cho customer
- Client goi tiep `GET /api/client/chat/messages`
- Popup load thang lich su, khong hien form guest

### 2. Guest mo popup chat lan dau trong mot lan truy cap web

- Client khong auto load lich su bang `guestToken`
- Popup hien form bat buoc nhap:
  - Ten
  - Email
  - So dien thoai
- O nhap tin nhan bi khoa cho den khi guest bam `Bat dau chat`

### 3. Guest bam `Bat dau chat` va thong tin da ton tai

- Client goi `POST /api/client/chat/guest/bootstrap`
- Payload gom `GuestDisplayName`, `GuestEmail`, `GuestPhone`
- Backend tim `ChatConversation` guest cu theo thu tu:
  - uu tien `Email`
  - bo sung doi chieu `So dien thoai`
- Neu tim thay:
  - gan `guestToken` hien tai vao conversation do
  - cap nhat lai ten/email/phone moi nhat
  - tra ve `Context` va toan bo `Messages`
- Client an form guest, mo composer, va load lai lich su tin nhan cu

### 4. Guest bam `Bat dau chat` va thong tin chua ton tai

- Backend tao `ChatConversation` moi
- `conversationKey` duoc tao cho conversation moi
- Luu thong tin guest vao conversation
- Gan `guestToken` hien tai vao conversation moi
- Tra ve `Context` rong va danh sach `Messages` rong
- Client an form guest va cho phep bat dau chat

### 5. Guest reload trang hoac truy cap lai web

- Client van hien lai form guest
- He thong khong auto phuc hoi lich su chi vi browser con `guestToken`
- Guest phai nhap lai thong tin va bam `Bat dau chat`
- Backend se quyet dinh:
  - load lai conversation cu neu dung contact
  - hoac tao conversation moi neu la guest khac

### 6. Cung mot browser nhung doi sang guest khac

- `guestToken` cu khong con la danh tinh cua guest
- Khi guest moi bam `Bat dau chat`, backend rebind `guestToken` sang conversation vua duoc tra cuu/tao moi
- Neu token dang gan voi conversation khac thi token cu se bi go bo khoi conversation do

### 7. Guest gui tin nhan truoc khi bam `Bat dau chat`

- Client chan thao tac gui
- Composer bi disabled cho den khi hoan tat buoc bootstrap guest

### 8. Admin xem danh sach chat

- Danh sach thread admin doc tu `ChatConversations`
- Thread guest se hien ra ngay sau khi guest bam `Bat dau chat`
- Neu guest da ton tai, admin se thay tiep conversation cu
- Neu guest moi, admin se thay thread moi

## Nguyen tac nhan dien guest

- `GuestDisplayName`: chi de hien thi, khong dung de tim conversation
- `GuestEmail`: khoa tim kiem uu tien
- `GuestPhone`: khoa doi chieu bo sung
- `guestToken`: chi giu session chat hien tai va ket noi SignalR

## Danh doi hien tai

- He thong uu tien trai nghiem nhanh, khong co OTP
- Neu ai do nhap dung email va so dien thoai cua guest cu thi co the load lai lich su chat guest do
- Vi vay, khong nen dua thong tin nhay cam vao luong guest chat neu chua co xac minh bo sung
