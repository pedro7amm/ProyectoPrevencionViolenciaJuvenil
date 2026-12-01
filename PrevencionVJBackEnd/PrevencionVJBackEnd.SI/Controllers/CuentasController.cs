using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PrevencionVJBackEnd.DA;
using PrevencionVJBackEnd.Model;
using PrevencionVJBackEnd.SI.Seguridad;

namespace PrevencionVJBackEnd.SI.Controllers;

[ApiController, Route("api/cuentas"), Authorize(Roles = RolesCuenta.Admin)]
public class CuentasController(PrevencionVJContext db, ServicioCuentas servicio) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Obtener() => Ok((await db.CuentasAcceso.AsNoTracking().OrderBy(c => c.Nombre).ToListAsync()).Select(ServicioCuentas.Publica));
    [HttpPost]
    public async Task<IActionResult> Crear(CuentaDto dto)
    {
        if (string.IsNullOrEmpty(dto.Password)) return BadRequest(new { mensaje = "Se requiere una contraseña de al menos 12 caracteres." });
        return await Guardar(null, dto);
    }
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Editar(int id, CuentaDto dto) => await Guardar(id, dto);
    private async Task<IActionResult> Guardar(int? id, CuentaDto dto)
    {
        var error = await servicio.Validar(dto);
        if (error != null) return BadRequest(new { mensaje = error });
        var cuenta = id.HasValue ? await db.CuentasAcceso.FindAsync(id.Value) : new CuentaAcceso();
        if (cuenta == null) return NotFound();
        if (id == ServicioCuentas.Id(User) && (!dto.Activo || dto.Rol != RolesCuenta.Admin)) return BadRequest(new { mensaje = "No podés desactivar ni cambiar el rol de tu propia cuenta." });
        if (await db.CuentasAcceso.AnyAsync(x => x.Correo == ServicioCuentas.Normalizar(dto.Correo) && (!id.HasValue || x.IdCuenta != id.Value))) return Conflict(new { mensaje = "El correo ya está registrado." });
        servicio.Aplicar(cuenta, dto);
        if (id.HasValue) cuenta.VersionSesion++; else db.CuentasAcceso.Add(cuenta);
        try { await db.SaveChangesAsync(); } catch (DbUpdateException) { return Conflict(new { mensaje = "No se guardó la cuenta. Revisá las referencias o actualizá la lista." }); }
        return Ok(ServicioCuentas.Publica(cuenta));
    }
}
