namespace DoAnWebQuanLyKhachSan.Service.Dtos.Client.Bookings
{
	public class ClientBookingResultDto
	{
		public int BookingId { get; set; }
		public int CustomerId { get; set; }
		public int RoomId { get; set; }
		public string RoomName { get; set; } = string.Empty;
		public DateTime DateStart { get; set; }
		public DateTime DateEnd { get; set; }
		public decimal? Deposit { get; set; }
	}
}
