using System.IdentityModel.Tokens.Jwt;
using System.Security.Cryptography;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using PrevencionVJBackEnd.DA;
using PrevencionVJBackEnd.Model;

namespace PrevencionVJBackEnd.SI.Seguridad;

public static class ConfiguracionSeguridad
{
    public static void AgregarSeguridad(this IServiceCollection services)
    {
        // Clave efimera por proceso: reiniciar el servidor invalida sesiones locales.
        var key = new SymmetricSecurityKey(RandomNumberGenerator.GetBytes(64));
        services.AddSingleton(key);
        services.Configure<PasswordHasherOptions>(o => o.IterationCount = 210000);
        services.AddScoped<IPasswordHasher<CuentaAcceso>, PasswordHasher<CuentaAcceso>>();
        services.AddScoped<ServicioCuentas>();
        services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer(o =>
        {
            o.MapInboundClaims = false;
            o.TokenValidationParameters = new TokenValidationParameters
            {
                ValidateIssuer = true, ValidIssuer = "WorldSolutions", ValidateAudience = true, ValidAudience = "WorldSolutionsFrontend",
                ValidateIssuerSigningKey = true, IssuerSigningKey = key, ValidateLifetime = true, RequireExpirationTime = true,
                RoleClaimType = "role", NameClaimType = JwtRegisteredClaimNames.Sub, ClockSkew = TimeSpan.FromSeconds(10), ValidAlgorithms = new[] { SecurityAlgorithms.HmacSha256 }
            };
            o.Events = new JwtBearerEvents
            {
                OnTokenValidated = async ctx =>
                {
                    var p = ctx.Principal!;
                    if (!int.TryParse(p.FindFirst(JwtRegisteredClaimNames.Sub)?.Value, out int id) || !int.TryParse(p.FindFirst("ver")?.Value, out int version)) { ctx.Fail("Sesión inválida"); return; }
                    var db = ctx.HttpContext.RequestServices.GetRequiredService<PrevencionVJContext>();
                    var cuenta = await db.CuentasAcceso.AsNoTracking().SingleOrDefaultAsync(c => c.IdCuenta == id && c.Activo && c.VersionSesion == version);
                    if (cuenta == null || p.FindFirst("role")?.Value != cuenta.Rol || (cuenta.Rol == RolesCuenta.Centro && !await db.CentrosEducativos.AnyAsync(c => c.IdCentroEducativo == cuenta.IdCentroEducativo && c.Activo))) ctx.Fail("Sesión revocada");
                }
            };
        });
        services.AddAuthorization(o => o.FallbackPolicy = new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build());
        services.AddRateLimiter(o =>
        {
            o.RejectionStatusCode = 429;
            o.AddPolicy("login", ctx => RateLimitPartition.GetFixedWindowLimiter(ctx.Connection.RemoteIpAddress?.ToString() ?? "local", _ => new FixedWindowRateLimiterOptions { PermitLimit = 10, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
        });
    }
    public static async Task CrearAdmin(IServiceProvider services)
    {
        using var scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<PrevencionVJContext>();
        var hash = scope.ServiceProvider.GetRequiredService<IPasswordHasher<CuentaAcceso>>();
        if (await db.CuentasAcceso.AnyAsync(c => c.Rol == RolesCuenta.Admin)) { Console.WriteLine("Ya existe una cuenta de administrador; no se creó otra."); return; }
        Console.Write("Correo del administrador: "); var correo = ServicioCuentas.Normalizar(Console.ReadLine() ?? "");
        if (!new System.ComponentModel.DataAnnotations.EmailAddressAttribute().IsValid(correo) || correo.Length > 254 || correo.Length == 0) { Console.WriteLine("Correo inválido."); return; }
        Console.Write("Contraseña (mínimo 12 caracteres; no se muestra): "); var password = LeerPassword();
        Console.Write("Confirmar contraseña: "); var confirmar = LeerPassword();
        if (password.Length < 12 || password.Length > 128 || password != confirmar) { Console.WriteLine("Las contraseñas no coinciden o tienen longitud inválida."); return; }
        var c = new CuentaAcceso { Nombre = "Administrador", Correo = correo, Rol = RolesCuenta.Admin, Activo = true };
        c.PasswordHash = hash.HashPassword(c, password);
        db.CuentasAcceso.Add(c); await db.SaveChangesAsync();
        Console.WriteLine("Cuenta de administrador creada.");
    }
    private static string LeerPassword()
    {
        var chars = new List<char>();
        while (true)
        {
            var k = Console.ReadKey(true);
            if (k.Key == ConsoleKey.Enter) break;
            if (k.Key == ConsoleKey.Backspace) { if (chars.Count > 0) chars.RemoveAt(chars.Count - 1); }
            else if (!char.IsControl(k.KeyChar) && chars.Count < 129) chars.Add(k.KeyChar);
        }
        Console.WriteLine(); return new string(chars.ToArray());
    }
}
