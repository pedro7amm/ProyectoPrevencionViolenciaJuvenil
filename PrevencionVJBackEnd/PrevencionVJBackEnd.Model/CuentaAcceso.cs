using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Text.Json.Serialization;

namespace PrevencionVJBackEnd.Model;

[Table("CuentaAcceso")]
public class CuentaAcceso
{
    [Key] public int IdCuenta { get; set; }
    [MaxLength(120)] public string Nombre { get; set; } = "";
    [MaxLength(254)] public string Correo { get; set; } = "";
    [JsonIgnore, MaxLength(512)] public string PasswordHash { get; set; } = "";
    [MaxLength(30)] public string Rol { get; set; } = "";
    public int? IdComunidad { get; set; }
    public int? IdCentroEducativo { get; set; }
    public int? IdEncargado { get; set; }
    public bool Activo { get; set; } = true;
    [ConcurrencyCheck] public int VersionSesion { get; set; } = 1;
}
