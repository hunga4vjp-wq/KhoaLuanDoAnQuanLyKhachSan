using Microsoft.AspNetCore.Mvc;

namespace DoAnWebQuanLyKhachSan.WebAppAdmin.Controllers
{
    public class EmployeeController : Controller
    {
        public IActionResult Employees()
        {
            return View();
        }

        public IActionResult CreateEmployee()
        {
            return View();
        }
    }
}
