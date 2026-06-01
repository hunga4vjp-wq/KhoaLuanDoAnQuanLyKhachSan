using DoAnWebQuanLyKhachSan.API.Commons;
using DoAnWebQuanLyKhachSan.API.Helpers;
using DoAnWebQuanLyKhachSan.Data.Entities;
using DoAnWebQuanLyKhachSan.Service;
using DoAnWebQuanLyKhachSan.Service.Dtos.Chat;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DoAnWebQuanLyKhachSan.API.Controllers.Admin
{
    [Route("api/admin/chat")]
    [Authorize]
    public class ChatController : BaseController
    {
        private readonly ChatService _chatService;

        public ChatController(ChatService chatService)
        {
            _chatService = chatService;
        }

        [HttpGet("threads")]
        [CustomAuthorize(PrivilegeList.ViewCustomer, PrivilegeList.ManageCustomer)]
        public async Task<ApiResult<List<ChatThreadDto>>> GetThreads([FromQuery] string? keyword)
        {
            return Success(await _chatService.GetAdminThreadsAsync(keyword), "Lấy danh sách hội thoại thành công.");
        }

        [HttpGet("messages")]
        [CustomAuthorize(PrivilegeList.ViewCustomer, PrivilegeList.ManageCustomer)]
        public async Task<ApiResult<List<ChatMessageDto>>> GetMessages([FromQuery] string conversationKey)
        {
            return Success(await _chatService.GetAdminMessagesAsync(conversationKey), "Lấy lịch sử chat thành công.");
        }

        [HttpPost("send")]
        [CustomAuthorize(PrivilegeList.ManageCustomer)]
        public async Task<ApiResult<ChatMessageDto>> Send([FromBody] ChatSendMessageDto model)
        {
            if (string.IsNullOrWhiteSpace(model.Content))
            {
                return Failure<ChatMessageDto>(400, "Nội dung tin nhắn không được để trống.");
            }

            if (string.IsNullOrWhiteSpace(model.ConversationKey))
            {
                return Failure<ChatMessageDto>(400, "Cần cung cấp conversationKey để gửi tin nhắn.");
            }

            var message = await _chatService.SendAdminMessageAsync(UserIdentity.UserId, model.ConversationKey, model.Content);
            if (message == null)
            {
                return Failure<ChatMessageDto>(404, "Không tìm thấy hội thoại để gửi tin nhắn.");
            }

            return Success(message, "Gửi tin nhắn thành công.", 201);
        }

        [HttpPut("seen")]
        [CustomAuthorize(PrivilegeList.ManageCustomer)]
        public async Task<ApiResult<bool>> MarkCustomerMessagesAsSeen([FromQuery] string conversationKey)
        {
            await _chatService.MarkCustomerMessagesAsSeenByAdminAsync(conversationKey);
            return Success(true, "Cập nhật trạng thái xem thành công.");
        }
    }
}
