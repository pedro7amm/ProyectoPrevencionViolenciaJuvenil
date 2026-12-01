using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PrevencionVJBackEnd.BL;
using PrevencionVJBackEnd.DA;
using PrevencionVJBackEnd.Model;
using PrevencionVJBackEnd.SI.Seguridad;

namespace PrevencionVJBackEnd.SI.Controllers;

[ApiController, Route("api/perfil"), Authorize(Roles = "Comunidad,Centro educativo,Autoridad")]
public class PerfilController(PrevencionVJContext db, ServicioCuentas cuentas) : ControllerBase
{
    private async Task<AlcancePerfil?> Alcance()
    {
        var c = await cuentas.Actual(User);
        return c == null || c.Rol == RolesCuenta.Admin ? null : new AlcancePerfil(db, c);
    }
    [HttpGet("{modulo}")]
    public async Task<IActionResult> Obtener(string modulo)
    {
        var a = await Alcance(); if (a == null) return Forbid();
        var datos = await a.Leer(modulo);
        return datos == null ? Forbid() : Ok(datos);
    }

    [HttpPut("comunidades/Editar")]
    public async Task<IActionResult> EditarComunidad([FromBody] Comunidad d, [FromServices] IAdministradorComunidades servicio)
    {
        var a = await Alcance(); if (a == null || !a.EsComunidad || d.IdComunidad != a.IdComunidad) return Forbid();
        var actual = await db.Comunidades.AsNoTracking().SingleOrDefaultAsync(c => c.IdComunidad == d.IdComunidad);
        if (actual == null) return NotFound();
        if (d.IdDireccion != actual.IdDireccion) return BadRequest(new { mensaje = "El cambio de dirección lo realiza el administrador." });
        await servicio.EditarAsync(new Comunidad { IdComunidad = d.IdComunidad, Nombre_Comunidad = d.Nombre_Comunidad, Descripcion_Comunidad = d.Descripcion_Comunidad, IdDireccion = actual.IdDireccion }); return Ok();
    }
    [HttpPut("centros/Editar")]
    public async Task<IActionResult> EditarCentro([FromBody] CentroEducativo d, [FromServices] IAdministradorCentrosEducativos servicio)
    {
        var a = await Alcance(); if (a == null || !a.EsCentro || d.IdCentroEducativo != a.IdCentro) return Forbid();
        var actual = await db.CentrosEducativos.AsNoTracking().SingleOrDefaultAsync(c => c.IdCentroEducativo == d.IdCentroEducativo && c.Activo);
        if (actual == null) return NotFound();
        if (d.IdDireccion != actual.IdDireccion) return BadRequest(new { mensaje = "El cambio de dirección lo realiza el administrador." });
        await servicio.EditarAsync(new CentroEducativo { IdCentroEducativo = d.IdCentroEducativo, Nombre_CentroEducativo = d.Nombre_CentroEducativo, IdDireccion = actual.IdDireccion }); return Ok();
    }
    [HttpPost("actividades/Agregar"), HttpPut("actividades/Editar")]
    public async Task<IActionResult> GuardarActividad([FromBody] Actividad d, [FromServices] IAdministradorActividades servicio)
    {
        var a = await Alcance(); if (a == null || (!a.EsComunidad && !a.EsCentro) || (a.EsComunidad && d.IdComunidad != a.IdComunidad)) return Forbid();
        bool editar = HttpMethods.IsPut(Request.Method);
        if (!await db.Comunidades.AnyAsync(x => x.IdComunidad == d.IdComunidad)) return BadRequest(new { mensaje = "Comunidad inválida." });
        if (editar && !await db.Actividades.AnyAsync(x => x.IdActividad == d.IdActividad && (a.EsCentro ? x.IdCentroOrganizador == a.IdCentro : x.IdComunidad == a.IdComunidad && x.IdCentroOrganizador == null))) return Forbid();
        if (editar && await db.Actividades.AnyAsync(x => x.IdActividad == d.IdActividad && x.EstadoActividad!.Descripcion_Catalogo == "No apta" && x.IdEstadoActividad != d.IdEstadoActividad)) return BadRequest(new { mensaje = "El administrador debe revisar el estado de una actividad no apta." });
        if (!await a.EsDireccionPermitida(d.IdDireccion) || !await a.CatalogoValido(d.IdEstadoActividad, "Estado de actividad")) return BadRequest(new { mensaje = "Dirección o estado no permitido." });
        if (d.Fecha_Fin_Actividad <= d.Fecha_Inicio_Actividad || d.Cupo_Maximo_Actividad <= 0) return BadRequest(new { mensaje = "Fechas o cupo inválidos." });
        var registro = new Actividad { IdActividad = editar ? d.IdActividad : 0, IdComunidad = d.IdComunidad, IdCentroOrganizador = a.EsCentro ? a.IdCentro : null, Nombre_Actividad = d.Nombre_Actividad, Descripcion_Actividad = d.Descripcion_Actividad, Fecha_Inicio_Actividad = d.Fecha_Inicio_Actividad, Fecha_Fin_Actividad = d.Fecha_Fin_Actividad, Cupo_Maximo_Actividad = d.Cupo_Maximo_Actividad, IdEstadoActividad = d.IdEstadoActividad, IdDireccion = d.IdDireccion };
        if (editar) await servicio.EditarAsync(registro); else await servicio.AgregarAsync(registro); return Ok();
    }
    [HttpPost("usuarios/Agregar"), HttpPut("usuarios/Editar")]
    public async Task<IActionResult> GuardarParticipante([FromBody] Usuario d, [FromServices] IAdministradorUsuarios servicio)
    {
        var a = await Alcance(); if (a == null || (!a.EsComunidad && !a.EsCentro) || (a.EsComunidad && d.IdComunidad != a.IdComunidad)) return Forbid();
        bool editar = HttpMethods.IsPut(Request.Method);
        if (editar && !await a.Estudiantes.AnyAsync(u => u.IdUsuario == d.IdUsuario && u.IdComunidad == d.IdComunidad)) return Forbid();
        if (!await db.Comunidades.AnyAsync(x => x.IdComunidad == d.IdComunidad)) return BadRequest(new { mensaje = "Comunidad inválida." });
        if (!await a.CatalogoValido(d.IdTipoUsuario, "Tipo de usuario", "Estudiante") || !await a.CatalogoValido(d.IdGenero, "Genero")) return BadRequest(new { mensaje = "Tipo o género inválido." });
        if (d.Fecha_Nacimiento_Usuario == default || d.Fecha_Nacimiento_Usuario > DateOnly.FromDateTime(DateTime.Today)) return BadRequest(new { mensaje = "Fecha de nacimiento inválida." });
        if (await db.Usuarios.AnyAsync(u => u.Cedula_Usuario == d.Cedula_Usuario && (!editar || u.IdUsuario != d.IdUsuario))) return Conflict(new { mensaje = "No se pudo registrar esa identificación. Consultá al administrador." });
        var registro = new Usuario { IdUsuario = editar ? d.IdUsuario : 0, Cedula_Usuario = d.Cedula_Usuario, Nombre_Usuario = d.Nombre_Usuario, Apellido1_Usuario = d.Apellido1_Usuario, Apellido2_Usuario = d.Apellido2_Usuario, Fecha_Nacimiento_Usuario = d.Fecha_Nacimiento_Usuario, IdComunidad = d.IdComunidad, IdGenero = d.IdGenero, IdTipoUsuario = d.IdTipoUsuario };
        if (editar) await servicio.EditarAsync(registro);
        else if (a.EsCentro)
        {
            await using var tx = await db.Database.BeginTransactionAsync();
            await servicio.AgregarAsync(registro);
            db.UsuariosCentrosEducativos.Add(new UsuarioCentroEducativo { IdUsuario = registro.IdUsuario, IdCentroEducativo = a.IdCentro!.Value, EstudianteActivo = true });
            await db.SaveChangesAsync(); await tx.CommitAsync();
        }
        else await servicio.AgregarAsync(registro);
        return Ok();
    }
    [HttpPost("participaciones/Agregar"), HttpPut("participaciones/Editar")]
    public async Task<IActionResult> GuardarParticipacion([FromBody] Participacion d, [FromServices] IAdministradorParticipaciones servicio)
    {
        var a = await Alcance(); if (a == null || (!a.EsComunidad && !a.EsCentro)) return Forbid();
        bool editar = HttpMethods.IsPut(Request.Method);
        if (editar)
        {
            if (!await a.Participaciones.AnyAsync(p => p.IdParticipacion == d.IdParticipacion && p.IdUsuario == d.IdUsuario && p.IdActividad == d.IdActividad)) return Forbid();
            if (!await db.Actividades.AnyAsync(x => x.IdActividad == d.IdActividad && x.Fecha_Inicio_Actividad <= DateTime.Now)) return BadRequest(new { mensaje = "La actividad aún no ha iniciado." });
            await servicio.EditarAsync(new Participacion { IdParticipacion = d.IdParticipacion, Asistio = d.Asistio }); return Ok();
        }
        if (!await a.EsEstudianteActivo(d.IdUsuario) || !await a.EsActividadPermitida(d.IdActividad)) return Forbid();
        if (!await db.Actividades.AnyAsync(x => x.IdActividad == d.IdActividad && x.Fecha_Fin_Actividad >= DateTime.Now && (x.EstadoActividad!.Descripcion_Catalogo == "Planificada" || x.EstadoActividad.Descripcion_Catalogo == "En curso"))) return BadRequest(new { mensaje = "Actividad no disponible para inscripción." });
        if (await db.Participaciones.AnyAsync(p => p.IdUsuario == d.IdUsuario && p.IdActividad == d.IdActividad)) return Conflict(new { mensaje = "El estudiante ya está inscrito." });
        try { await servicio.AgregarAsync(new Participacion { IdUsuario = d.IdUsuario, IdActividad = d.IdActividad }); }
        catch (InvalidOperationException) { return Conflict(new { mensaje = "No se pudo completar la inscripción." }); }
        return Ok();
    }
    [HttpPost("seguimiento/Agregar"), HttpPut("seguimiento/Editar")]
    public async Task<IActionResult> GuardarSeguimiento([FromBody] Seguimiento d, [FromServices] IAdministradorSeguimientos servicio)
    {
        var a = await Alcance(); if (a == null || (!a.EsComunidad && !a.EsCentro) || !await a.EsEncargadoValido() || d.IdEncargado != a.Encargado || !await a.EsEstudianteActivo(d.IdEstudiante)) return Forbid();
        bool editar = HttpMethods.IsPut(Request.Method);
        if (editar && !await a.Seguimientos.AnyAsync(s => s.IdSeguimiento == d.IdSeguimiento && s.IdEstudiante == d.IdEstudiante)) return Forbid();
        var registro = new Seguimiento { IdSeguimiento = editar ? d.IdSeguimiento : 0, IdEncargado = a.Encargado!.Value, IdEstudiante = d.IdEstudiante, Asunto_Seguimiento = d.Asunto_Seguimiento, Descripcion_Seguimiento = d.Descripcion_Seguimiento };
        if (editar) await servicio.EditarAsync(registro); else await servicio.AgregarAsync(registro); return Ok();
    }
    [HttpPut("matriculas/Activar"), HttpPut("matriculas/DesActivar")]
    public async Task<IActionResult> CambiarMatricula([FromQuery] int id, [FromServices] IAdministradorUsuariosCentrosEducativos servicio)
    {
        var a = await Alcance(); if (a == null || !a.EsCentro || !await a.Matriculas.AnyAsync(m => m.IdUsuarioCentroEducativo == id)) return Forbid();
        bool activar = Request.Path.Value!.EndsWith("/Activar", StringComparison.OrdinalIgnoreCase);
        if (activar)
        {
            if (!await a.Matriculas.AnyAsync(m => m.IdUsuarioCentroEducativo == id && m.Usuario!.Activo && m.Usuario.TipoUsuario!.Descripcion_Catalogo == "Estudiante")) return BadRequest(new { mensaje = "El estudiante no está activo." });
            await servicio.ActivarAsync(id);
        }
        else await servicio.DesActivarAsync(id);
        return Ok();
    }
}
