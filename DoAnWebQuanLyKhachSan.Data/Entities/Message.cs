using System;

namespace DoAnWebQuanLyKhachSan.Data.Entities
{
    public partial class Message
    {
        public int id { get; set; }
        public string customerName { get; set; } = string.Empty;
        public int userid { get; set; }
        public DateTime createDate { get; set; }
        public string content { get; set; } = string.Empty;
        public bool seen { get; set; }
    }
}
