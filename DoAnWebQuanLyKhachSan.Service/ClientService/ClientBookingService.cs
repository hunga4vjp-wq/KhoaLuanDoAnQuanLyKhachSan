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
        private readonly HotelManagementRepository _repository;
        private readonly BaseService _baseService;

        public ClientBookingService(HotelManagementRepository repository, IMapper mapper)
        {
            _repository = repository;
            _baseService = new BaseService(repository, mapper);
        }

        public async Task<ClientBookingDetailDto?> GetBookingById(int id)
        {
            return await _baseService.FindAsync<BookingDetailView, ClientBookingDetailDto>(x => x.Id == id);
        }

        public async Task<int?> CreateBooking(ClientBookingCreateDto model)
        {
            var roomExists = await GetDbContext().Rooms.AsNoTracking().AnyAsync(x => x.id == model.RoomId);
            if (!roomExists)
            {
                return -2;
            }

            if (model.VoucherId.HasValue)
            {
                var voucher = await GetDbContext().Vouchers.AsNoTracking().FirstOrDefaultAsync(x => x.id == model.VoucherId.Value);
                if (voucher == null || !IsVoucherActive(voucher, model.DateStart))
                {
                    return -3;
                }
            }

            var hasConflict = await GetDbContext().Bookings
                .AsNoTracking()
                .AnyAsync(x => x.room_id == model.RoomId
                    && x.date_start.HasValue
                    && x.date_end.HasValue
                    && x.date_start.Value.Date <= model.DateEnd.Date
                    && model.DateStart.Date <= x.date_end.Value.Date);
            if (hasConflict)
            {
                return -4;
            }

            var customer = await ResolveCustomerAsync(model);

            var booking = new Booking
            {
                customer_id = customer.id,
                room_id = model.RoomId,
                date_booking = DateTime.Now,
                date_start = model.DateStart,
                date_end = model.DateEnd,
                deposit = model.Deposit,
                voucher_id = model.VoucherId
            };

            GetDbContext().Bookings.Add(booking);
            await GetDbContext().SaveChangesAsync();
            return booking.id;
        }

        public async Task<ClientBookingResultDto?> GetBookingResult(int bookingId)
        {
            return await _baseService.FindAsync<BookingDetailView, ClientBookingResultDto>(x => x.BookingId == bookingId);
        }

        private async Task<Customer> ResolveCustomerAsync(ClientBookingCreateDto model)
        {
            var db = GetDbContext();
            Customer? customer = null;

            if (!string.IsNullOrWhiteSpace(model.Identify))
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
                    fullname = model.FullName.Trim(),
                    identify = Normalize(model.Identify),
                    phone = Normalize(model.Phone),
                    mail = Normalize(model.Mail),
                    dob = Convert.ToDateTime(model.Dob)
                };

                db.Customers.Add(customer);
            }
            else
            {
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

        private HotelManagementContext GetDbContext()
        {
            return _repository.GetDbContext<HotelManagementContext>();
        }
    }
}
