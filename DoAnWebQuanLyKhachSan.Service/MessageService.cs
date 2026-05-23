using AutoMapper;
using DoAnWebQuanLyKhachSan.Data;
using DoAnWebQuanLyKhachSan.Data.Entities;
using DoAnWebQuanLyKhachSan.Service.Dtos.Messages;
using DoAnWebQuanLyKhachSan.Utils.Service;
using Microsoft.EntityFrameworkCore;

namespace DoAnWebQuanLyKhachSan.Service
{
    public class MessageService
    {
        private readonly HotelManagementRepository _repository;
        private readonly BaseService _baseService;

        public MessageService(HotelManagementRepository repository, IMapper mapper)
        {
            _repository = repository;
            _baseService = new BaseService(repository, mapper);
        }

        public async Task<PagingResult<MessageGridDto>> GetMessages(MessageGridPagingDto pagingModel)
        {
            pagingModel ??= new MessageGridPagingDto();
            return await _baseService.FilterPagedAsync<Message, MessageGridDto>(pagingModel);
        }

        public async Task<MessageDetailDto?> GetMessageById(int id)
        {
            return await _baseService.FindAsync<Message, MessageDetailDto>(x => x.Id == id);
        }

        public async Task<int> CreateMessage(MessageCreateDto model)
        {
            var entity = new Message
            {
                customerName = model.CustomerName.Trim(),
                userid = model.UserId,
                createDate = model.CreateDate ?? DateTime.Now,
                content = model.Content.Trim(),
                seen = model.Seen
            };

            GetDbContext().Messages.Add(entity);
            await GetDbContext().SaveChangesAsync();
            return entity.id;
        }

        public async Task<bool> UpdateMessage(int id, MessageUpdateDto model)
        {
            var entity = await GetDbContext().Messages.FirstOrDefaultAsync(x => x.id == id);
            if (entity == null)
            {
                return false;
            }

            entity.customerName = model.CustomerName.Trim();
            entity.userid = model.UserId;
            entity.createDate = model.CreateDate ?? entity.createDate;
            entity.content = model.Content.Trim();
            entity.seen = model.Seen;

            await GetDbContext().SaveChangesAsync();
            return true;
        }

        public async Task<bool> UpdateSeenStatus(int id, bool seen)
        {
            var entity = await GetDbContext().Messages.FirstOrDefaultAsync(x => x.id == id);
            if (entity == null)
            {
                return false;
            }

            entity.seen = seen;
            await GetDbContext().SaveChangesAsync();
            return true;
        }

        public async Task<int?> DeleteMessage(int id)
        {
            var entity = await GetDbContext().Messages.FirstOrDefaultAsync(x => x.id == id);
            if (entity == null)
            {
                return null;
            }

            GetDbContext().Messages.Remove(entity);
            await GetDbContext().SaveChangesAsync();
            return id;
        }

        private HotelManagementContext GetDbContext()
        {
            return _repository.GetDbContext<HotelManagementContext>();
        }
    }
}
