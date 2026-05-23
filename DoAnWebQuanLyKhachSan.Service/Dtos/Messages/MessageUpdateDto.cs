namespace DoAnWebQuanLyKhachSan.Service.Dtos.Messages
{
    public class MessageUpdateDto
    {
        public string CustomerName { get; set; } = string.Empty;
        public int UserId { get; set; }
        public DateTime? CreateDate { get; set; }
        public string Content { get; set; } = string.Empty;
        public bool Seen { get; set; }
    }
}
