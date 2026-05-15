namespace DoAnWebQuanLyKhachSan.Service.Dtos.Payments
{
	public class PaymentQrDto
	{
		public int Id { get; set; }
		public string Method { get; set; } = string.Empty;
		public string AccountNumber { get; set; } = string.Empty;
		public string QrContent { get; set; } = string.Empty;
	}
}
