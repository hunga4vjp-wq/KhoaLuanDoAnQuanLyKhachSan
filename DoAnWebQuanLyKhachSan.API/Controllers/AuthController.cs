using DoAnWebQuanLyKhachSan.Service;
using DoAnWebQuanLyKhachSan.API.Commons;
using DoAnWebQuanLyKhachSan.API.Helpers;
using DoAnWebQuanLyKhachSan.API.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;

namespace DoAnWebQuanLyKhachSan.API.Controllers
{
    [Route("api/auth")]
    public class AuthController : BaseController
    {
        private AuthorizationService _authorizationService;
        private EmailService _emailService;
        private IOptions<Audience> _settings;

        public AuthController(IOptions<Audience> settings, AuthorizationService authorizationService, EmailService emailService)
        {
            _settings = settings;
            _authorizationService = authorizationService;
            _emailService = emailService;
        }

        [HttpPost("register")]
        public async Task<ApiResult<int>> Register([FromForm] UserCreateDto newUser)
        {
            ApiResult<int> result = new ApiResult<int>();

            newUser.IsAdministrator = await _authorizationService.HasAdministratorRoleAsync(newUser.RoleIds);
            newUser.backgroundImage = string.IsNullOrWhiteSpace(newUser.backgroundImage) ? "avartar/user.png" : newUser.backgroundImage;
            var id = await _authorizationService.CreateUser(newUser);
            if (id > 0)
            {
                result.ResultObj = id;
                result.Message = "Created successfully.";
                result.statusCode = 201;
                return result;
            }
            else
            {
                result.ResultObj = id;
                result.Message = "A system error occurred. Please try again.";
                result.statusCode = 500;
                return result;
            }
        }

        [HttpPost("login")]
        public async Task<ApiResult<object>> Login(TokenRequestParams parameters)
        {
            if (!ModelState.IsValid)
            {
                return new ApiResult<object>
                {
                    ResultObj = "ModelState is valid .",
                    Message = "ModelState is valid .",
                    statusCode = 400
                };
            }

            var serviceResult = await _authorizationService.LoginAsync(
                parameters.grant_type,
                parameters.client_id,
                parameters.client_secret,
                parameters.username,
                parameters.password,
                parameters.refresh_token,
                _settings.Value.Secret,
                _settings.Value.Iss,
                _settings.Value.Aud);

            return new ApiResult<object>
            {
                ResultObj = serviceResult.ResultObj,
                Message = serviceResult.Message,
                statusCode = serviceResult.StatusCode
            };
        }

        [HttpPut("forgotpassword")]
        public async Task<ApiResult<string>> forgotpassword(ForgotPasswordDto model)
        {
            ApiResult<string> result = new ApiResult<string>();
            var a = await _authorizationService.forgotPassword(UserIdentity.Username, model);
            if (a[0] == "1")
            {
                UserEmailOptions options = new UserEmailOptions()
                {
                    ToEmails = model.Email,
                    Subject = a[1]
                };

                List<string> infor = new List<string>();
                infor.Add("Success");
                //await _emailService.SendMailConfirm(options, infor);

                result.ResultObj = a[1];
                result.Message = a[1];
                result.statusCode = 200;
                return result;
            }
            else
            {
                result.ResultObj = a[1];
                result.Message = a[1];
                result.statusCode = 404;
                return result;
            }
        }
    }
}
