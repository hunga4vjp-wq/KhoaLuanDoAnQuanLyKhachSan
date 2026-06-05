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
        [AllowAnonymous]
        public async Task<ApiResult<ClientBookingDetailDto>> GetBookingById(int id)
        {
            var accessResult = await _clientBookingService.CanAccessBookingAsync(id, ResolveCurrentUserId(), ResolveGuestAccessToken());
            if (!accessResult.HasValue)
            {
                return Failure<ClientBookingDetailDto>(404, "Khong tim thay dat phong.");
            }

            if (!accessResult.Value)
            {
                return Failure<ClientBookingDetailDto>(403, "Ban khong co quyen truy cap dat phong nay.");
            }

            var booking = await _clientBookingService.GetBookingById(id);
            if (booking == null)
            {
                return Failure<ClientBookingDetailDto>(404, "Khong tim thay dat phong.");
            }

            return Success(booking, "Lay chi tiet dat phong thanh cong.");
        }

        [HttpGet("room-availability")]
        [AllowAnonymous]
        public async Task<ApiResult<ClientRoomAvailabilityDto>> CheckRoomAvailability([FromQuery] ClientRoomAvailabilityQueryDto model)
        {
            if (model.RoomId <= 0)
            {
                return Failure<ClientRoomAvailabilityDto>(400, "Phong khong hop le.");
            }

            if (model.DateEnd.Date < model.DateStart.Date)
            {
                return Failure<ClientRoomAvailabilityDto>(400, "Ngay tra phong phai lon hon hoac bang ngay nhan phong.");
            }

            var result = await _clientBookingService.CheckRoomAvailability(model);
            if (result == null)
            {
                return Failure<ClientRoomAvailabilityDto>(404, "Khong tim thay phong.");
            }

            return Success(result, "Kiem tra tinh trang phong thanh cong.");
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

            var bookingId = await _clientBookingService.CreateBooking(model, ResolveCurrentUserId());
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

            var bookingEntity = await _clientBookingService.GetBookingEntityById(bookingId.Value);
            if (bookingEntity != null)
            {
                result.GuestFullName = bookingEntity.guest_full_name;
                result.GuestEmail = bookingEntity.guest_email;
                result.GuestAccessToken = bookingEntity.guest_access_token;
                result.BookingExpire = bookingEntity.booking_expire;
                result.BookingStatus = bookingEntity.booking_status;
            }

            return Success(result, "Dat phong online thanh cong.", 201);
        }

        [HttpPost("{id:int}/cancel")]
        [AllowAnonymous]
        public async Task<ApiResult<bool>> CancelBooking(int id)
        {
            var cancelResult = await _clientBookingService.CancelBookingAsync(id, ResolveCurrentUserId(), ResolveGuestAccessToken());
            if (!cancelResult.HasValue)
            {
                return Failure<bool>(404, "Khong tim thay dat phong.");
            }

            if (cancelResult.Value == -2)
            {
                return Failure<bool>(403, "Ban khong co quyen huy dat phong nay.");
            }

            if (cancelResult.Value == -3)
            {
                return Failure<bool>(400, "Booking da co giao dich thanh toan nen khong the huy.");
            }

            if (cancelResult.Value == -4)
            {
                return Failure<bool>(400, "Booking da bi huy truoc do.");
            }

            return Success(true, "Huy dat phong thanh cong.");
        }

        private int ResolveCurrentUserId()
        {
            return User?.Identity?.IsAuthenticated == true ? UserIdentity.UserId : 0;
        }

        private string? ResolveGuestAccessToken()
        {
            return Request.Headers["X-Guest-Access-Token"].FirstOrDefault();
        }
    }
}
