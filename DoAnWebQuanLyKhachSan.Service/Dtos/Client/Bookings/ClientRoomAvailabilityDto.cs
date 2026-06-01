namespace DoAnWebQuanLyKhachSan.Service.Dtos.Client.Bookings
{
	public class ClientRoomAvailabilityDto
	{
		public int RoomId { get; set; }
		public bool IsAvailable { get; set; }
		public string StatusLabel { get; set; } = string.Empty;
	}
}
