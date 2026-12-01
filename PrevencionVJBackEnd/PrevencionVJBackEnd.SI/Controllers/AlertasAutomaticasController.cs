using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PrevencionVJBackEnd.DA;
using PrevencionVJBackEnd.SI.Seguridad;
namespace PrevencionVJBackEnd.SI.Controllers;
[ApiController, Route("api/alertas-automaticas"), Authorize(Roles = RolesCuenta.Admin)]
public class AlertasAutomaticasController(PrevencionVJContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Obtener(CancellationToken ct)
    {
        var datos = await (from x in db.AlertasActividadesAutomaticas.AsNoTracking()
                          join a in db.Actividades on x.IdActividad equals a.IdActividad
                          join c in db.Comunidades on a.IdComunidad equals c.IdComunidad
                          orderby x.Activa descending, x.DetectadaUtc descending
                          select new { x.IdAlertaAutomatica, x.IdActividad, Actividad=a.Nombre_Actividad,
                              Comunidad=c.Nombre_Comunidad, x.Regla, x.Descripcion, x.DetectadaUtc, x.ActualizadaUtc, x.Activa }).ToListAsync(ct);
        return Ok(datos);
    }
    [HttpPost("revisar")]
    public async Task<IActionResult> Revisar(CancellationToken ct)
    {
        await db.Database.ExecuteSqlRawAsync("EXEC dbo.RevisarAlertasActividades", ct);
        return Ok(new { mensaje = "Revision completada." });
    }
}
