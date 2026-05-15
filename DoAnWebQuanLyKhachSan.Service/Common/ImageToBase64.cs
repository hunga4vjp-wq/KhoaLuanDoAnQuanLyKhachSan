namespace DoAnWebQuanLyKhachSan.Service.Common
{
	public class ImageToBase64
	{
		public static string HandleImage(string fileName, string folder)
		{
			string result = "http://localhost:1938/" + folder + "/" + fileName;
			return result;
		}
	}
}
