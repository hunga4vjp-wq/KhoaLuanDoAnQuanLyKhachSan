using AutoMapper;
using DoAnWebQuanLyKhachSan.Data;
using DoAnWebQuanLyKhachSan.Data.Entities;
using DoAnWebQuanLyKhachSan.Service.Dtos.Client.Rooms;
using DoAnWebQuanLyKhachSan.Service.Dtos.Rooms;
using DoAnWebQuanLyKhachSan.Utils.Service;
using Microsoft.EntityFrameworkCore;

namespace DoAnWebQuanLyKhachSan.Service
{
	public class ClientRoomService
	{
		private readonly HotelManagementRepository _repository;
		private readonly BaseService _baseService;
		private readonly IMapper _mapper;

		public ClientRoomService(HotelManagementRepository repository, IMapper mapper)
		{
			_repository = repository;
			_baseService = new BaseService(repository, mapper);
			_mapper = mapper;
		}

		public async Task<List<ClientRoomDto>?> GetRooms(ClientRoomQueryDto query)
		{
			query ??= new ClientRoomQueryDto();

			if (query.DateStart.HasValue && query.DateEnd.HasValue && query.DateEnd.Value.Date < query.DateStart.Value.Date)
			{
				return null;
			}

			var rooms = GetDbContext().RoomGridViews.AsNoTracking().AsQueryable();

			if (!string.IsNullOrWhiteSpace(query.Keyword))
			{
				var keyword = query.Keyword.Trim();
				rooms = rooms.Where(x => x.RoomName.Contains(keyword) || x.RoomTypeName.Contains(keyword));
			}

			if (!string.IsNullOrWhiteSpace(query.RoomTypeId))
			{
				rooms = rooms.Where(x => x.RoomTypeId == query.RoomTypeId);
			}

			if (query.MinPrice.HasValue)
			{
				rooms = rooms.Where(x => x.Price.HasValue && x.Price.Value >= query.MinPrice.Value);
			}

			if (query.MaxPrice.HasValue)
			{
				rooms = rooms.Where(x => x.Price.HasValue && x.Price.Value <= query.MaxPrice.Value);
			}

			var items = await rooms.OrderBy(x => x.RoomName).ToListAsync();
			var bookedRoomIds = new HashSet<int>();

			if (query.DateStart.HasValue && query.DateEnd.HasValue)
			{
				var ids = await GetDbContext().RoomBookingScheduleViews
					.AsNoTracking()
					.Where(x => x.DateStart.HasValue
						&& x.DateEnd.HasValue
						&& x.DateStart.Value.Date <= query.DateEnd.Value.Date
						&& query.DateStart.Value.Date <= x.DateEnd.Value.Date)
					.Select(x => x.RoomId)
					.Distinct()
					.ToListAsync();

				bookedRoomIds = ids.ToHashSet();
			}

			var results = items.Select(x =>
			{
				var dto = _mapper.Map<ClientRoomDto>(x);
				dto.IsAvailable = !bookedRoomIds.Contains(x.Id);
				return dto;
			}).ToList();

			if (query.DateStart.HasValue && query.DateEnd.HasValue && query.OnlyAvailable)
			{
				results = results.Where(x => x.IsAvailable).ToList();
			}

			return results;
		}

		public async Task<ClientRoomDto?> GetRoomById(int id)
		{
			var room = await _baseService.FindAsync<RoomGridView, ClientRoomDto>(x => x.Id == id);
			if (room == null)
			{
				return null;
			}

			room.IsAvailable = true;
			return room;
		}

		public async Task<List<RoomTypeDto>> GetRoomTypes()
		{
			return await _baseService.All<RoomType, RoomTypeDto>().OrderBy(x => x.Name).ToListAsync();
		}

		private HotelManagementContext GetDbContext()
		{
			return _repository.GetDbContext<HotelManagementContext>();
		}
	}
}
