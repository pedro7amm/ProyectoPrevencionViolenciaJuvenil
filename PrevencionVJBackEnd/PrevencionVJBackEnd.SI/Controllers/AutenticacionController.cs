using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using PrevencionVJBackEnd.DA;
using PrevencionVJBackEnd.SI.Seguridad;

namespace PrevencionVJBackEnd.SI.Controllers;

[ApiController, Route("api/auth")]
public class AutenticacionController(ServicioCuentas servicio, PrevencionVJContext db) : ControllerBase
{
    [AllowAnonymous, EnableRateLimiting("login"), HttpPost("login")]
    public async Task<IActionResult> Login(LoginDto dto)
    {
        if (!Request.IsHttps) return BadRequest(new { mensaje = "Utilizá HTTPS." });
        var respuesta = await servicio.Login(dto);
        return respuesta == null ? Unauthorized(new { mensaje = "Credenciales inválidas o cuenta inactiva." }) : Ok(respuesta);
    }
    [Authorize, HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        var c = await db.CuentasAcceso.FindAsync(ServicioCuentas.Id(User));
        if (c != null) { c.VersionSesion++; await db.SaveChangesAsync(); }
        return NoContent();
    }
}
