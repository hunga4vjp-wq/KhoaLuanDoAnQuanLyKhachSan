using DoAnWebQuanLyKhachSan.API.Commons;
using DoAnWebQuanLyKhachSan.API.Helpers;
using DoAnWebQuanLyKhachSan.Service;
using DoAnWebQuanLyKhachSan.Service.Dtos.Client.Bookings;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DoAnWebQuanLyKhachSan.API.Controllers.Client
{
    [Route("api/client/booking")]
    [Authorize]
    public class BookingController : BaseController
	{
		private readonly ClientBookingService _clientBookingService;

		public BookingController(ClientBookingService clientBookingService)
		{
			_clientBookingService = clientBookingService;
		}

		[HttpGet("{id:int}")]
		public async Task<ApiResult<ClientBookingDetailDto>> GetBookingById(int id)
		{
			var booking = await _clientBookingService.GetBookingById(id);
			if (booking == null)
			{
				return Failure<ClientBookingDetailDto>(404, "Khong tim thay dat phong.");
			}

			return Success(booking, "Lay chi tiet dat phong thanh cong.");
		}

		[HttpPost]
		[AllowAnonymous]
		public async Task<ApiResult<ClientBookingResultDto>> CreateBooking([FromBody] ClientBookingCreateDto model)
		{
			if (!ModelState.IsValid)
			{
				return Failure<ClientBookingResultDto>(400, "Du lieu dat phong khong hop le.");
			}

			if (string.IsNullOrWhiteSpace(model.FullName))
			{
				return Failure<ClientBookingResultDto>(400, "Ten khach hang khong duoc de trong.");
			}

			if (model.RoomId <= 0)
			{
				return Failure<ClientBookingResultDto>(400, "Phong khong hop le.");
			}

			if (model.DateEnd.Date < model.DateStart.Date)
			{
				return Failure<ClientBookingResultDto>(400, "Ngay tra phong phai lon hon hoac bang ngay nhan phong.");
			}

			var bookingId = await _clientBookingService.CreateBooking(model);
			if (!bookingId.HasValue)
			{
				return Failure<ClientBookingResultDto>(500, "Khong the tao dat phong.");
			}

			if (bookingId.Value == -2)
			{
				return Failure<ClientBookingResultDto>(404, "Khong tim thay phong.");
			}

			if (bookingId.Value == -3)
			{
				return Failure<ClientBookingResultDto>(400, "Voucher khong hop le hoac het han.");
			}

			if (bookingId.Value == -4)
			{
				return Failure<ClientBookingResultDto>(400, "Phong da duoc dat trong khoang thoi gian nay.");
			}

			var result = await _clientBookingService.GetBookingResult(bookingId.Value);
			if (result == null)
			{
				return Failure<ClientBookingResultDto>(500, "Khong the tai du lieu dat phong sau khi tao.");
			}

			return Success(result, "Dat phong online thanh cong.", 201);
		}
	}
}
