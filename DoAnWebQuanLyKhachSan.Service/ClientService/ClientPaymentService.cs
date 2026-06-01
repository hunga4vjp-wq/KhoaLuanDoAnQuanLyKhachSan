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
        private readonly HotelManagementRepository _repository;
        private readonly BaseService _baseService;
        private readonly PaymentService _paymentService;

        public ClientPaymentService(HotelManagementRepository repository, PaymentService paymentService, IMapper mapper)
        {
            _repository = repository;
            _baseService = new BaseService(repository, mapper);
            _paymentService = paymentService;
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
            var booking = await GetDbContext().Bookings.AsNoTracking().FirstOrDefaultAsync(x => x.id == model.BookingId);
            if (booking == null)
            {
                return null;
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
            await GetDbContext().SaveChangesAsync();
            transaction.Commit();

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
    }
}
