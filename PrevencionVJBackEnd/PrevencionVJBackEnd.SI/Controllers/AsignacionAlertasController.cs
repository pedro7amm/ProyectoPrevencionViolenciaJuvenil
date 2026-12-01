using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PrevencionVJBackEnd.DA;
using PrevencionVJBackEnd.SI.Seguridad;
namespace PrevencionVJBackEnd.SI.Controllers;
[ApiController, Route("api/asignaciones-alertas"), Authorize(Roles = RolesCuenta.Admin)]
public class AsignacionAlertasController(PrevencionVJContext db) : ControllerBase
{
    public record Asignacion(int? IdCuentaAutoridad);
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Guardar(int id, Asignacion dto)
    {
        var alerta = await db.Alertas.FindAsync(id);
        if (alerta == null) return NotFound();
        if (dto.IdCuentaAutoridad.HasValue && !await db.CuentasAcceso.AnyAsync(c => c.IdCuenta == dto.IdCuentaAutoridad && c.Activo && c.Rol == RolesCuenta.Autoridad)) return BadRequest(new { mensaje = "Seleccioná una autoridad activa." });
        alerta.IdCuentaAutoridad = dto.IdCuentaAutoridad;
        await db.SaveChangesAsync(); return Ok();
    }
}
