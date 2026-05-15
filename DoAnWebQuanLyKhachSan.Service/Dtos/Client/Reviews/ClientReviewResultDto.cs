namespace DoAnWebQuanLyKhachSan.Service.Dtos.Client.Reviews
{
	public class ClientReviewResultDto
	{
		public int BookingHistoryId { get; set; }
		public int BookingId { get; set; }
		public string Feedback { get; set; } = string.Empty;
	}
}
