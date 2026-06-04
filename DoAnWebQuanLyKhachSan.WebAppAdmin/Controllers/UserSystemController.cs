using Microsoft.AspNetCore.Mvc;

namespace DoAnWebQuanLyKhachSan.WebAppAdmin.Controllers
{
    public class UserSystemController : Controller
    {
        public IActionResult UserSystem()
        {
            return View();
        }

        public IActionResult ChangePassword()
        {
            return View("UserSystem");
        }

        public IActionResult Information()
        {
            return View();
        }
    }
}
