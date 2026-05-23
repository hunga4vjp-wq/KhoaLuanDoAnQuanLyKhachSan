using AutoMapper;
using DoAnWebQuanLyKhachSan.Data.Entities;
using DoAnWebQuanLyKhachSan.Service.Dtos.Messages;

namespace DoAnWebQuanLyKhachSan.Service.Profiles
{
    public class MessageDtoToEntity : Profile
    {
        public MessageDtoToEntity()
        {
            CreateMap<MessageCreateDto, Message>()
                .ForMember(dest => dest.id, mo => mo.MapFrom(src => src.Id))
                .ForMember(dest => dest.customerName, mo => mo.MapFrom(src => src.CustomerName))
                .ForMember(dest => dest.userid, mo => mo.MapFrom(src => src.UserId))
                .ForMember(dest => dest.createDate, mo => mo.MapFrom(src => src.CreateDate ?? default))
                .ForMember(dest => dest.content, mo => mo.MapFrom(src => src.Content))
                .ForMember(dest => dest.seen, mo => mo.MapFrom(src => src.Seen));

            CreateMap<MessageUpdateDto, Message>()
                .ForMember(dest => dest.customerName, mo => mo.MapFrom(src => src.CustomerName))
                .ForMember(dest => dest.userid, mo => mo.MapFrom(src => src.UserId))
                .ForMember(dest => dest.createDate, mo => mo.MapFrom(src => src.CreateDate ?? default))
                .ForMember(dest => dest.content, mo => mo.MapFrom(src => src.Content))
                .ForMember(dest => dest.seen, mo => mo.MapFrom(src => src.Seen));
        }
    }

    public class MessageEntityToDto : Profile
    {
        public MessageEntityToDto()
        {
            CreateMap<Message, MessageGridDto>()
                .ForMember(dest => dest.Id, mo => mo.MapFrom(src => src.id))
                .ForMember(dest => dest.CustomerName, mo => mo.MapFrom(src => src.customerName))
                .ForMember(dest => dest.UserId, mo => mo.MapFrom(src => src.userid))
                .ForMember(dest => dest.CreateDate, mo => mo.MapFrom(src => src.createDate))
                .ForMember(dest => dest.Content, mo => mo.MapFrom(src => src.content))
                .ForMember(dest => dest.Seen, mo => mo.MapFrom(src => src.seen));

            CreateMap<Message, MessageDetailDto>()
                .ForMember(dest => dest.Id, mo => mo.MapFrom(src => src.id))
                .ForMember(dest => dest.CustomerName, mo => mo.MapFrom(src => src.customerName))
                .ForMember(dest => dest.UserId, mo => mo.MapFrom(src => src.userid))
                .ForMember(dest => dest.CreateDate, mo => mo.MapFrom(src => src.createDate))
                .ForMember(dest => dest.Content, mo => mo.MapFrom(src => src.content))
                .ForMember(dest => dest.Seen, mo => mo.MapFrom(src => src.seen));
        }
    }
}
