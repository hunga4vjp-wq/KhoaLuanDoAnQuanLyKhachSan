using Microsoft.AspNetCore.Mvc;

namespace DoAnWebQuanLyKhachSan.WebAppAdmin.Controllers
{
    public class MessageController : Controller
    {
        public IActionResult Messages()
        {
            return View();
        }
    }
}
