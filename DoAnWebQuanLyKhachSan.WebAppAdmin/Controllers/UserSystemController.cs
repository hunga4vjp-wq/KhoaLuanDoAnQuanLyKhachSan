using Microsoft.AspNetCore.Mvc;

namespace DoAnWebQuanLyKhachSan.WebAppAdmin.Controllers
{
    public class UserSystemController : Controller
    {
        public IActionResult ChangePassword()
        {
            return View();
        }
    }
}
