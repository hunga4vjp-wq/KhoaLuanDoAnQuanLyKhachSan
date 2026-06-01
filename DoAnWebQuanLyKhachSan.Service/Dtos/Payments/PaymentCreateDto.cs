namespace DoAnWebQuanLyKhachSan.Service.Dtos.Payments
{
	public class PaymentCreateDto
	{
		public string Method { get; set; } = string.Empty;
		public string? AccountName { get; set; }
		public string? AccountNumber { get; set; }
		public string? BankName { get; set; }
	}
}
