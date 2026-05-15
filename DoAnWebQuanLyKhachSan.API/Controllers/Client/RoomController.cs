using DoAnWebQuanLyKhachSan.API.Commons;
using DoAnWebQuanLyKhachSan.API.Helpers;
using DoAnWebQuanLyKhachSan.Service;
using DoAnWebQuanLyKhachSan.Service.Dtos.Client.Rooms;
using DoAnWebQuanLyKhachSan.Service.Dtos.Rooms;
using Microsoft.AspNetCore.Mvc;

namespace DoAnWebQuanLyKhachSan.API.Controllers.Client
{
    [Route("api/client/room")]
	public class RoomController : BaseController
	{
		private readonly ClientRoomService _clientRoomService;

		public RoomController(ClientRoomService clientRoomService)
		{
			_clientRoomService = clientRoomService;
		}

		[HttpGet]
		public async Task<ApiResult<List<ClientRoomDto>>> GetRooms([FromQuery] ClientRoomQueryDto query)
		{
			var rooms = await _clientRoomService.GetRooms(query);
			if (rooms == null)
			{
				return Failure<List<ClientRoomDto>>(400, "Khoang thoi gian tim phong khong hop le.");
			}

			return Success(rooms, "Lay danh sach phong thanh cong.");
		}

		[HttpGet("{id:int}")]
		public async Task<ApiResult<ClientRoomDto>> GetRoomById(int id)
		{
			var room = await _clientRoomService.GetRoomById(id);
			if (room == null)
			{
				return Failure<ClientRoomDto>(404, "Khong tim thay phong.");
			}

			return Success(room, "Lay chi tiet phong thanh cong.");
		}

		[HttpGet("types")]
		public async Task<ApiResult<List<RoomTypeDto>>> GetRoomTypes()
		{
			return Success(await _clientRoomService.GetRoomTypes(), "Lay danh sach loai phong thanh cong.");
		}
	}
}
