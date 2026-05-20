using Microsoft.Extensions.Options;
using System.Net;
using System.Net.Mail;
using System.Text;

namespace DoAnWebQuanLyKhachSan.Service
{
	public class EmailService
	{
		private const string templatePath = @"C:\Users\Admin\Desktop\at_smpservice-dev\at_smpservice-dev\EPS.Service\Dtos\Email\templates\forgot.html";
		private readonly SMTPConfigModel _smtpConfig;

		public async Task SendBookingCreatedEmail(
			string toEmail,
			string customerName,
			int bookingId,
			string roomName,
			decimal? roomPrice,
			DateTime dateStart,
			DateTime dateEnd,
			decimal? deposit,
			string? voucherCode)
		{
			var options = new UserEmailOptions
			{
				ToEmails = toEmail,
				Subject = $"Xac nhan dat phong #{bookingId}",
				Body = BuildBookingCreatedHtml(customerName, bookingId, roomName, roomPrice, dateStart, dateEnd, deposit, voucherCode)
			};

			await SendEmail(options);
		}

		public async Task SendTestEmail(UserEmailOptions userEmailOptions, string newPass)
		{
			userEmailOptions.Subject = UpdatePlaceHolders("Hello " + userEmailOptions.ToEmails.Split("@")[0] + " , This is mail to send password of you", userEmailOptions.PlaceHolders);

			userEmailOptions.Body = "Your new password is : " + newPass;

			await SendEmail(userEmailOptions);
		}

		public async Task SendMailConfirm(UserEmailOptions userEmailOptions, List<string> infor)
		{
			//userEmailOptions.Subject = UpdatePlaceHolders("Hello " + userEmailOptions.ToEmails.Split("@")[0] + " , This is mail to send password of you", userEmailOptions.PlaceHolders);

			userEmailOptions.Body = "Hello " + userEmailOptions.ToEmails + ", Your new password is : " + userEmailOptions.Subject;

			await SendEmail(userEmailOptions);
		}

		public async Task SendEmailForEmailConfirmation(UserEmailOptions userEmailOptions)
		{
			//userEmailOptions.Subject = userEmailOptions.Subject;

			//userEmailOptions.Body = UpdatePlaceHolders(GetEmailBody("EmailConfirm"), userEmailOptions.PlaceHolders);

			await SendEmail(userEmailOptions);
		}

		public async Task SendEmailForForgotPassword(UserEmailOptions userEmailOptions)
		{
			userEmailOptions.Subject = UpdatePlaceHolders("Hello {{UserName}}, reset your password.", userEmailOptions.PlaceHolders);

			userEmailOptions.Body = UpdatePlaceHolders(GetEmailBody("ForgotPassword"), userEmailOptions.PlaceHolders);

			await SendEmail(userEmailOptions);
		}

		public EmailService(IOptions<SMTPConfigModel> smtpConfig)
		{
			_smtpConfig = smtpConfig.Value;
		}

		private async Task SendEmail(UserEmailOptions userEmailOptions)
		{
			ValidateEmailSettings();

			using var mail = new MailMessage
			{
				Subject = userEmailOptions.Subject,
				Body = userEmailOptions.Body,
				From = new MailAddress(
					_smtpConfig.SenderAddress.Trim(),
					string.IsNullOrWhiteSpace(_smtpConfig.SenderDisplayName) ? _smtpConfig.SenderAddress.Trim() : _smtpConfig.SenderDisplayName.Trim()),
				IsBodyHtml = _smtpConfig.IsBodyHTML,
				BodyEncoding = Encoding.UTF8,
				SubjectEncoding = Encoding.UTF8
			};

			mail.To.Add(userEmailOptions.ToEmails.Trim());

			using var smtpClient = new SmtpClient
			{
				Host = _smtpConfig.Host.Trim(),
				Port = _smtpConfig.Port,
				EnableSsl = _smtpConfig.EnableSSL,
				UseDefaultCredentials = false,
				Credentials = new NetworkCredential(
					_smtpConfig.UserName.Trim(),
					_smtpConfig.Password.Trim()),
				DeliveryMethod = SmtpDeliveryMethod.Network,
				Timeout = 30000
			};

			await smtpClient.SendMailAsync(mail);
		}

		private void ValidateEmailSettings()
		{
			if (string.IsNullOrWhiteSpace(_smtpConfig.Host))
			{
				throw new InvalidOperationException("EmailConfiguration:Host is required.");
			}

			if (string.IsNullOrWhiteSpace(_smtpConfig.UserName))
			{
				throw new InvalidOperationException("EmailConfiguration:UserName is required.");
			}

			if (string.IsNullOrWhiteSpace(_smtpConfig.Password))
			{
				throw new InvalidOperationException("EmailConfiguration:Password is required.");
			}

			if (string.IsNullOrWhiteSpace(_smtpConfig.SenderAddress))
			{
				throw new InvalidOperationException("EmailConfiguration:SenderAddress is required.");
			}

			if (_smtpConfig.Port <= 0)
			{
				throw new InvalidOperationException("EmailConfiguration:Port must be greater than 0.");
			}
		}

		private string GetEmailBody(string templateName)
		{
			var body = File.ReadAllText(string.Format(templatePath, templateName));
			return body;
		}

		private string UpdatePlaceHolders(string text, List<KeyValuePair<string, string>> keyValuePairs)
		{
			if (!string.IsNullOrEmpty(text) && keyValuePairs != null)
			{
				foreach (var placeholder in keyValuePairs)
				{
					if (text.Contains(placeholder.Key))
					{
						text = text.Replace(placeholder.Key, placeholder.Value);
					}
				}
			}

			return text;
		}

		private static string BuildBookingCreatedHtml(
			string customerName,
			int bookingId,
			string roomName,
			decimal? roomPrice,
			DateTime dateStart,
			DateTime dateEnd,
			decimal? deposit,
			string? voucherCode)
		{
			var safeCustomerName = WebUtility.HtmlEncode(customerName);
			var safeRoomName = WebUtility.HtmlEncode(roomName);
			var safeVoucherCode = WebUtility.HtmlEncode(string.IsNullOrWhiteSpace(voucherCode) ? "Khong ap dung" : voucherCode);
			var roomPriceText = roomPrice.HasValue ? string.Format("{0:N0} VND", roomPrice.Value) : "Dang cap nhat";
			var depositText = deposit.HasValue ? string.Format("{0:N0} VND", deposit.Value) : "0 VND";

			return $@"
					<!DOCTYPE html>
					<html lang='vi'>
					<head>
						<meta charset='utf-8' />
						<title>Xác nhận đặt phòng/ Booking confirm</title>
					</head>
					<body style='margin:0;padding:0;background:#f4f7fb;font-family:Arial,Helvetica,sans-serif;color:#24324a;'>
						<div style='max-width:680px;margin:24px auto;padding:0 16px;'>
							<div style='background:linear-gradient(135deg,#2f6fed,#1849a9);border-radius:20px 20px 0 0;padding:28px 32px;color:#ffffff;'>
								<div style='font-size:12px;letter-spacing:1.4px;text-transform:uppercase;opacity:.85;'>Hotel Management</div>
								<h2 style='margin:10px 0 0;font-size:28px;line-height:1.2;'>Xác nhận đặt phòng thành công/ Booking confirmed. </h2>
								<p style='margin:10px 0 0;font-size:15px;line-height:1.6;opacity:.92;'>Cảm ơn khách hàng {safeCustomerName}. Yêu cầu dặt phòng của bạn đã được ghi nhận trong hệ thống.</p>
								<p style='margin:10px 0 0;font-size:15px;line-height:1.6;opacity:.92;'>Thank you {safeCustomerName}. your reservation request is saved in our system .</p>
							</div>
							<div style='background:#ffffff;border-radius:0 0 20px 20px;padding:28px 32px;box-shadow:0 16px 40px rgba(15,23,42,.08);'>
								<div style='margin-bottom:20px;padding:18px 20px;border:1px solid #dbe6f5;border-radius:16px;background:#f8fbff;'>
									<div style='font-size:13px;color:#6b7a90;margin-bottom:6px;'>Mã Booking/Booking ID</div>
									<div style='font-size:32px;font-weight:700;color:#1849a9;'>#{bookingId}</div>
								</div>
								<table style='width:100%;border-collapse:collapse;'>
									<tr>
										<td style='padding:12px 0;border-bottom:1px solid #edf2f7;color:#6b7a90;'>Khách hàng/Customer</td>
										<td style='padding:12px 0;border-bottom:1px solid #edf2f7;text-align:right;font-weight:700;'>{safeCustomerName}</td>
									</tr>
                <tr>
                    <td style='padding:12px 0;border-bottom:1px solid #edf2f7;color:#6b7a90;'>Phòng/Room</td>
                    <td style='padding:12px 0;border-bottom:1px solid #edf2f7;text-align:right;font-weight:700;'>{safeRoomName}</td>
                </tr>
                <tr>
                    <td style='padding:12px 0;border-bottom:1px solid #edf2f7;color:#6b7a90;'>Giá phòng/Price</td>
                    <td style='padding:12px 0;border-bottom:1px solid #edf2f7;text-align:right;font-weight:700;'>{roomPriceText}</td>
                </tr>
                <tr>
                    <td style='padding:12px 0;border-bottom:1px solid #edf2f7;color:#6b7a90;'>Ngày nhận/Check-in date</td>
                    <td style='padding:12px 0;border-bottom:1px solid #edf2f7;text-align:right;font-weight:700;'>{dateStart:dd/MM/yyyy}</td>
									</tr>
									<tr>
										<td style='padding:12px 0;border-bottom:1px solid #edf2f7;color:#6b7a90;'>Ngày trả/Check-out date</td>
										<td style='padding:12px 0;border-bottom:1px solid #edf2f7;text-align:right;font-weight:700;'>{dateEnd:dd/MM/yyyy}</td>
									</tr>
									<tr>
										<td style='padding:12px 0;border-bottom:1px solid #edf2f7;color:#6b7a90;'>Tiền cọc/Deposit</td>
										<td style='padding:12px 0;border-bottom:1px solid #edf2f7;text-align:right;font-weight:700;'>{depositText}</td>
									</tr>
									<tr>
										<td style='padding:12px 0;color:#6b7a90;'>Mã giảm giá/Voucher</td>
										<td style='padding:12px 0;text-align:right;font-weight:700;'>{safeVoucherCode}</td>
									</tr>
								</table>
								<p style='margin:24px 0 0;font-size:14px;line-height:1.7;color:#5b667a;'>
									Nếu cần thay đổi thông tin. Vui lòng liên hệ bộ phận lễ tân để được hỗ trợ sớm nhất.
                                    (If you need to change the information, please contact the reception for the earliest support.)
								</p>
							</div>
						</div>
					</body>
					</html>";
		}
	}
}
