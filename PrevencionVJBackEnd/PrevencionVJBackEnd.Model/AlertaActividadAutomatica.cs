using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
namespace PrevencionVJBackEnd.Model;
[Table("AlertaActividadAutomatica")]
public class AlertaActividadAutomatica
{
    [Key] public int IdAlertaAutomatica { get; set; }
    public int IdActividad { get; set; }
    public string Regla { get; set; } = "";
    public string Descripcion { get; set; } = "";
    public DateTime DetectadaUtc { get; set; }
    public DateTime ActualizadaUtc { get; set; }
    public bool Activa { get; set; }
}
