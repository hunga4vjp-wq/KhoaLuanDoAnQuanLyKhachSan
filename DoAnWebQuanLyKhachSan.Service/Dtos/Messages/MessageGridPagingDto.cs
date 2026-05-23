using DoAnWebQuanLyKhachSan.Utils.Service;
using System.Linq.Expressions;

namespace DoAnWebQuanLyKhachSan.Service.Dtos.Messages
{
    public class MessageGridPagingDto : PagingParams<MessageGridDto>
    {
        public string? Keyword { get; set; }
        public int? UserId { get; set; }

        public override List<Expression<Func<MessageGridDto, bool>>> GetPredicates()
        {
            var predicates = new List<Expression<Func<MessageGridDto, bool>>>();

            if (UserId.HasValue && UserId.Value > 0)
            {
                var userId = UserId.Value;
                predicates.Add(x => x.UserId == userId);
            }

            if (!string.IsNullOrWhiteSpace(Keyword))
            {
                var keyword = Keyword.Trim();
                predicates.Add(x =>
                    x.CustomerName.Contains(keyword) ||
                    x.Content.Contains(keyword));
            }

            return predicates;
        }
    }
}
