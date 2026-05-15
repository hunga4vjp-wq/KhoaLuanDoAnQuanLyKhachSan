using AutoMapper;
using DoAnWebQuanLyKhachSan.Data;
using DoAnWebQuanLyKhachSan.Data.Entities;
using DoAnWebQuanLyKhachSan.Service.Dtos.Client.Reviews;
using DoAnWebQuanLyKhachSan.Utils.Service;
using Microsoft.EntityFrameworkCore;

namespace DoAnWebQuanLyKhachSan.Service
{
    public class ClientReviewService
    {
        private readonly HotelManagementRepository _repository;
        private readonly BaseService _baseService;

        public ClientReviewService(HotelManagementRepository repository, IMapper mapper)
        {
            _repository = repository;
            _baseService = new BaseService(repository, mapper);
        }

        public async Task<int?> SubmitReview(ClientReviewCreateDto model)
        {
            var booking = await GetDbContext().ClientBookingHistoryViews
                .AsNoTracking()
                .FirstOrDefaultAsync(x => x.BookingId == model.BookingId);
            if (booking == null)
            {
                return null;
            }

            if (string.Equals(booking.Status, "Upcoming", StringComparison.OrdinalIgnoreCase)
                || string.Equals(booking.Status, "Ongoing", StringComparison.OrdinalIgnoreCase))
            {
                return -2;
            }

            if (model.CustomerId.HasValue && booking.CustomerId != model.CustomerId.Value)
            {
                return -3;
            }

            if (!string.IsNullOrWhiteSpace(model.Phone))
            {
                if (!string.Equals(booking.CustomerPhone, model.Phone.Trim(), StringComparison.OrdinalIgnoreCase))
                {
                    return -3;
                }
            }

            var history = await GetDbContext().BookingHistories.FirstOrDefaultAsync(x => x.booking_id == model.BookingId);
            if (history == null)
            {
                history = new BookingHistory
                {
                    booking_id = booking.BookingId,
                    date_start = booking.DateStart,
                    date_end = booking.DateEnd,
                    total_payment = booking.TotalAmount,
                    feedback = model.Feedback.Trim()
                };

                GetDbContext().BookingHistories.Add(history);
            }
            else
            {
                history.feedback = model.Feedback.Trim();
            }

            await GetDbContext().SaveChangesAsync();
            return history.id;
        }

        public async Task<ClientReviewResultDto?> GetReviewResult(int bookingHistoryId)
        {
            return await _baseService.FindAsync<BookingHistory, ClientReviewResultDto>(x => x.BookingHistoryId == bookingHistoryId);
        }

        private HotelManagementContext GetDbContext()
        {
            return _repository.GetDbContext<HotelManagementContext>();
        }
    }
}
