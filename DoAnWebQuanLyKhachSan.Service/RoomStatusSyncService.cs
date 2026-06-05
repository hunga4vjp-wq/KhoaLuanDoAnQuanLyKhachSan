using DoAnWebQuanLyKhachSan.Data;
using Microsoft.EntityFrameworkCore;

namespace DoAnWebQuanLyKhachSan.Service
{
	public class RoomStatusSyncService
	{
		private const string AvailableStatus = "AVAILABLE";
		private const string OccupiedStatus = "OCCUPIED";

		private readonly HotelManagementRepository _repository;

		public RoomStatusSyncService(HotelManagementRepository repository)
		{
			_repository = repository;
		}

		public async Task<int> SyncAsync(DateTime? referenceTime = null)
		{
			var now = referenceTime ?? DateTime.Now;
			var db = GetDbContext();

			var occupiedRoomIds = await db.Bookings
				.AsNoTracking()
				.Where(x =>
					x.booking_status != -1 &&
					x.room_id.HasValue &&
					x.date_start.HasValue &&
					x.date_end.HasValue &&
					x.date_start.Value <= now &&
					now < x.date_end.Value)
				.Select(x => x.room_id!.Value)
				.Distinct()
				.ToListAsync();

			var rooms = await db.Rooms.ToListAsync();
			var updatedCount = 0;

			foreach (var room in rooms)
			{
				var nextStatus = occupiedRoomIds.Contains(room.id) ? OccupiedStatus : AvailableStatus;
				if (string.Equals(room.room_status, nextStatus, StringComparison.OrdinalIgnoreCase))
				{
					continue;
				}

				room.room_status = nextStatus;
				updatedCount++;
			}

			if (updatedCount > 0)
			{
				await db.SaveChangesAsync();
			}

			return updatedCount;
		}

		private HotelManagementContext GetDbContext()
		{
			return _repository.GetDbContext<HotelManagementContext>();
		}
	}
}
