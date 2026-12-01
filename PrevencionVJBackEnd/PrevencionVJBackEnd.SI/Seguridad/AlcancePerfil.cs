using Microsoft.EntityFrameworkCore;
using PrevencionVJBackEnd.DA;
using PrevencionVJBackEnd.Model;

namespace PrevencionVJBackEnd.SI.Seguridad;

// Proyecciones explicitas: nunca se serializan colecciones de navegacion completas
// para cuentas institucionales. El alcance proviene de la cuenta en SQL Server.
public sealed class AlcancePerfil(PrevencionVJContext db, CuentaAcceso cuenta)
{
    public bool EsComunidad => cuenta.Rol == RolesCuenta.Comunidad;
    public bool EsCentro => cuenta.Rol == RolesCuenta.Centro;
    public bool EsAutoridad => cuenta.Rol == RolesCuenta.Autoridad;
    public int? IdComunidad => cuenta.IdComunidad;
    public int? IdCentro => cuenta.IdCentroEducativo;
    public int? Encargado => cuenta.IdEncargado;
    public int IdCuenta => cuenta.IdCuenta;
    public IQueryable<Alerta> AlertasAsignadas => db.Alertas.Where(x => EsAutoridad && x.IdCuentaAutoridad == IdCuenta);

    public IQueryable<Usuario> Estudiantes => db.Usuarios.Where(u => u.TipoUsuario!.Descripcion_Catalogo == "Estudiante" &&
        (EsComunidad ? u.IdComunidad == IdComunidad : EsCentro && u.Activo && db.UsuariosCentrosEducativos.Any(m => m.IdCentroEducativo == IdCentro && m.IdUsuario == u.IdUsuario && m.EstudianteActivo)));
    public IQueryable<Actividad> Actividades => db.Actividades.Where(a => !EsComunidad || a.IdComunidad == IdComunidad);
    public IQueryable<Participacion> Participaciones { get { var estudiantes = Estudiantes; var actividades = Actividades; return db.Participaciones.Where(p => estudiantes.Any(u => u.IdUsuario == p.IdUsuario) && actividades.Any(a => a.IdActividad == p.IdActividad)); } }
    public IQueryable<Seguimiento> Seguimientos { get { var estudiantes = Estudiantes; return db.Seguimientos.Where(s => Encargado != null && s.IdEncargado == Encargado && estudiantes.Any(u => u.IdUsuario == s.IdEstudiante)); } }
    public IQueryable<UsuarioCentroEducativo> Matriculas => db.UsuariosCentrosEducativos.Where(m => EsCentro && m.IdCentroEducativo == IdCentro);
    public IQueryable<Direccion> Direcciones => db.Direcciones.Where(d =>
        (EsComunidad && (db.Comunidades.Any(c => c.IdComunidad == IdComunidad && c.IdDireccion == d.IdDireccion) || db.Actividades.Any(a => a.IdComunidad == IdComunidad && a.IdDireccion == d.IdDireccion))) ||
        (EsCentro && db.CentrosEducativos.Any(c => c.IdCentroEducativo == IdCentro && c.IdDireccion == d.IdDireccion)));
    public Task<bool> EsEstudianteActivo(int id) => Estudiantes.AnyAsync(u => u.IdUsuario == id && u.Activo);
    public Task<bool> EsActividadPermitida(int id) => Actividades.AnyAsync(a => a.IdActividad == id);
    public Task<bool> EsDireccionPermitida(int id) => Direcciones.AnyAsync(d => d.IdDireccion == id && d.Activo);
    public Task<bool> EsEncargadoValido() => db.Usuarios.AnyAsync(u => u.IdUsuario == Encargado && u.Activo && u.TipoUsuario!.Descripcion_Catalogo != "Estudiante" && (!EsComunidad || u.IdComunidad == IdComunidad));
    public Task<bool> CatalogoValido(int id, string tipo, string? valor = null) => db.Catalogos.AnyAsync(c => c.IdCatalogo == id && c.Activo && c.TipoCatalogo!.Activo && c.TipoCatalogo.Nombre_Catalogo == tipo && (valor == null || c.Descripcion_Catalogo == valor));

    private static object? Cat(Catalogo? c) => c == null ? null : new { c.IdCatalogo, c.Descripcion_Catalogo };
    private static object? Dir(Direccion? d) => d == null ? null : new { d.IdDireccion, d.Otras_Sennas };
    private static object? Com(Comunidad? c) => c == null ? null : new { c.IdComunidad, c.Nombre_Comunidad };
    private static object? Persona(Usuario? u) => u == null ? null : new { u.IdUsuario, u.Nombre_Usuario, u.Apellido1_Usuario, u.Apellido2_Usuario };

    public async Task<object?> Leer(string modulo)
    {
        switch (modulo)
        {
            case "comunidades" when EsComunidad || EsAutoridad || EsCentro:
                return (await db.Comunidades.AsNoTracking().Where(c => EsAutoridad || EsCentro || c.IdComunidad == IdComunidad).Include(c => c.Direccion).ToListAsync()).Select(c => new { c.IdComunidad, c.Nombre_Comunidad, c.Descripcion_Comunidad, c.IdDireccion, Direccion = Dir(c.Direccion) });
            case "actividades" when EsComunidad || EsCentro || EsAutoridad:
                return (await Actividades.AsNoTracking().Include(a => a.Comunidad).Include(a => a.Direccion).Include(a => a.EstadoActividad).ToListAsync()).Select(a => new { a.IdActividad, a.IdCentroOrganizador, a.Nombre_Actividad, a.Descripcion_Actividad, a.Fecha_Inicio_Actividad, a.Fecha_Fin_Actividad, a.Cupo_Maximo_Actividad, a.IdComunidad, a.IdEstadoActividad, a.IdDireccion, Comunidad = Com(a.Comunidad), Direccion = Dir(a.Direccion), EstadoActividad = Cat(a.EstadoActividad) });
            case "usuarios" when EsComunidad || EsCentro:
                var estudiantes = Estudiantes;
                return (await db.Usuarios.AsNoTracking().Where(u => estudiantes.Any(s => s.IdUsuario == u.IdUsuario) || (u.IdUsuario == Encargado && u.Activo && u.TipoUsuario!.Descripcion_Catalogo != "Estudiante")).Include(u => u.TipoUsuario).Include(u => u.Comunidad).ToListAsync()).Select(u => new { u.IdUsuario, u.Nombre_Usuario, u.Apellido1_Usuario, u.Apellido2_Usuario, Cedula_Usuario = (EsComunidad || EsCentro) && u.IdUsuario != Encargado ? u.Cedula_Usuario : null, Fecha_Nacimiento_Usuario = (EsComunidad || EsCentro) && u.IdUsuario != Encargado ? (DateOnly?)u.Fecha_Nacimiento_Usuario : null, Fecha_Registro_Usuario = (EsComunidad || EsCentro) && u.IdUsuario != Encargado ? (DateTime?)u.Fecha_Registro_Usuario : null, u.IdGenero, u.IdComunidad, u.IdTipoUsuario, u.Activo, TipoUsuario = Cat(u.TipoUsuario), Comunidad = Com(u.Comunidad) });
            case "participaciones" when EsComunidad || EsCentro:
                return (await Participaciones.AsNoTracking().Include(p => p.Usuario).Include(p => p.Actividad).ToListAsync()).Select(p => new { p.IdParticipacion, p.IdUsuario, p.IdActividad, p.Fecha_Inscripcion, p.Asistio, Usuario = Persona(p.Usuario), Actividad = p.Actividad == null ? null : new { p.Actividad.IdActividad, p.Actividad.Nombre_Actividad, p.Actividad.Fecha_Inicio_Actividad, p.Actividad.Fecha_Fin_Actividad } });
            case "seguimiento" when EsComunidad || EsCentro:
                return (await Seguimientos.AsNoTracking().Include(s => s.Estudiante).Include(s => s.Encargado).ToListAsync()).Select(s => new { s.IdSeguimiento, s.IdEstudiante, s.IdEncargado, s.Asunto_Seguimiento, s.Descripcion_Seguimiento, s.Fecha_Seguimiento, Estudiante = Persona(s.Estudiante), Encargado = Persona(s.Encargado) });
            case "centros" when EsCentro:
                return (await db.CentrosEducativos.AsNoTracking().Where(c => c.IdCentroEducativo == IdCentro && c.Activo).Include(c => c.Direccion).ToListAsync()).Select(c => new { c.IdCentroEducativo, c.Nombre_CentroEducativo, c.Fecha_Registro_CentroEducativo, c.IdDireccion, c.Activo, Direccion = Dir(c.Direccion) });
            case "matriculas" when EsCentro:
                return (await Matriculas.AsNoTracking().Include(m => m.Usuario).Include(m => m.CentroEducativo).ToListAsync()).Select(m => new { m.IdUsuarioCentroEducativo, m.IdUsuario, m.IdCentroEducativo, m.EstudianteActivo, Usuario = Persona(m.Usuario), CentroEducativo = m.CentroEducativo == null ? null : new { m.CentroEducativo.IdCentroEducativo, m.CentroEducativo.Nombre_CentroEducativo } });
            case "casos" when EsAutoridad:
                return (await AlertasAsignadas.AsNoTracking().Include(x => x.Estudiante).ThenInclude(u => u!.Comunidad).Include(x => x.TipoAlerta).Include(x => x.EstadoAlerta).ToListAsync()).Select(x => new { x.IdAlerta, x.Asunto_Alerta, x.Descripcion_Alerta, x.Fecha_Alerta, Estudiante = Persona(x.Estudiante), Comunidad = Com(x.Estudiante?.Comunidad), TipoAlerta = Cat(x.TipoAlerta), EstadoAlerta = Cat(x.EstadoAlerta) });
            case "personas" when EsAutoridad:
                return (await db.Usuarios.AsNoTracking().Where(u => AlertasAsignadas.Any(x => x.IdEstudiante == u.IdUsuario)).Include(u => u.Comunidad).ToListAsync()).Select(u => new { u.IdUsuario, u.Nombre_Usuario, u.Apellido1_Usuario, u.Apellido2_Usuario, Comunidad = Com(u.Comunidad) });
            case "alertas" when EsAutoridad:
                // Solo agregados por estado; no identificadores, motivos ni datos personales.
                return await db.Alertas.AsNoTracking().GroupBy(a => a.EstadoAlerta!.Descripcion_Catalogo).Select(g => new { Estado = g.Key, Cantidad = g.Count() }).ToListAsync();
            case "direcciones" when EsComunidad || EsCentro:
                return await Direcciones.AsNoTracking().Select(d => new { d.IdDireccion, d.Otras_Sennas, d.IdTipoDireccion, d.IdDistrito, d.Activo }).ToListAsync();
            case "catalogos" when EsComunidad || EsCentro:
                return await db.Catalogos.AsNoTracking().Select(c => new { c.IdCatalogo, c.Descripcion_Catalogo, c.IdTipoCatalogo, c.Activo }).ToListAsync();
            case "tipos" when EsComunidad || EsCentro:
                return await db.TiposCatalogo.AsNoTracking().Select(t => new { t.IdTipoCatalogo, t.Nombre_Catalogo, t.Activo }).ToListAsync();
            case "provincias" when EsComunidad || EsCentro:
                return await db.Provincias.AsNoTracking().Select(p => new { p.IdProvincia, p.Descripcion_Provincia, p.Activo }).ToListAsync();
            case "cantones" when EsComunidad || EsCentro:
                return await db.Cantones.AsNoTracking().Select(c => new { c.IdCanton, c.Descripcion_Canton, c.IdProvincia, c.Activo }).ToListAsync();
            case "distritos" when EsComunidad || EsCentro:
                return await db.Distritos.AsNoTracking().Select(d => new { d.IdDistrito, d.Descripcion_Distrito, d.IdCanton, d.Codigo_Postal, d.Activo }).ToListAsync();
            default: return null;
        }
    }
}
