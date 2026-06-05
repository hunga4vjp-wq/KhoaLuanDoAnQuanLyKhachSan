using AutoMapper;
using DoAnWebQuanLyKhachSan.Data;
using DoAnWebQuanLyKhachSan.Data.Entities;
using DoAnWebQuanLyKhachSan.Service.Dtos.Client.Payments;
using DoAnWebQuanLyKhachSan.Service.Dtos.Payments;
using DoAnWebQuanLyKhachSan.Utils.Service;
using Microsoft.EntityFrameworkCore;

namespace DoAnWebQuanLyKhachSan.Service
{
    public class ClientPaymentService
    {
        private const int PendingBookingStatus = 0;
        private const int PaidBookingStatus = 1;
        private const int CancelledBookingStatus = -1;

        private readonly HotelManagementRepository _repository;
        private readonly BaseService _baseService;
        private readonly PaymentService _paymentService;
        private readonly EmailService _emailService;

        public ClientPaymentService(HotelManagementRepository repository, PaymentService paymentService, EmailService emailService, IMapper mapper)
        {
            _repository = repository;
            _baseService = new BaseService(repository, mapper);
            _paymentService = paymentService;
            _emailService = emailService;
        }

        public Task<List<PaymentMethodDto>> GetPaymentMethods()
        {
            return _paymentService.GetPaymentMethods();
        }

        public Task<PaymentDetailDto?> GetPaymentById(int id)
        {
            return _paymentService.GetPaymentById(id);
        }

        public Task<List<PaymentDetailDto>> GetCheckoutPayments()
        {
            return _paymentService.GetCheckoutPayments();
        }

        public async Task<int?> CreateOnlinePayment(ClientOnlinePaymentCreateDto model)
        {
            var booking = await GetDbContext().Bookings.FirstOrDefaultAsync(x => x.id == model.BookingId);
            if (booking == null)
            {
                return null;
            }

            if (booking.booking_status == CancelledBookingStatus)
            {
                return -5;
            }

            if (booking.booking_status == PaidBookingStatus)
            {
                return -3;
            }

            var existingInvoiceId = await GetDbContext().Invoices.AsNoTracking()
                .Where(x => x.booking_id == model.BookingId)
                .Select(x => (int?)x.id)
                .FirstOrDefaultAsync();
            if (existingInvoiceId.HasValue)
            {
                return -3;
            }

            using var transaction = _repository.BeginTransaction();

            int? paymentId;
            if (model.PaymentId.HasValue && model.PaymentId.Value > 0)
            {
                var existingPayment = await GetDbContext().Payments
                    .AsNoTracking()
                    .FirstOrDefaultAsync(x => x.id == model.PaymentId.Value);
                if (existingPayment == null)
                {
                    return -2;
                }

                paymentId = existingPayment.id;
            }
            else
            {
                paymentId = await _paymentService.CreatePayment(new PaymentCreateDto
                {
                    Method = model.Method,
                    AccountName = model.AccountName,
                    AccountNumber = model.AccountNumber,
                    BankName = model.BankName
                });
            }

            if (!paymentId.HasValue)
            {
                return -4;
            }

            if (paymentId.Value == -2)
            {
                return -2;
            }

            var invoice = new Invoice
            {
                booking_id = model.BookingId,
                issue_date = DateTime.Now,
                payment_id = paymentId.Value
            };

            GetDbContext().Invoices.Add(invoice);
            booking.booking_status = PaidBookingStatus;
            await GetDbContext().SaveChangesAsync();
            transaction.Commit();

            await TrySendPaymentConfirmationEmailAsync(invoice.id, booking);

            return invoice.id;
        }

        public async Task<ClientOnlinePaymentResultDto?> GetOnlinePaymentResult(int invoiceId)
        {
            return await _baseService.FindAsync<ClientOnlinePaymentResultView, ClientOnlinePaymentResultDto>(x => x.InvoiceId == invoiceId);
        }

        private HotelManagementContext GetDbContext()
        {
            return _repository.GetDbContext<HotelManagementContext>();
        }

        private async Task TrySendPaymentConfirmationEmailAsync(int invoiceId, Booking booking)
        {
            var db = GetDbContext();
            var recipientEmail = Normalize(booking.guest_email);
            var customerName = Normalize(booking.guest_full_name) ?? "Khach hang";

            if (booking.user_id.HasValue)
            {
                var customer = await db.Customers
                    .AsNoTracking()
                    .FirstOrDefaultAsync(x => x.userid == booking.user_id.Value);
                var user = await db.Users
                    .AsNoTracking()
                    .FirstOrDefaultAsync(x => x.Id == booking.user_id.Value);

                recipientEmail = Normalize(recipientEmail)
                    ?? Normalize(customer?.mail)
                    ?? Normalize(user?.Email);

                customerName = Normalize(customer?.fullname)
                    ?? Normalize(user?.FullName)
                    ?? customerName;
            }

            if (string.IsNullOrWhiteSpace(recipientEmail))
            {
                return;
            }

            var invoiceDetail = await db.InvoiceDetailViews
                .AsNoTracking()
                .FirstOrDefaultAsync(x => x.Id == invoiceId);
            var paymentResult = await db.ClientOnlinePaymentResultViews
                .AsNoTracking()
                .FirstOrDefaultAsync(x => x.InvoiceId == invoiceId);

            if (invoiceDetail == null || paymentResult == null)
            {
                return;
            }

            try
            {
                await _emailService.SendPaymentConfirmedEmail(
                    recipientEmail,
                    invoiceDetail.CustomerName ?? customerName,
                    booking.id,
                    invoiceId,
                    invoiceDetail.RoomName,
                    paymentResult.Method,
                    invoiceDetail.PaymentDetails,
                    paymentResult.TotalAmount,
                    paymentResult.IssueDate);
            }
            catch
            {
                // Best-effort: khong de loi gui mail lam hong luong thanh toan.
            }
        }

        private static string? Normalize(string? value)
        {
            return string.IsNullOrWhiteSpace(value) ? null : value.Trim();
        }
    }
}
