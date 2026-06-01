namespace DoAnWebQuanLyKhachSan.API
{
	public class Program
	{
		public static void Main(string[] args)
		{
			CreateHostBuilder(args).Build().Run();
		}

		public static IHostBuilder CreateHostBuilder(string[] args) =>
			Host.CreateDefaultBuilder(args)
				.ConfigureLogging((context, logging) =>
				{
					var fileLogDirectory = ResolveLogDirectory(context);
					var fileLogPrefix = context.Configuration["FileLogging:FilePrefix"] ?? "api";
					var minLevel = ResolveLogLevel(context.Configuration["FileLogging:MinLevel"]);

					logging.ClearProviders();
					logging.AddProvider(new Helpers.FileLoggerProvider(fileLogDirectory, fileLogPrefix, minLevel));
					logging.AddConsole();
					logging.AddDebug();
				})
				.ConfigureWebHostDefaults(webBuilder =>
				{
					webBuilder.UseStartup<Startup>();
				});

		private static string ResolveLogDirectory(HostBuilderContext context)
		{
			var configuredPath = context.Configuration["FileLogging:Directory"];
			if (string.IsNullOrWhiteSpace(configuredPath))
			{
				return Path.Combine(context.HostingEnvironment.ContentRootPath, "logs");
			}

			var expandedPath = Environment.ExpandEnvironmentVariables(configuredPath.Trim());
			return Path.IsPathRooted(expandedPath)
				? expandedPath
				: Path.GetFullPath(Path.Combine(context.HostingEnvironment.ContentRootPath, expandedPath));
		}

		private static LogLevel ResolveLogLevel(string? configuredLevel)
		{
			return Enum.TryParse<LogLevel>(configuredLevel, true, out var level)
				? level
				: LogLevel.Information;
		}
	}
}
