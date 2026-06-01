using AutoMapper;
using DoAnWebQuanLyKhachSan.Data;
using DoAnWebQuanLyKhachSan.Data.Entities;
using DoAnWebQuanLyKhachSan.Service.Dtos.Payments;
using DoAnWebQuanLyKhachSan.Utils.Repository;
using DoAnWebQuanLyKhachSan.Utils.Service;
using Microsoft.EntityFrameworkCore;

namespace DoAnWebQuanLyKhachSan.Service
{
	public class PaymentService
	{
		private const string CashMethod = "Cash";
		private const string BankTransferMethod = "BankTransfer";
		private const string MomoCodeMethod = "Momo";

		private readonly HotelManagementRepository _repository;
		private readonly BaseService _baseService;

		public PaymentService(HotelManagementRepository repository, IMapper mapper)
		{
			_repository = repository;
			_baseService = new BaseService(repository, mapper);
		}

		public async Task<PagingResult<PaymentGridDto>> GetPayments(PaymentGridPagingDto pagingModel)
		{
			pagingModel ??= new PaymentGridPagingDto();
			return await _baseService.FilterPagedAsync<PaymentGridView, PaymentGridDto>(pagingModel);
		}

		public async Task<PaymentDetailDto?> GetPaymentById(int id)
		{
			return await _baseService.FindAsync<PaymentGridView, PaymentDetailDto>(x => x.Id == id);
		}

		public async Task<List<PaymentDetailDto>> GetCheckoutPayments()
		{
			return await _baseService.All<PaymentGridView, PaymentDetailDto>()
				.OrderBy(x => x.Method)
				.ThenBy(x => x.AccountName)
				.ThenBy(x => x.Id)
				.ToListAsync();
		}

		public async Task<int?> CreatePayment(PaymentCreateDto model)
		{
			var normalizedMethod = NormalizeMethod(model.Method);
			if (normalizedMethod == null)
			{
				return null;
			}

			var payment = new Payment
			{
				method = normalizedMethod,
				name_account = Normalize(model.AccountName),
				account_number = Normalize(model.AccountNumber),
				bank_name = Normalize(model.BankName)
			};

			GetDbContext().Payments.Add(payment);
			await GetDbContext().SaveChangesAsync();
			return payment.id;
		}

		public async Task<bool?> UpdatePayment(int id, PaymentUpdateDto model)
		{
			var payment = await GetDbContext().Payments.FirstOrDefaultAsync(x => x.id == id);
			if (payment == null)
			{
				return null;
			}

			var normalizedMethod = NormalizeMethod(model.Method);
			if (normalizedMethod == null)
			{
				return false;
			}

			payment.method = normalizedMethod;
			payment.name_account = Normalize(model.AccountName);
			payment.account_number = Normalize(model.AccountNumber);
			payment.bank_name = Normalize(model.BankName);

			await GetDbContext().SaveChangesAsync();
			return true;
		}

		public async Task<int?> DeletePayment(int id)
		{
			var payment = await GetDbContext().Payments.FirstOrDefaultAsync(x => x.id == id);
			if (payment == null)
			{
				return null;
			}

			var hasInvoice = await GetDbContext().Invoices.AsNoTracking().AnyAsync(x => x.payment_id == id);
			if (hasInvoice)
			{
				return -2;
			}

			GetDbContext().Payments.Remove(payment);
			await GetDbContext().SaveChangesAsync();
			return id;
		}

		public Task<List<PaymentMethodDto>> GetPaymentMethods()
		{
			return Task.FromResult(new List<PaymentMethodDto>
			{
				new PaymentMethodDto { Value = CashMethod, Name = "Tien mat" },
				new PaymentMethodDto { Value = BankTransferMethod, Name = "Chuyen khoan" },
				new PaymentMethodDto { Value = MomoCodeMethod, Name = "Momo" }
			});
		}

		public async Task<PaymentQrDto?> GetPaymentQr(int id)
		{
			var payment = await GetPaymentById(id);
			if (payment == null)
			{
				return null;
			}

			if (!payment.Method.Equals(MomoCodeMethod, StringComparison.OrdinalIgnoreCase) &&
				!payment.Method.Equals(BankTransferMethod, StringComparison.OrdinalIgnoreCase))
			{
				return new PaymentQrDto
				{
					Id = payment.Id,
					Method = payment.Method,
					AccountNumber = payment.AccountNumber,
					QrContent = string.Empty
				};
			}

			return new PaymentQrDto
			{
				Id = payment.Id,
				Method = payment.Method,
				AccountNumber = payment.AccountNumber,
				QrContent = BuildQrContent(payment.Method, payment.AccountNumber, payment.BankName, payment.AccountName)
			};
		}

		private HotelManagementContext GetDbContext()
		{
			return _repository.GetDbContext<HotelManagementContext>();
		}

		private static string? NormalizeMethod(string? method)
		{
			return (method ?? string.Empty).Trim().ToLowerInvariant() switch
			{
				"cash" => CashMethod,
				"banktransfer" => BankTransferMethod,
				"momo" => MomoCodeMethod,
				_ => null
			};
		}

		private static string BuildQrContent(string method, string? accountNumber, string? bankName, string? accountName)
		{
			if (!method.Equals(MomoCodeMethod, StringComparison.OrdinalIgnoreCase) &&
				!method.Equals(BankTransferMethod, StringComparison.OrdinalIgnoreCase))
			{
				return string.Empty;
			}

			if (string.IsNullOrWhiteSpace(accountNumber))
			{
				return string.Empty;
			}

			return $"BANK:{Normalize(bankName)}|ACCOUNT:{Normalize(accountNumber)}|NAME:{Normalize(accountName)}";
		}

		private static string? Normalize(string? value)
		{
			return string.IsNullOrWhiteSpace(value) ? null : value.Trim();
		}
	}
}
