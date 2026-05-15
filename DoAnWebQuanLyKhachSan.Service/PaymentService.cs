using AutoMapper;
using DoAnWebQuanLyKhachSan.Data;
using DoAnWebQuanLyKhachSan.Data.Entities;
using DoAnWebQuanLyKhachSan.Service.Dtos.Payments;
using DoAnWebQuanLyKhachSan.Utils.Repository;
using DoAnWebQuanLyKhachSan.Utils.Service;
using Microsoft.EntityFrameworkCore;
using System.Text.Json;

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

		public async Task<int?> CreatePayment(PaymentCreateDto model)
		{
			var normalizedMethod = NormalizeMethod(model.Method);
			if (normalizedMethod == null)
			{
				return null;
			}

			if (!IsValidPaymentModel(normalizedMethod, model.AccountNumber, model.BankName, model.QrContent))
			{
				return -2;
			}

			var payment = new Payment
			{
				payment_details = SerializePaymentMetadata(new PaymentMetadata
				{
					Method = normalizedMethod,
					AccountName = Normalize(model.AccountName),
					AccountNumber = Normalize(model.AccountNumber),
					BankName = Normalize(model.BankName),
					QrContent = BuildQrContent(normalizedMethod, model.QrContent, model.AccountNumber, model.BankName, model.AccountName),
					Note = Normalize(model.Note)
				})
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

			if (!IsValidPaymentModel(normalizedMethod, model.AccountNumber, model.BankName, model.QrContent))
			{
				return false;
			}

			payment.payment_details = SerializePaymentMetadata(new PaymentMetadata
			{
				Method = normalizedMethod,
				AccountName = Normalize(model.AccountName),
				AccountNumber = Normalize(model.AccountNumber),
				BankName = Normalize(model.BankName),
				QrContent = BuildQrContent(normalizedMethod, model.QrContent, model.AccountNumber, model.BankName, model.AccountName),
				Note = Normalize(model.Note)
			});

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
				QrContent = payment.QrContent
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

		private static bool IsValidPaymentModel(string method, string? accountNumber, string? bankName, string? qrContent)
		{
			if (method == CashMethod)
			{
				return true;
			}

			if (string.IsNullOrWhiteSpace(accountNumber) || string.IsNullOrWhiteSpace(bankName))
			{
				return false;
			}

			if (method == MomoCodeMethod)
			{
				return !string.IsNullOrWhiteSpace(qrContent) || (!string.IsNullOrWhiteSpace(accountNumber) && !string.IsNullOrWhiteSpace(bankName));
			}

			return true;
		}

		private static string BuildQrContent(string method, string? qrContent, string? accountNumber, string? bankName, string? accountName)
		{
			if (!method.Equals(MomoCodeMethod, StringComparison.OrdinalIgnoreCase) &&
				!method.Equals(BankTransferMethod, StringComparison.OrdinalIgnoreCase))
			{
				return string.Empty;
			}

			if (!string.IsNullOrWhiteSpace(qrContent))
			{
				return qrContent.Trim();
			}

			return $"BANK:{Normalize(bankName)}|ACCOUNT:{Normalize(accountNumber)}|NAME:{Normalize(accountName)}";
		}

		private static string SerializePaymentMetadata(PaymentMetadata metadata)
		{
			return JsonSerializer.Serialize(metadata);
		}

		private static string? Normalize(string? value)
		{
			return string.IsNullOrWhiteSpace(value) ? null : value.Trim();
		}

		private sealed class PaymentMetadata
		{
			public string Method { get; set; } = CashMethod;
			public string? AccountName { get; set; }
			public string? AccountNumber { get; set; }
			public string? BankName { get; set; }
			public string? QrContent { get; set; }
			public string? Note { get; set; }
		}
	}
}
