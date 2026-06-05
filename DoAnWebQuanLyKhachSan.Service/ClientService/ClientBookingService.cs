using AutoMapper;
using DoAnWebQuanLyKhachSan.Data;
using DoAnWebQuanLyKhachSan.Data.Entities;
using DoAnWebQuanLyKhachSan.Service.Dtos.Client.Bookings;
using DoAnWebQuanLyKhachSan.Utils.Service;
using Microsoft.EntityFrameworkCore;

namespace DoAnWebQuanLyKhachSan.Service
{
    public class ClientBookingService
    {
        private const int PendingBookingStatus = 0;
        private const int PaidBookingStatus = 1;
        private const int CancelledBookingStatus = -1;

        private readonly HotelManagementRepository _repository;
        private readonly BaseService _baseService;
        private readonly EmailService _emailService;

        public ClientBookingService(HotelManagementRepository repository, IMapper mapper, EmailService emailService)
        {
            _repository = repository;
            _baseService = new BaseService(repository, mapper);
            _emailService = emailService;
        }

        public async Task<ClientBookingDetailDto?> GetBookingById(int id)
        {
            return await _baseService.FindAsync<BookingDetailView, ClientBookingDetailDto>(x => x.Id == id);
        }

        public async Task<ClientRoomAvailabilityDto?> CheckRoomAvailability(ClientRoomAvailabilityQueryDto model)
        {
            var room = await GetDbContext().Rooms
                .AsNoTracking()
                .FirstOrDefaultAsync(x => x.id == model.RoomId);
            if (room == null)
            {
                return null;
            }

            var hasConflict = await GetDbContext().Bookings
                .AsNoTracking()
                .AnyAsync(x => x.room_id == model.RoomId
                    && x.booking_status != CancelledBookingStatus
                    && x.date_start.HasValue
                    && x.date_end.HasValue
                    && x.date_start.Value.Date < model.DateEnd.Date
                    && model.DateStart.Date < x.date_end.Value.Date);

            return new ClientRoomAvailabilityDto
            {
                RoomId = model.RoomId,
                IsAvailable = !hasConflict,
                StatusLabel = hasConflict ? "BOOKED_IN_SELECTED_DATES" : "AVAILABLE"
            };
        }

        public async Task<int?> CreateBooking(ClientBookingCreateDto model, int currentUserId)
        {
            var db = GetDbContext();
            var room = await db.Rooms.FirstOrDefaultAsync(x => x.id == model.RoomId);
            if (room == null)
            {
                return -2;
            }

            string? voucherCode = null;
            if (model.VoucherId.HasValue)
            {
                var voucher = await db.Vouchers.AsNoTracking().FirstOrDefaultAsync(x => x.id == model.VoucherId.Value);
                if (voucher == null || !IsVoucherActive(voucher, model.DateStart))
                {
                    return -3;
                }

                voucherCode = voucher.voucher_code;
            }

            var hasConflict = await GetDbContext().Bookings
                .AsNoTracking()
                .AnyAsync(x => x.room_id == model.RoomId
                    && x.booking_status != CancelledBookingStatus
                    && x.date_start.HasValue
                    && x.date_end.HasValue
                    && x.date_start.Value.Date < model.DateEnd.Date
                    && model.DateStart.Date < x.date_end.Value.Date);
            if (hasConflict)
            {
                return -4;
            }

            var isAuthenticatedCustomer = currentUserId > 0;
            var customer = isAuthenticatedCustomer
                ? await ResolveCustomerAsync(model, currentUserId)
                : null;
            var guestFullName = Normalize(model.GuestFullName) ?? model.FullName.Trim();
            var guestEmail = Normalize(model.GuestEmail) ?? Normalize(model.Mail);
            var guestAccessToken = isAuthenticatedCustomer
                ? null
                : (Normalize(model.GuestAccessToken) ?? Guid.NewGuid().ToString("N"));

            var now = DateTime.Now;
            var booking = new Booking
            {
                user_id = isAuthenticatedCustomer ? currentUserId : null,
                guest_full_name = isAuthenticatedCustomer ? null : guestFullName,
                guest_email = isAuthenticatedCustomer ? null : guestEmail,
                guest_access_token = guestAccessToken,
                booking_expire = now.AddMinutes(15),
                booking_status = PendingBookingStatus,
                room_id = model.RoomId,
                date_booking = now,
                date_start = model.DateStart,
                date_end = model.DateEnd,
                deposit = model.Deposit,
                voucher_id = model.VoucherId
            };

            db.Bookings.Add(booking);
            room.room_status = "OCCUPIED";
            await db.SaveChangesAsync();

            var recipientEmail = isAuthenticatedCustomer ? customer?.mail : booking.guest_email;
            var recipientName = isAuthenticatedCustomer ? customer?.fullname : booking.guest_full_name;

            if (!string.IsNullOrWhiteSpace(recipientEmail))
            {
                try
                {
                    await _emailService.SendBookingCreatedEmail(
                        recipientEmail,
                        recipientName ?? "Khach hang",
                        booking.id,
                        room.room_name ?? $"Phong {room.id}",
                        room.price,
                        model.DateStart,
                        model.DateEnd,
                        model.Deposit,
                        voucherCode);
                }
                catch
                {
                    // Best-effort: khong de loi gui mail lam hong luong tao booking.
                }
            }

            return booking.id;
        }

        public async Task<ClientBookingResultDto?> GetBookingResult(int bookingId)
        {
            return await _baseService.FindAsync<BookingDetailView, ClientBookingResultDto>(x => x.BookingId == bookingId);
        }

        public async Task<Booking?> GetBookingEntityById(int bookingId)
        {
            return await GetDbContext().Bookings.AsNoTracking().FirstOrDefaultAsync(x => x.id == bookingId);
        }

        public async Task<bool?> CanAccessBookingAsync(int bookingId, int currentUserId, string? guestAccessToken)
        {
            var booking = await GetBookingEntityById(bookingId);
            if (booking == null)
            {
                return null;
            }

            if (booking.user_id.HasValue)
            {
                return currentUserId > 0 && booking.user_id.Value == currentUserId;
            }

            var normalizedGuestAccessToken = Normalize(guestAccessToken);
            return !string.IsNullOrWhiteSpace(normalizedGuestAccessToken)
                && string.Equals(booking.guest_access_token, normalizedGuestAccessToken, StringComparison.Ordinal);
        }

        public async Task<int?> CancelBookingAsync(int bookingId, int currentUserId, string? guestAccessToken)
        {
            var accessResult = await CanAccessBookingAsync(bookingId, currentUserId, guestAccessToken);
            if (!accessResult.HasValue)
            {
                return null;
            }

            if (!accessResult.Value)
            {
                return -2;
            }

            var db = GetDbContext();
            var booking = await db.Bookings.FirstOrDefaultAsync(x => x.id == bookingId);
            if (booking == null)
            {
                return null;
            }

            if (booking.booking_status == PaidBookingStatus)
            {
                return -3;
            }

            if (booking.booking_status == CancelledBookingStatus)
            {
                return -4;
            }

            var roomId = booking.room_id;
            booking.booking_status = CancelledBookingStatus;
            await db.SaveChangesAsync();

            if (roomId.HasValue)
            {
                await RefreshRoomStatusAsync(roomId.Value);
            }

            return bookingId;
        }

        private async Task<Customer> ResolveCustomerAsync(ClientBookingCreateDto model, int currentUserId)
        {
            var db = GetDbContext();
            Customer? customer = null;

            customer = await db.Customers.FirstOrDefaultAsync(x => x.userid == currentUserId);

            if (customer == null && !string.IsNullOrWhiteSpace(model.Identify))
            {
                var identify = model.Identify.Trim();
                customer = await db.Customers.FirstOrDefaultAsync(x => x.identify == identify);
            }

            if (customer == null && !string.IsNullOrWhiteSpace(model.Phone))
            {
                var phone = model.Phone.Trim();
                customer = await db.Customers.FirstOrDefaultAsync(x => x.phone == phone);
            }

            if (customer == null && !string.IsNullOrWhiteSpace(model.Mail))
            {
                var mail = model.Mail.Trim();
                customer = await db.Customers.FirstOrDefaultAsync(x => x.mail == mail);
            }

            if (customer == null)
            {
                customer = new Customer
                {
                    userid = currentUserId,
                    fullname = model.FullName.Trim(),
                    identify = Normalize(model.Identify),
                    phone = Normalize(model.Phone),
                    mail = Normalize(model.Mail),
                    dob = model.Dob ?? DateTime.Today
                };

                db.Customers.Add(customer);
            }
            else
            {
                customer.userid = currentUserId;
                customer.fullname = model.FullName.Trim();
                customer.identify = Normalize(model.Identify) ?? customer.identify;
                customer.phone = Normalize(model.Phone) ?? customer.phone;
                customer.mail = Normalize(model.Mail) ?? customer.mail;
                customer.dob = model.Dob ?? customer.dob;
            }

            await db.SaveChangesAsync();
            return customer;
        }

        private static string? Normalize(string? value)
        {
            return string.IsNullOrWhiteSpace(value) ? null : value.Trim();
        }

        private static bool IsVoucherActive(Voucher voucher, DateTime referenceDate)
        {
            var date = referenceDate.Date;
            if (voucher.date_start.HasValue && voucher.date_start.Value.Date > date)
            {
                return false;
            }

            if (voucher.date_end.HasValue && voucher.date_end.Value.Date < date)
            {
                return false;
            }

            return true;
        }

        private async Task RefreshRoomStatusAsync(int roomId)
        {
            var db = GetDbContext();
            var room = await db.Rooms.FirstOrDefaultAsync(x => x.id == roomId);
            if (room == null)
            {
                return;
            }

            var now = DateTime.Now;
            var hasActiveBooking = await db.Bookings
                .AsNoTracking()
                .AnyAsync(x =>
                    x.room_id == roomId &&
                    x.booking_status != CancelledBookingStatus &&
                    x.date_start.HasValue &&
                    x.date_end.HasValue &&
                    x.date_start.Value <= now &&
                    now < x.date_end.Value);

            room.room_status = hasActiveBooking ? "OCCUPIED" : "AVAILABLE";
            await db.SaveChangesAsync();
        }

        private HotelManagementContext GetDbContext()
        {
            return _repository.GetDbContext<HotelManagementContext>();
        }
    }
}
