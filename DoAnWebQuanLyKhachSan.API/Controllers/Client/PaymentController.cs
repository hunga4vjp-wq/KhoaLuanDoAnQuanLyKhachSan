using DoAnWebQuanLyKhachSan.API.Commons;
using DoAnWebQuanLyKhachSan.API.Helpers;
using DoAnWebQuanLyKhachSan.Service;
using DoAnWebQuanLyKhachSan.Service.Dtos.Client.Payments;
using DoAnWebQuanLyKhachSan.Service.Dtos.Payments;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DoAnWebQuanLyKhachSan.API.Controllers.Client
{
    [Route("api/client/payment")]
    [Authorize]
    public class PaymentController : BaseController
	{
		private readonly ClientPaymentService _clientPaymentService;

		public PaymentController(ClientPaymentService clientPaymentService)
		{
			_clientPaymentService = clientPaymentService;
		}

		[HttpGet("methods")]
		public async Task<ApiResult<List<PaymentMethodDto>>> GetPaymentMethods()
		{
			return Success(await _clientPaymentService.GetPaymentMethods(), "Lấy danh sách phương thức thanh toán thành công.");
		}

		[HttpGet("{id:int}")]
		public async Task<ApiResult<PaymentDetailDto>> GetPaymentById(int id)
		{
			var payment = await _clientPaymentService.GetPaymentById(id);
			if (payment == null)
			{
				return Failure<PaymentDetailDto>(404, "Không tìm thấy thanh toán.");
			}

			return Success(payment, "Lấy chi tiết thanh toán thành công.");
		}

		[HttpGet("checkout-options")]
		public async Task<ApiResult<List<PaymentDetailDto>>> GetCheckoutPayments()
		{
			return Success(await _clientPaymentService.GetCheckoutPayments(), "Lấy danh sách thanh toán cho checkout thành công.");
		}

		[HttpPost("online")]
		public async Task<ApiResult<ClientOnlinePaymentResultDto>> CreateOnlinePayment([FromBody] ClientOnlinePaymentCreateDto model)
		{
			if (!ModelState.IsValid || model.BookingId <= 0)
			{
				return Failure<ClientOnlinePaymentResultDto>(400, "Dữ liệu thanh toán online không hợp lệ.");
			}

			var invoiceId = await _clientPaymentService.CreateOnlinePayment(model);
			if (!invoiceId.HasValue)
			{
				return Failure<ClientOnlinePaymentResultDto>(404, "Không tìm thấy booking.");
			}

			if (invoiceId.Value == -2)
			{
				return Failure<ClientOnlinePaymentResultDto>(400, "Thông tin thanh toán không hợp lệ.");
			}

			if (invoiceId.Value == -3)
			{
				return Failure<ClientOnlinePaymentResultDto>(400, "Booking nay da co giao dich thanh toán.");
			}

			if (invoiceId.Value == -4)
			{
				return Failure<ClientOnlinePaymentResultDto>(400, "Phương thức thanh toán không hợp lệ.");
			}

			var result = await _clientPaymentService.GetOnlinePaymentResult(invoiceId.Value);
			if (result == null)
			{
				return Failure<ClientOnlinePaymentResultDto>(500, "Không thể tải kết quả thanh toán.");
			}

			return Success(result, "Thanh toán online thành công.", 201);
		}
	}
}
