using DoAnWebQuanLyKhachSan.API.Commons;
using DoAnWebQuanLyKhachSan.API.Helpers;
using DoAnWebQuanLyKhachSan.Data.Entities;
using DoAnWebQuanLyKhachSan.Service;
using DoAnWebQuanLyKhachSan.Service.Dtos.Rooms;
using DoAnWebQuanLyKhachSan.Utils.Service;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DoAnWebQuanLyKhachSan.API.Controllers.Admin
{
	[Route("api/admin/room")]
	[Authorize]
	public class RoomController : BaseController
	{
		private readonly RoomService _roomService;

		/// <summary>
		/// Khoi tạo controller quản lý phòng.
		/// </summary>
		public RoomController(RoomService roomService)
		{
			_roomService = roomService;
		}

		/// <summary>
		/// Lấy danh sách phòng theo bộ lọc phân trang.
		/// </summary>
		[HttpGet]
		[CustomAuthorize(PrivilegeList.ViewRoom, PrivilegeList.ManageRoom)]
		public async Task<ApiResult<PagingResult<RoomGridDto>>> GetRooms([FromQuery] RoomGridPagingDto pagingModel)
		{
			return Success(await _roomService.GetRooms(pagingModel), "Lấy danh sách phòng thành công.");
		}

		/// <summary>
		/// Lấy toàn bộ danh sách phòng.
		/// </summary>
		[HttpGet("all")]
		[CustomAuthorize(PrivilegeList.ViewRoom, PrivilegeList.ManageRoom)]
		public async Task<ApiResult<List<RoomGridDto>>> GetAllRooms()
		{
			return Success(await _roomService.GetAllRooms(), "Lấy toàn bộ danh sách phòng thành công.");
		}

		/// <summary>
		/// Lấy thông tin chi tiết của một phòng.
		/// </summary>
		[HttpGet("{id:int}")]
		[CustomAuthorize(PrivilegeList.ViewRoom, PrivilegeList.ManageRoom)]
		public async Task<ApiResult<RoomDetailDto>> GetRoomById(int id)
		{
			var room = await _roomService.GetRoomById(id);
			if (room == null)
			{
				return Failure<RoomDetailDto>(404, "Không tìm thấy phòng.");
			}

			return Success(room, "Lấy thông tin phòng thành công.");
		}

		/// <summary>
		/// Tạo mới một phòng.
		/// </summary>
		[HttpPost]
		[CustomAuthorize(PrivilegeList.ManageRoom)]
		public async Task<ApiResult<int>> CreateRoom([FromBody] RoomCreateDto model)
		{
			if (!ModelState.IsValid)
			{
				return Failure<int>(400, "Dữ liệu đầu vào không hợp lệ.");
			}

			if (string.IsNullOrWhiteSpace(model.RoomName))
			{
				return Failure<int>(400, "Tên phòng không được để trống.");
			}

			var roomId = await _roomService.CreateRoom(model);
			if (roomId.HasValue)
			{
				if (roomId == -1)
				{
					return Failure<int>(400, "Tên phòng da tồn tại trong hệ thống. Vui lòng đặt tên khác.");
				}
				if (roomId == -2)
				{
					return Failure<int>(400, "Loại phòng không tồn tại.");
				}
				if (roomId == -3)
				{
					return Failure<int>(400, "Trạng thái phòng không tồn tại.");
				}
			}

			return Success(roomId.Value, "Tạo phòng thành công.", 201);
		}

		/// <summary>
		/// Cập nhật thông tin phòng theo id.
		/// </summary>
		[HttpPut("{id:int}")]
		[CustomAuthorize(PrivilegeList.ManageRoom)]
		public async Task<ApiResult<bool>> UpdateRoom(int id, [FromBody] RoomUpdateDto model)
		{
			if (!ModelState.IsValid)
			{
				return Failure<bool>(400, "Dữ liệu cập nhật phòng không hợp lệ.");
			}

			if (string.IsNullOrWhiteSpace(model.RoomName))
			{
				return Failure<bool>(400, "Tên phòng không được để trống.");
			}

			var updated = await _roomService.UpdateRoom(id, model);
			if (!updated.HasValue)
			{
				return Failure<bool>(404, "Không tìm thấy phòng.");
			}

			if (!updated.Value)
			{
				return Failure<bool>(400, "Loại phòng hoặc trạng thái phòng không hợp lệ.");
			}

			return Success(true, "Cập nhật phòng thành công.");
		}

		/// <summary>
		/// Cập nhật trạng thái phòng theo id.
		/// </summary>
		[HttpPut("{id:int}/status")]
		[CustomAuthorize(PrivilegeList.ManageRoom)]
		public async Task<ApiResult<bool>> UpdateRoomStatus(int id, [FromBody] RoomStatusUpdateDto model)
		{
			var updated = await _roomService.UpdateRoomStatus(id, model.RoomStatusId);
			if (!updated.HasValue)
			{
				return Failure<bool>(404, "Không tìm thấy phòng.");
			}

			if (!updated.Value)
			{
				return Failure<bool>(400, "Trạng thái phòng không hợp lệ.");
			}

			return Success(true, "Cập nhật trạng thái phòng thành công.");
		}

		/// <summary>
		/// Xóa mot phòng theo id.
		/// </summary>
		[HttpDelete("{id:int}")]
		[CustomAuthorize(PrivilegeList.ManageRoom)]
		public async Task<ApiResult<int>> DeleteRoom(int id)
		{
			var deletedId = await _roomService.DeleteRoom(id);
			if (!deletedId.HasValue)
			{
				return Failure<int>(404, "Không tìm thấy phòng.");
			}

			return Success(deletedId.Value, "Xóa phòng thành công.");
		}

		/// <summary>
		/// Lấy danh sách loại phòng.
		/// </summary>
		[HttpGet("types")]
		[CustomAuthorize(PrivilegeList.ViewRoom, PrivilegeList.ManageRoom)]
		public async Task<ApiResult<List<RoomTypeDto>>> GetRoomTypes()
		{
			return Success(await _roomService.GetRoomTypes(), "Lấy danh sách loại phòng thành công.");
		}

		[HttpPost("types")]
		[CustomAuthorize(PrivilegeList.ManageRoom)]
		public async Task<ApiResult<string>> CreateRoomType([FromBody] RoomTypeCreateDto model)
		{
			if (!ModelState.IsValid)
			{
				return Failure<string>(400, "Dữ liệu tạo loại phòng không hợp lệ.");
			}

			if (string.IsNullOrWhiteSpace(model.Id))
			{
				return Failure<string>(400, "Mã loại phòng không được để trống.");
			}

			if (string.IsNullOrWhiteSpace(model.Details))
			{
				return Failure<string>(400, "Tên loại phòng không được để trống.");
			}

			var roomTypeId = await _roomService.CreateRoomType(model);
			if (string.IsNullOrWhiteSpace(roomTypeId))
			{
				return Failure<string>(400, "Ma loại phòng da tồn tại.");
			}

			return Success(roomTypeId, "Tạo loại phòng thành công.", 201);
		}

		[HttpPut("types/{id}")]
		[CustomAuthorize(PrivilegeList.ManageRoom)]
		public async Task<ApiResult<bool>> UpdateRoomType(string id, [FromBody] RoomTypeUpdateDto model)
		{
			if (!ModelState.IsValid)
			{
				return Failure<bool>(400, "Dữ liệu cập nhật loại phòng không hợp lệ.");
			}

			if (string.IsNullOrWhiteSpace(model.Details))
			{
				return Failure<bool>(400, "Tên loại phòng không được để trống.");
			}

			var updated = await _roomService.UpdateRoomType(id, model);
			if (!updated.HasValue)
			{
				return Failure<bool>(404, "Không tìm thấy loại phòng.");
			}

			return Success(true, "Cập nhật loại phòng thành công.");
		}

		[HttpDelete("types/{id}")]
		[CustomAuthorize(PrivilegeList.ManageRoom)]
		public async Task<ApiResult<string>> DeleteRoomType(string id)
		{
			var deletedId = await _roomService.DeleteRoomType(id);
			if (deletedId == null)
			{
				return Failure<string>(404, "Không tìm thấy loại phòng.");
			}

			if (deletedId == "-2")
			{
				return Failure<string>(400, "Loại phòng đang được sử dụng bởi phòng, không thể xóa.");
			}

			return Success(deletedId, "Xóa loại phòng thành công.");
		}

		/// <summary>
		/// Lấy danh sách trạng thái phòng.
		/// </summary>
		[HttpGet("statuses")]
		[CustomAuthorize(PrivilegeList.ViewRoom, PrivilegeList.ManageRoom)]
		public async Task<ApiResult<List<RoomStatusDto>>> GetRoomStatuses()
		{
			return Success(await _roomService.GetRoomStatuses(), "Lấy danh sách trạng thái phòng thành công.");
		}
	}
}
