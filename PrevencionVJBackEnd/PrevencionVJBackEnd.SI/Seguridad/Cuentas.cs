using System.ComponentModel.DataAnnotations;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using PrevencionVJBackEnd.DA;
using PrevencionVJBackEnd.Model;

namespace PrevencionVJBackEnd.SI.Seguridad;

public static class RolesCuenta
{
    public const string Admin = "Administrador", Comunidad = "Comunidad", Centro = "Centro educativo", Autoridad = "Autoridad";
    public static bool Valido(string r) => r is Admin or Comunidad or Centro or Autoridad;
}
public sealed record LoginDto([Required, EmailAddress, MaxLength(254)] string Correo, [Required, MaxLength(128)] string Password);
public sealed class CuentaDto
{
    [Required, StringLength(120)] public string Nombre { get; set; } = "";
    [Required, EmailAddress, StringLength(254)] public string Correo { get; set; } = "";
    [Required, StringLength(30)] public string Rol { get; set; } = "";
    public int? IdComunidad { get; set; }
    public int? IdCentroEducativo { get; set; }
    public int? IdEncargado { get; set; }
    public bool Activo { get; set; } = true;
    [StringLength(128, MinimumLength = 12)] public string? Password { get; set; }
}
public sealed class ServicioCuentas(PrevencionVJContext db, IPasswordHasher<CuentaAcceso> hasher, SymmetricSecurityKey key)
{
    public static string Normalizar(string correo) => correo.Trim().ToLowerInvariant();
    public static int Id(ClaimsPrincipal principal) => int.Parse(principal.FindFirst(JwtRegisteredClaimNames.Sub)!.Value);
    public static object Publica(CuentaAcceso c) => new { c.IdCuenta, c.Nombre, c.Correo, c.Rol, c.IdComunidad, c.IdCentroEducativo, c.IdEncargado, c.Activo };
    public async Task<CuentaAcceso?> Actual(ClaimsPrincipal principal)
    {
        var id = Id(principal); var version = int.Parse(principal.FindFirst("ver")!.Value); var rol = principal.FindFirst("role")?.Value;
        return await db.CuentasAcceso.AsNoTracking().SingleOrDefaultAsync(c => c.IdCuenta == id && c.Activo && c.VersionSesion == version && c.Rol == rol);
    }
    public async Task<string?> Validar(CuentaDto d)
    {
        if (string.IsNullOrWhiteSpace(d.Nombre) || !RolesCuenta.Valido(d.Rol)) return "Nombre o rol no válido.";
        if (d.Rol == RolesCuenta.Comunidad)
        {
            if (d.IdCentroEducativo != null || !await db.Comunidades.AnyAsync(c => c.IdComunidad == d.IdComunidad)) return "Seleccioná una comunidad válida.";
        }
        else if (d.Rol == RolesCuenta.Centro)
        {
            if (d.IdComunidad != null || !await db.CentrosEducativos.AnyAsync(c => c.IdCentroEducativo == d.IdCentroEducativo && c.Activo)) return "Seleccioná un centro educativo activo.";
        }
        else if (d.IdComunidad != null || d.IdCentroEducativo != null || d.IdEncargado != null) return "Este rol no lleva asignación institucional.";
        if (d.IdEncargado.HasValue)
        {
            if (!await db.Usuarios.AnyAsync(u => u.IdUsuario == d.IdEncargado && u.Activo && u.TipoUsuario!.Descripcion_Catalogo != "Estudiante" && (d.Rol != RolesCuenta.Comunidad || u.IdComunidad == d.IdComunidad))) return "El encargado debe ser un registro de personal activo y pertenecer a la comunidad cuando corresponda.";
        }
        return null;
    }
    public void Aplicar(CuentaAcceso c, CuentaDto d)
    {
        c.Nombre = d.Nombre.Trim(); c.Correo = Normalizar(d.Correo); c.Rol = d.Rol;
        c.IdComunidad = d.IdComunidad; c.IdCentroEducativo = d.IdCentroEducativo; c.IdEncargado = d.IdEncargado; c.Activo = d.Activo;
        if (d.Password is not null) c.PasswordHash = hasher.HashPassword(c, d.Password);
    }
    public async Task<object?> Login(LoginDto d)
    {
        var correo = Normalizar(d.Correo);
        var c = await db.CuentasAcceso.AsNoTracking().SingleOrDefaultAsync(x => x.Correo == correo);
        if (c == null || !c.Activo || hasher.VerifyHashedPassword(c, c.PasswordHash, d.Password) == PasswordVerificationResult.Failed) return null;
        if (c.Rol == RolesCuenta.Centro && !await db.CentrosEducativos.AnyAsync(x => x.IdCentroEducativo == c.IdCentroEducativo && x.Activo)) return null;
        var ahora = DateTime.UtcNow;
        var claims = new[] { new Claim(JwtRegisteredClaimNames.Sub, c.IdCuenta.ToString()), new Claim("role", c.Rol), new Claim("ver", c.VersionSesion.ToString()), new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()) };
        var jwt = new JwtSecurityToken("WorldSolutions", "WorldSolutionsFrontend", claims, ahora, ahora.AddMinutes(60), new SigningCredentials(key, SecurityAlgorithms.HmacSha256));
        string? scope = c.Rol == RolesCuenta.Comunidad ? await db.Comunidades.Where(x => x.IdComunidad == c.IdComunidad).Select(x => x.Nombre_Comunidad).SingleOrDefaultAsync() : c.Rol == RolesCuenta.Centro ? await db.CentrosEducativos.Where(x => x.IdCentroEducativo == c.IdCentroEducativo).Select(x => x.Nombre_CentroEducativo).SingleOrDefaultAsync() : null;
        return new { token = new JwtSecurityTokenHandler().WriteToken(jwt), expiresAt = ahora.AddMinutes(60), usuario = new { c.IdCuenta, c.Nombre, c.Correo, c.Rol, scopeId = c.IdComunidad ?? c.IdCentroEducativo, scope, c.IdEncargado } };
    }
}
