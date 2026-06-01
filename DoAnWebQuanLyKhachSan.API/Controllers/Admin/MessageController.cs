using DoAnWebQuanLyKhachSan.API.Commons;
using DoAnWebQuanLyKhachSan.API.Helpers;
using DoAnWebQuanLyKhachSan.Data.Entities;
using DoAnWebQuanLyKhachSan.Service;
using DoAnWebQuanLyKhachSan.Service.Dtos.Messages;
using DoAnWebQuanLyKhachSan.Utils.Service;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DoAnWebQuanLyKhachSan.API.Controllers.Admin
{
    [Route("api/admin/message")]
    [Authorize]
    public class MessageController : BaseController
    {
        private readonly MessageService _messageService;

        public MessageController(MessageService messageService)
        {
            _messageService = messageService;
        }

        [HttpGet]
        [CustomAuthorize(PrivilegeList.ViewCustomer, PrivilegeList.ManageCustomer)]
        public async Task<ApiResult<PagingResult<MessageGridDto>>> GetMessages([FromQuery] MessageGridPagingDto pagingModel)
        {
            return Success(await _messageService.GetMessages(pagingModel), "Lấy danh sách tin nhắn thành công.");
        }

        [HttpGet("{id:int}")]
        [CustomAuthorize(PrivilegeList.ViewCustomer, PrivilegeList.ManageCustomer)]
        public async Task<ApiResult<MessageDetailDto>> GetMessageById(int id)
        {
            var message = await _messageService.GetMessageById(id);
            if (message == null)
            {
                return Failure<MessageDetailDto>(404, "Không tìm thấy tin nhắn.");
            }

            return Success(message, "Lấy chi tiết tin nhắn thành công.");
        }

        [HttpPost]
        [CustomAuthorize(PrivilegeList.ManageCustomer)]
        public async Task<ApiResult<int>> CreateMessage([FromBody] MessageCreateDto model)
        {
            if (!ModelState.IsValid)
            {
                return Failure<int>(400, "Dữ liệu tạo tin nhắn không hợp lệ.");
            }

            if (string.IsNullOrWhiteSpace(model.CustomerName))
            {
                return Failure<int>(400, "Tên khách hàng không được để trống.");
            }

            if (model.CustomerId.GetValueOrDefault() <= 0 && string.IsNullOrWhiteSpace(model.GuestToken))
            {
                return Failure<int>(400, "Cần cung cấp CustomerId hoặc GuestToken để xác định hội thoại.");
            }

            if (string.IsNullOrWhiteSpace(model.Content))
            {
                return Failure<int>(400, "Nội dung tin nhắn không được để trống.");
            }

            var messageId = await _messageService.CreateMessage(model);
            return Success(messageId, "Tạo tin nhắn thành công.", 201);
        }

        [HttpPut("{id:int}")]
        [CustomAuthorize(PrivilegeList.ManageCustomer)]
        public async Task<ApiResult<bool>> UpdateMessage(int id, [FromBody] MessageUpdateDto model)
        {
            if (!ModelState.IsValid)
            {
                return Failure<bool>(400, "Dữ liệu cập nhật tin nhắn không hợp lệ.");
            }

            if (string.IsNullOrWhiteSpace(model.CustomerName))
            {
                return Failure<bool>(400, "Tên khách hàng không được để trống.");
            }

            if (model.CustomerId.GetValueOrDefault() <= 0 && string.IsNullOrWhiteSpace(model.GuestToken))
            {
                return Failure<bool>(400, "Cần cung cấp CustomerId hoặc GuestToken để xác định hội thoại.");
            }

            if (string.IsNullOrWhiteSpace(model.Content))
            {
                return Failure<bool>(400, "Nội dung tin nhắn không được để trống.");
            }

            var success = await _messageService.UpdateMessage(id, model);
            if (!success)
            {
                return Failure<bool>(404, "Không tìm thấy tin nhắn.");
            }

            return Success(true, "Cập nhật tin nhắn thành công.");
        }

        [HttpPut("{id:int}/seen")]
        [CustomAuthorize(PrivilegeList.ManageCustomer)]
        public async Task<ApiResult<bool>> UpdateSeenStatus(int id, [FromBody] MessageSeenUpdateDto model)
        {
            var success = await _messageService.UpdateSeenStatus(id, model.Seen);
            if (!success)
            {
                return Failure<bool>(404, "Không tìm thấy tin nhắn.");
            }

            return Success(true, "Cập nhật trạng thái xem thành công.");
        }

        [HttpDelete("{id:int}")]
        [CustomAuthorize(PrivilegeList.ManageCustomer)]
        public async Task<ApiResult<int>> DeleteMessage(int id)
        {
            var deletedId = await _messageService.DeleteMessage(id);
            if (!deletedId.HasValue)
            {
                return Failure<int>(404, "Không tìm thấy tin nhắn.");
            }

            return Success(deletedId.Value, "Xóa tin nhắn thành công.");
        }
    }
}
