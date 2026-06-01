using DoAnWebQuanLyKhachSan.API.Commons;
using DoAnWebQuanLyKhachSan.API.Helpers;
using DoAnWebQuanLyKhachSan.Service;
using DoAnWebQuanLyKhachSan.Service.Dtos.Bookings;
using DoAnWebQuanLyKhachSan.Service.Dtos.Client.Rooms;
using DoAnWebQuanLyKhachSan.Service.Dtos.Rooms;
using DoAnWebQuanLyKhachSan.Utils.Service;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DoAnWebQuanLyKhachSan.API.Controllers.Client
{
    [Route("api/client/room")]
    public class RoomController : BaseController
	{
		private readonly ClientRoomService _clientRoomService;
        private readonly BookingRoomService _bookingRoomService;

        public RoomController(ClientRoomService clientRoomService, BookingRoomService bookingRoomService)
		{
			_clientRoomService = clientRoomService;
			_bookingRoomService = bookingRoomService;
		}

		[HttpGet]
		public async Task<ApiResult<PagingResult<ClientRoomDto>>> GetRooms([FromQuery] ClientRoomPagingDto pagingModel)
		{
			var rooms = await _clientRoomService.GetRooms(pagingModel);
			if (rooms == null)
			{
				return Failure<PagingResult<ClientRoomDto>>(400, "Khoảng thời gian tìm phòng không hợp lệ.");
			}

			return Success(rooms, "Lấy danh sách phòng thành công.");
		}

		[HttpGet("{id:int}")]
		public async Task<ApiResult<ClientRoomDto>> GetRoomById(int id)
		{
			var room = await _clientRoomService.GetRoomById(id);
			if (room == null)
			{
				return Failure<ClientRoomDto>(404, "Không tìm thấy phòng.");
			}

			return Success(room, "Lấy chi tiết phòng thành công.");
		}

		[HttpGet("types")]
		public async Task<ApiResult<List<RoomTypeDto>>> GetRoomTypes()
		{
			return Success(await _clientRoomService.GetRoomTypes(), "Lấy danh sách loại phòng thành công.");
		}

		[HttpGet("featured-by-type")]
		public async Task<ApiResult<List<ClientRoomTypeGroupDto>>> GetFeaturedRoomsByType([FromQuery] int roomsPerType = 4)
		{
			return Success(await _clientRoomService.GetFeaturedRoomsByType(roomsPerType), "Lấy danh sách phòng nổi bật theo loại thành công.");
		}


        /// <summary>
        /// Kiểm tra danh sách phòng trống trong khoảng thời gian yêu cầu.
        /// </summary>
        [HttpGet("available-rooms")]
        public async Task<ApiResult<PagingResult<AvailableRoomDto>>> CheckAvailableRooms([FromQuery] AvailableRoomPagingDto pagingModel)
        {
            if (pagingModel.DateEnd.Date < pagingModel.DateStart.Date)
            {
                return Failure<PagingResult<AvailableRoomDto>>(400, "Khoảng thời gian kiểm tra phòng không hợp lệ.");
            }

            var rooms = await _bookingRoomService.CheckAvailableRoomsPaged(pagingModel);
            if (rooms == null)
            {
                return Failure<PagingResult<AvailableRoomDto>>(400, "Khoảng thời gian kiểm tra phòng không hợp lệ.");
            }

            return Success(rooms, "Kiểm tra phòng trong thành công.");
        }
    }
}
