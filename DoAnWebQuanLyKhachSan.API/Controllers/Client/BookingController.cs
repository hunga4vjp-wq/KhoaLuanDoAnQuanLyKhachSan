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
				return Failure<ClientBookingDetailDto>(404, "Không tìm thấy đặt phòng.");
			}

			return Success(booking, "Lấy chi tiết đặt phòng thành công.");
		}

		[HttpGet("room-availability")]
		[AllowAnonymous]
		public async Task<ApiResult<ClientRoomAvailabilityDto>> CheckRoomAvailability([FromQuery] ClientRoomAvailabilityQueryDto model)
		{
			if (model.RoomId <= 0)
			{
				return Failure<ClientRoomAvailabilityDto>(400, "Phòng không hợp lệ.");
			}

			if (model.DateEnd.Date < model.DateStart.Date)
			{
				return Failure<ClientRoomAvailabilityDto>(400, "Ngày trả phòng phải lớn hơn hoặc bằng ngày nhận phòng.");
			}

			var result = await _clientBookingService.CheckRoomAvailability(model);
			if (result == null)
			{
				return Failure<ClientRoomAvailabilityDto>(404, "Không tìm thấy phòng.");
			}

			return Success(result, "Kiểm tra tình trạng phòng thành công.");
		}

		[HttpPost]
		[AllowAnonymous]
		public async Task<ApiResult<ClientBookingResultDto>> CreateBooking([FromBody] ClientBookingCreateDto model)
		{
			if (!ModelState.IsValid)
			{
				return Failure<ClientBookingResultDto>(400, "Dữ liệu đặt phòng không hợp lệ.");
			}

			if (string.IsNullOrWhiteSpace(model.FullName))
			{
				return Failure<ClientBookingResultDto>(400, "Tên khách hàng không được để trống.");
			}

			if (model.RoomId <= 0)
			{
				return Failure<ClientBookingResultDto>(400, "Phòng không hợp lệ.");
			}

			if (model.DateEnd.Date < model.DateStart.Date)
			{
				return Failure<ClientBookingResultDto>(400, "Ngày trả phòng phải lớn hơn hoặc bằng ngày nhận phòng.");
			}

			var bookingId = await _clientBookingService.CreateBooking(model);
			if (!bookingId.HasValue)
			{
				return Failure<ClientBookingResultDto>(500, "Không thể tạo đặt phòng.");
			}

			if (bookingId.Value == -2)
			{
				return Failure<ClientBookingResultDto>(404, "Không tìm thấy phòng.");
			}

			if (bookingId.Value == -3)
			{
				return Failure<ClientBookingResultDto>(400, "Voucher không hợp lệ hoac hết hạn.");
			}

			if (bookingId.Value == -4)
			{
				return Failure<ClientBookingResultDto>(400, "Phòng đã được đặt trong khoảng thời gian nay.");
			}

			var result = await _clientBookingService.GetBookingResult(bookingId.Value);
			if (result == null)
			{
				return Failure<ClientBookingResultDto>(500, "Không thể tải dữ liệu đặt phòng sau khi tạo.");
			}

			return Success(result, "Đặt phòng online thành công.", 201);
		}
	}
}
