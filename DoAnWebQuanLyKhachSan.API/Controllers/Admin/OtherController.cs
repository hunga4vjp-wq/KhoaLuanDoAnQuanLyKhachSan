using DoAnWebQuanLyKhachSan.API.Commons;
using DoAnWebQuanLyKhachSan.API.Helpers;
using DoAnWebQuanLyKhachSan.Data.Entities;
using DoAnWebQuanLyKhachSan.Service;
using DoAnWebQuanLyKhachSan.Service.Dtos.Others;
using DoAnWebQuanLyKhachSan.Utils.Service;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DoAnWebQuanLyKhachSan.API.Controllers.Admin
{
	[Route("api/admin/other")]
	[Authorize]
	public class OtherController : BaseController
	{
		private readonly OtherService _otherService;

		/// <summary>
		/// Khởi tạo controller quản lý các danh mục khác.
		/// </summary>
		public OtherController(OtherService otherService)
		{
			_otherService = otherService;
		}

		/// <summary>
		/// Lấy danh sách dịch vụ khách sạn.
		/// </summary>
		[HttpGet("services")]
		[CustomAuthorize(PrivilegeList.ViewService, PrivilegeList.ManageService)]
		public async Task<ApiResult<PagingResult<ServiceGridDto>>> GetServices([FromQuery] ServiceGridPagingDto pagingModel)
		{
			return Success(await _otherService.GetServices(pagingModel), "Lấy danh sách dịch vụ thành công.");
		}

		/// <summary>
		/// Lấy chi tiết một dịch vụ khách sạn.
		/// </summary>
		[HttpGet("services/{id:int}")]
		[CustomAuthorize(PrivilegeList.ViewService, PrivilegeList.ManageService)]
		public async Task<ApiResult<ServiceDetailDto>> GetServiceById(int id)
		{
			var service = await _otherService.GetServiceById(id);
			if (service == null)
			{
				return Failure<ServiceDetailDto>(404, "Không tìm thấy dịch vụ.");
			}

			return Success(service, "Lấy chi tiết dịch vụ thành công.");
		}

		/// <summary>
		/// Tạo mới một dịch vụ khách sạn.
		/// </summary>
		[HttpPost("services")]
		[CustomAuthorize(PrivilegeList.ManageService)]
		public async Task<ApiResult<int>> CreateService([FromBody] ServiceCreateDto model)
		{
			if (!ModelState.IsValid)
			{
				return Failure<int>(400, "Dữ liệu tạo dịch vụ không hợp lệ.");
			}

			if (string.IsNullOrWhiteSpace(model.NameService))
			{
				return Failure<int>(400, "Tên dịch vụ không được để trống.");
			}

			var serviceId = await _otherService.CreateService(model);
			if (!serviceId.HasValue)
			{
				return Failure<int>(400, "Loại dịch vụ không hợp lệ.");
			}

			return Success(serviceId.Value, "Tạo dịch vụ thành công.", 201);
		}

		/// <summary>
		/// Cập nhật thông tin một dịch vụ khách sạn.
		/// </summary>
		[HttpPut("services/{id:int}")]
		[CustomAuthorize(PrivilegeList.ManageService)]
		public async Task<ApiResult<bool>> UpdateService(int id, [FromBody] ServiceUpdateDto model)
		{
			if (!ModelState.IsValid)
			{
				return Failure<bool>(400, "Dữ liệu cập nhật dịch vụ không hợp lệ.");
			}

			if (string.IsNullOrWhiteSpace(model.NameService))
			{
				return Failure<bool>(400, "Tên dịch vụ không được để trống.");
			}

			var updated = await _otherService.UpdateService(id, model);
			if (!updated.HasValue)
			{
				return Failure<bool>(404, "Không tìm thấy dịch vụ.");
			}

			if (!updated.Value)
			{
				return Failure<bool>(400, "Loại dịch vụ không hợp lệ.");
			}

			return Success(true, "Cập nhật dịch vụ thành công.");
		}

		/// <summary>
		/// Xóa một dịch vụ khách sạn.
		/// </summary>
		[HttpDelete("services/{id:int}")]
		[CustomAuthorize(PrivilegeList.ManageService)]
		public async Task<ApiResult<int>> DeleteService(int id)
		{
			var deletedId = await _otherService.DeleteService(id);
			if (!deletedId.HasValue)
			{
				return Failure<int>(404, "Không tìm thấy dịch vụ.");
			}

			if (deletedId.Value == -2)
			{
				return Failure<int>(400, "Không thể xóa dịch vụ đã phát sinh tồn kho hoặc hóa đơn.");
			}

			return Success(deletedId.Value, "Xóa dịch vụ thành công.");
		}

		/// <summary>
		/// Lấy danh sách loại dịch vụ mặc định như ăn uống, giặt là, spa, minibar.
		/// </summary>
		[HttpGet("service-types")]
		[CustomAuthorize(PrivilegeList.ViewService, PrivilegeList.ManageService)]
		public async Task<ApiResult<List<ServiceTypeDto>>> GetServiceTypes()
		{
			return Success(await _otherService.GetServiceTypes(), "Lấy danh sách loại dịch vụ thành công.");
		}
	}
}
