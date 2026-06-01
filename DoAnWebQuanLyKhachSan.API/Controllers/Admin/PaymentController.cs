using DoAnWebQuanLyKhachSan.API.Commons;
using DoAnWebQuanLyKhachSan.API.Helpers;
using DoAnWebQuanLyKhachSan.Data.Entities;
using DoAnWebQuanLyKhachSan.Service;
using DoAnWebQuanLyKhachSan.Service.Dtos.Payments;
using DoAnWebQuanLyKhachSan.Utils.Service;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DoAnWebQuanLyKhachSan.API.Controllers.Admin
{
	[Route("api/admin/payment")]
	[Authorize]
	public class PaymentController : BaseController
	{
		private readonly PaymentService _paymentService;

		/// <summary>
		/// Khởi tạo controller quản lý thanh toán.
		/// </summary>
		public PaymentController(PaymentService paymentService)
		{
			_paymentService = paymentService;
		}

		/// <summary>
		/// Lấy danh sách thanh toán.
		/// </summary>
		[HttpGet]
		[CustomAuthorize(PrivilegeList.ViewPayment, PrivilegeList.ManagePayment)]
		public async Task<ApiResult<PagingResult<PaymentGridDto>>> GetPayments([FromQuery] PaymentGridPagingDto pagingModel)
		{
			return Success(await _paymentService.GetPayments(pagingModel), "Lấy danh sách thanh toán thành công.");
		}

		/// <summary>
		/// Lấy chi tiết một thanh toán.
		/// </summary>
		[HttpGet("{id:int}")]
		[CustomAuthorize(PrivilegeList.ViewPayment, PrivilegeList.ManagePayment)]
		public async Task<ApiResult<PaymentDetailDto>> GetPaymentById(int id)
		{
			var payment = await _paymentService.GetPaymentById(id);
			if (payment == null)
			{
				return Failure<PaymentDetailDto>(404, "Không tìm thấy thanh toán.");
			}

			return Success(payment, "Lấy chi tiết thanh toán thành công.");
		}

		/// <summary>
		/// Tạo mới một thanh toán.
		/// </summary>
		[HttpPost]
		[CustomAuthorize(PrivilegeList.ManagePayment)]
		public async Task<ApiResult<int>> CreatePayment([FromBody] PaymentCreateDto model)
		{
			if (!ModelState.IsValid)
			{
				return Failure<int>(400, "Dữ liệu tạo thanh toán không hợp lệ.");
			}

			var result = await _paymentService.CreatePayment(model);
			if (!result.HasValue)
			{
				return Failure<int>(400, "Phương thức thanh toán không hợp lệ.");
			}

			if (result.Value == -2)
			{
				return Failure<int>(400, "Thông tin thanh toán không hợp lệ với phương thức đã chon.");
			}

			return Success(result.Value, "Tạo thanh toán thành công.", 201);
		}

		/// <summary>
		/// Cập nhật thông tin thanh toán.
		/// </summary>
		[HttpPut("{id:int}")]
		[CustomAuthorize(PrivilegeList.ManagePayment)]
		public async Task<ApiResult<bool>> UpdatePayment(int id, [FromBody] PaymentUpdateDto model)
		{
			if (!ModelState.IsValid)
			{
				return Failure<bool>(400, "Dữ liệu cập nhật thanh toán không hợp lệ.");
			}

			var updated = await _paymentService.UpdatePayment(id, model);
			if (!updated.HasValue)
			{
				return Failure<bool>(404, "Không tìm thấy thanh toán.");
			}

			if (!updated.Value)
			{
				return Failure<bool>(400, "Thông tin thanh toán không hợp lệ.");
			}

			return Success(true, "Cập nhật thanh toán thành công.");
		}

		/// <summary>
		/// Xóa một thanh toán.
		/// </summary>
		[HttpDelete("{id:int}")]
		[CustomAuthorize(PrivilegeList.ManagePayment)]
		public async Task<ApiResult<int>> DeletePayment(int id)
		{
			var deletedId = await _paymentService.DeletePayment(id);
			if (!deletedId.HasValue)
			{
				return Failure<int>(404, "Không tìm thấy thanh toán.");
			}

			if (deletedId.Value == -2)
			{
				return Failure<int>(400, "Không thể xóa thanh toán đã được gán vào hóa đơn.");
			}

			return Success(deletedId.Value, "Xóa thanh toán thành công.");
		}

		/// <summary>
		/// Lấy danh sách phương thức thanh toán.
		/// </summary>
		[HttpGet("methods")]
		[CustomAuthorize(PrivilegeList.ViewPayment, PrivilegeList.ManagePayment)]
		public async Task<ApiResult<List<PaymentMethodDto>>> GetPaymentMethods()
		{
			return Success(await _paymentService.GetPaymentMethods(), "Lấy danh sách phương thức thanh toán thành công.");
		}

		/// <summary>
		/// Lấy dữ liệu QR Code cho thanh toán chuyển khoản hoặc QR.
		/// </summary>
		[HttpGet("{id:int}/qr")]
		[CustomAuthorize(PrivilegeList.ViewPayment, PrivilegeList.ManagePayment)]
		public async Task<ApiResult<PaymentQrDto>> GetPaymentQr(int id)
		{
			var qr = await _paymentService.GetPaymentQr(id);
			if (qr == null)
			{
				return Failure<PaymentQrDto>(404, "Không tìm thấy thanh toán.");
			}

			return Success(qr, "Lấy dữ liệu QR thành công.");
		}
	}
}
