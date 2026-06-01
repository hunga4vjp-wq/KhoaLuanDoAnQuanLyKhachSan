namespace DoAnWebQuanLyKhachSan.Service.Dtos.Client.Bookings
{
	public class ClientRoomAvailabilityQueryDto
	{
		public int RoomId { get; set; }
		public DateTime DateStart { get; set; }
		public DateTime DateEnd { get; set; }
	}
}
