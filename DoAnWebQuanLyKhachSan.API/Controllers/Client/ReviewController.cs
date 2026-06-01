using DoAnWebQuanLyKhachSan.API.Commons;
using DoAnWebQuanLyKhachSan.API.Helpers;
using DoAnWebQuanLyKhachSan.Service;
using DoAnWebQuanLyKhachSan.Service.Dtos.Client.Reviews;
using DoAnWebQuanLyKhachSan.Service.Dtos.Reviews;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DoAnWebQuanLyKhachSan.API.Controllers.Client
{
    [Route("api/client/review")]
    [Authorize]
    public class ReviewController : BaseController
	{
		private readonly ClientReviewService _clientReviewService;

		public ReviewController(ClientReviewService clientReviewService)
		{
			_clientReviewService = clientReviewService;
		}

        [HttpGet("room/{roomId:int}")]
		[AllowAnonymous]
        public async Task<ApiResult<List<ReviewGridDto>>> GetReviewsByRoom(int roomId, [FromQuery] int take = 10)
        {
            if (roomId <= 0)
            {
                return Failure<List<ReviewGridDto>>(400, "Mã phòng không hợp lệ.");
            }

            return Success(await _clientReviewService.GetReviewsByRoom(roomId, take), "Lấy review theo phòng thành công.");
        }

		[HttpPost]
		public async Task<ApiResult<ClientReviewResultDto>> SubmitReview([FromBody] ClientReviewCreateDto model)
		{
			if (!ModelState.IsValid || model.BookingId <= 0 || model.Rating < 1m || model.Rating > 5m || string.IsNullOrWhiteSpace(model.Feedback))
			{
				return Failure<ClientReviewResultDto>(400, "Dữ liệu đánh giá không hợp lệ.");
			}

			var historyId = await _clientReviewService.SubmitReview(model);
			if (!historyId.HasValue)
			{
				return Failure<ClientReviewResultDto>(404, "Không tìm thấy booking.");
			}

			if (historyId.Value == -2)
			{
				return Failure<ClientReviewResultDto>(400, "Chỉ có thể đánh giá sau khi kỳ nghỉ kết thúc.");
			}

			if (historyId.Value == -3)
			{
				return Failure<ClientReviewResultDto>(403, "Thông tin xác thực khách hàng không khớp với booking.");
			}

			var result = await _clientReviewService.GetReviewResult(historyId.Value);
			if (result == null)
			{
				return Failure<ClientReviewResultDto>(500, "Không thể tải lại nội dung đánh giá.");
			}

			return Success(result, "Gửi đánh giá thành công.", 201);
		}
	}
}
