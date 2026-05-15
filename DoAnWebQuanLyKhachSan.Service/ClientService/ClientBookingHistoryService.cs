using AutoMapper;
using DoAnWebQuanLyKhachSan.Data;
using DoAnWebQuanLyKhachSan.Data.Entities;
using DoAnWebQuanLyKhachSan.Service.Dtos.Client.BookingHistories;
using DoAnWebQuanLyKhachSan.Utils.Service;
using Microsoft.EntityFrameworkCore;

namespace DoAnWebQuanLyKhachSan.Service
{
    public class ClientBookingHistoryService
    {
        private readonly BaseService _baseService;

        public ClientBookingHistoryService(HotelManagementRepository repository, IMapper mapper)
        {
            _baseService = new BaseService(repository, mapper);
        }

        public async Task<List<ClientBookingHistoryDto>> GetBookingHistories(ClientBookingHistoryQueryDto query)
        {
            query ??= new ClientBookingHistoryQueryDto();

            var items = _baseService.All<ClientBookingHistoryView, ClientBookingHistoryDto>().AsQueryable();

            if (query.CustomerId.HasValue)
            {
                items = items.Where(x => x.CustomerId == query.CustomerId);
            }
            
            if (!string.IsNullOrWhiteSpace(query.Phone))
            {
                var phone = query.Phone.Trim();
                items = items.Where(x => x.CustomerPhone == phone);
            }

            return await items
                .OrderByDescending(x => x.DateStart)
                .ThenByDescending(x => x.DateBooking)
                .ToListAsync();
        }
    }
}
