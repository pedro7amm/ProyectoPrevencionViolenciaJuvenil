using Microsoft.EntityFrameworkCore;
using PrevencionVJBackEnd.DA;
namespace PrevencionVJBackEnd.SI.Servicios;
public class RevisionAutomaticaActividades(IServiceScopeFactory scopes, ILogger<RevisionAutomaticaActividades> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromMinutes(1));
        do
        {
            try
            {
                using var scope = scopes.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<PrevencionVJContext>();
                await db.Database.ExecuteSqlRawAsync("EXEC dbo.RevisarAlertasActividades", stoppingToken);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { return; }
            catch (Exception ex) { logger.LogError(ex, "No se pudo completar la revision automatica de actividades. Verifique la migracion V7."); }
        } while (await timer.WaitForNextTickAsync(stoppingToken));
    }
}
