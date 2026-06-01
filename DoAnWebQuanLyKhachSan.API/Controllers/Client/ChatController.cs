using DoAnWebQuanLyKhachSan.API.Commons;
using DoAnWebQuanLyKhachSan.API.Helpers;
using DoAnWebQuanLyKhachSan.API.HubConfig;
using DoAnWebQuanLyKhachSan.Service;
using DoAnWebQuanLyKhachSan.Service.Dtos.Chat;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;

namespace DoAnWebQuanLyKhachSan.API.Controllers.Client
{
    [Route("api/client/chat")]
    public class ChatController : BaseController
    {
        private readonly ChatService _chatService;
        private readonly IHubContext<MessageHub> _hubContext;

        public ChatController(ChatService chatService, IHubContext<MessageHub> hubContext)
        {
            _chatService = chatService;
            _hubContext = hubContext;
        }

        [HttpGet("context")]
        public async Task<ApiResult<ChatClientContextDto>> GetContext()
        {
            var context = await _chatService.GetClientContextAsync(ResolveUserId(), ResolveGuestToken());
            if (context == null)
            {
                return Failure<ChatClientContextDto>(404, "Không tìm thấy thông tin hội thoại.");
            }

            return Success(context, "Lấy thông tin hội thoại thành công.");
        }

        [HttpGet("messages")]
        public async Task<ApiResult<List<ChatMessageDto>>> GetMessages()
        {
            return Success(await _chatService.GetClientMessagesAsync(ResolveUserId(), ResolveGuestToken()), "Lấy lịch sử chat thành công.");
        }

        [HttpPost("guest/bootstrap")]
        public async Task<ApiResult<ChatConversationBootstrapDto>> ResolveGuestConversation([FromBody] ChatGuestConversationResolveDto model)
        {
            if (ResolveUserId().HasValue)
            {
                return Failure<ChatConversationBootstrapDto>(400, "Người dùng đã đăng nhập không cần khởi tạo hội thoại guest.");
            }

            var guestToken = ResolveGuestToken();
            if (string.IsNullOrWhiteSpace(guestToken))
            {
                return Failure<ChatConversationBootstrapDto>(400, "Không tìm thấy guestToken để khởi tạo hội thoại.");
            }

            var result = await _chatService.ResolveGuestConversationAsync(guestToken, model);
            if (result == null)
            {
                return Failure<ChatConversationBootstrapDto>(400, "Thông tin guest không hợp lệ hoặc không thể khoi tạo hội thoại.");
            }

            var thread = await _chatService.GetAdminThreadByConversationKeyAsync(result.Context.ConversationKey);
            if (thread != null)
            {
                await _hubContext.Clients.Group("admins").SendAsync("ChatThreadUpdated", thread);
            }

            return Success(result, result.MatchedExistingConversation
                ? "Đã tìm thấy hội thoại cũ và nạp lại lịch sử chat."
                : "Đã tạo hội thoại mới cho khách vãng lai.");
        }

        [HttpPost("send")]
        public async Task<ApiResult<ChatMessageDto>> Send([FromBody] ChatSendMessageDto model)
        {
            if (string.IsNullOrWhiteSpace(model.Content))
            {
                return Failure<ChatMessageDto>(400, "Nội dung tin nhắn không được để trống.");
            }

            var message = await _chatService.SendCustomerMessageAsync(ResolveUserId(), ResolveGuestToken(), model.Content);
            if (message == null)
            {
                return Failure<ChatMessageDto>(404, "Không thể tạo hội thoại chat.");
            }

            return Success(message, "Gửi tin nhắn thành công.", 201);
        }

        [HttpPut("guest-profile")]
        public async Task<ApiResult<ChatClientContextDto>> UpdateGuestProfile([FromBody] ChatGuestProfileDto model)
        {
            var guestToken = ResolveGuestToken();
            if (string.IsNullOrWhiteSpace(guestToken))
            {
                return Failure<ChatClientContextDto>(400, "Không tìm thấy guestToken để cập nhật thông tin.");
            }

            var context = await _chatService.UpdateGuestProfileAsync(guestToken, model);
            if (context == null)
            {
                return Failure<ChatClientContextDto>(404, "Không tìm thấy hội thoại guest.");
            }

            return Success(context, "Cập nhật thông tin guest thành công.");
        }

        [HttpPost("request-verification")]
        public async Task<ApiResult<bool>> RequestGuestEmailVerification([FromBody] ChatVerificationRequestDto model)
        {
            var guestToken = ResolveGuestToken();
            if (string.IsNullOrWhiteSpace(guestToken))
            {
                return Failure<bool>(400, "Không tìm thấy guestToken để xác minh.");
            }

            var success = await _chatService.RequestGuestEmailVerificationAsync(guestToken, model.Email);
            if (!success)
            {
                return Failure<bool>(400, "Không thể gửi mã xác minh email.");
            }

            return Success(true, "Đã gửi mã xác minh email.");
        }

        [HttpPost("verify-email")]
        public async Task<ApiResult<ChatClientContextDto>> VerifyGuestEmail([FromBody] ChatVerificationConfirmDto model)
        {
            var guestToken = ResolveGuestToken();
            if (string.IsNullOrWhiteSpace(guestToken))
            {
                return Failure<ChatClientContextDto>(400, "Không tìm thấy guestToken để xác minh.");
            }

            var context = await _chatService.ConfirmGuestEmailVerificationAsync(guestToken, model.Code);
            if (context == null)
            {
                return Failure<ChatClientContextDto>(400, "Mã xác minh không hợp lệ hoặc đã hết hạn.");
            }

            return Success(context, "Xác minh email thành công.");
        }

        [HttpPut("seen")]
        public async Task<ApiResult<bool>> MarkAdminMessagesAsSeen()
        {
            await _chatService.MarkAdminMessagesAsSeenByCustomerAsync(ResolveUserId(), ResolveGuestToken());
            return Success(true, "Cập nhật trạng thái xem thành công.");
        }

        private int? ResolveUserId()
        {
            return User?.Identity?.IsAuthenticated == true ? UserIdentity.UserId : null;
        }

        private string? ResolveGuestToken()
        {
            return Request.Headers["X-Guest-Token"].FirstOrDefault()
                ?? Request.Query["guestToken"].FirstOrDefault();
        }
    }
}
