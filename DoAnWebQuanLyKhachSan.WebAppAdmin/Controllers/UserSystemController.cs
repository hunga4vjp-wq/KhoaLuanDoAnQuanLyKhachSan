using Microsoft.AspNetCore.Mvc;

namespace DoAnWebQuanLyKhachSan.WebAppAdmin.Controllers
{
    public class UserSystemController : Controller
    {
        public IActionResult Index()
        {
            return View();
        }
    }
}
