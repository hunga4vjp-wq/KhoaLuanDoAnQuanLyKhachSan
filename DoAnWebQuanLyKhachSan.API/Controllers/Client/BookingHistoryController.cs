using DoAnWebQuanLyKhachSan.API.Commons;
using DoAnWebQuanLyKhachSan.API.Helpers;
using DoAnWebQuanLyKhachSan.Service;
using DoAnWebQuanLyKhachSan.Service.Dtos.Client.BookingHistories;
using Microsoft.AspNetCore.Mvc;

namespace DoAnWebQuanLyKhachSan.API.Controllers.Client
{
    [Route("api/client/booking-history")]
	public class BookingHistoryController : BaseController
	{
		private readonly ClientBookingHistoryService _clientBookingHistoryService;

		public BookingHistoryController(ClientBookingHistoryService clientBookingHistoryService)
		{
			_clientBookingHistoryService = clientBookingHistoryService;
		}

		[HttpGet]
		public async Task<ApiResult<List<ClientBookingHistoryDto>>> GetBookingHistories([FromQuery] ClientBookingHistoryQueryDto query)
		{
			if (!query.CustomerId.HasValue
				&& string.IsNullOrWhiteSpace(query.Phone)
				&& string.IsNullOrWhiteSpace(query.Mail))
			{
				return Failure<List<ClientBookingHistoryDto>>(400, "Can cung cap customerId, phone hoac mail de xem lich su booking.");
			}

			return Success(await _clientBookingHistoryService.GetBookingHistories(query), "Lay lich su booking thanh cong.");
		}
	}
}
