using AutoMapper;
using DoAnWebQuanLyKhachSan.Data;
using DoAnWebQuanLyKhachSan.Data.Entities;
using DoAnWebQuanLyKhachSan.Service.Dtos.Client.BookingHistories;
using DoAnWebQuanLyKhachSan.Utils.Service;

namespace DoAnWebQuanLyKhachSan.Service
{
    public class ClientBookingHistoryService
    {
        private readonly BaseService _baseService;

        public ClientBookingHistoryService(HotelManagementRepository repository, IMapper mapper)
        {
            _baseService = new BaseService(repository, mapper);
        }

        public async Task<PagingResult<ClientBookingHistoryDto>> GetBookingHistories(ClientBookingHistoryPagingDto query)
        {
            return await _baseService.FilterPagedAsync<ClientBookingHistoryView, ClientBookingHistoryDto>(query);
        }
    }
}
