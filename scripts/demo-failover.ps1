# =============================================================================
# Demostración de tolerancia a fallos (Windows PowerShell)
#   powershell -ExecutionPolicy Bypass -File scripts\demo-failover.ps1
# Requisito: docker compose up -d --build   (y esperar ~1 minuto)
# =============================================================================
$ErrorActionPreference = "Stop"
$Base = if ($env:BASE_URL) { $env:BASE_URL } else { "http://localhost:8080" }

function Mostrar-Replicas([int]$Veces = 6) {
    for ($i = 1; $i -le $Veces; $i++) {
        try {
            $r = Invoke-WebRequest -Uri "$Base/api/info" -UseBasicParsing -TimeoutSec 5
            $info = $r.Content | ConvertFrom-Json
            Write-Host ("  petición {0}: atendida por {1}  (circuito Supabase: {2})" -f $i, $info.instancia, $info.circuito_supabase)
        } catch {
            Write-Host ("  petición {0}: sin respuesta de la API -> el sitio usa el modo respaldo" -f $i) -ForegroundColor Yellow
        }
        Start-Sleep -Milliseconds 400
    }
}

function Mostrar-Catalogo {
    $r = Invoke-WebRequest -Uri "$Base/api/productos" -UseBasicParsing -TimeoutSec 10
    $productos = $r.Content | ConvertFrom-Json
    Write-Host ("  catálogo: {0} productos | fuente: {1} | réplica: {2}" -f $productos.Count, $r.Headers["X-Fuente-Datos"], $r.Headers["X-Instancia"])
}

function Simular-Supabase([bool]$Caido) {
    $estado = $Caido.ToString().ToLower()
    for ($i = 0; $i -lt 6; $i++) {   # varias veces para que el balanceador alcance ambas réplicas
        try { Invoke-WebRequest -Method Post -Uri "$Base/api/caos/supabase?activo=$estado" -UseBasicParsing -TimeoutSec 5 | Out-Null } catch {}
    }
}

Write-Host "`n1) Balanceo de carga: Nginx reparte las peticiones entre las réplicas" -ForegroundColor Cyan
Mostrar-Replicas

Write-Host "`n2) Caída de una réplica: docker stop optica-backend-1" -ForegroundColor Cyan
docker stop optica-backend-1 | Out-Null
Mostrar-Replicas
Mostrar-Catalogo

Write-Host "`n3) Caída de TODAS las réplicas: el catálogo sigue disponible (respaldo estático de Nginx)" -ForegroundColor Cyan
docker stop optica-backend-2 | Out-Null
Mostrar-Catalogo

Write-Host "`n4) Recuperación: docker start (Docker también las reinicia solo si fallan, restart: unless-stopped)" -ForegroundColor Cyan
docker start optica-backend-1 optica-backend-2 | Out-Null
Write-Host "  esperando a que Payara arranque..."
do { Start-Sleep -Seconds 5; $ok = $true; try { Invoke-WebRequest "$Base/api/health" -UseBasicParsing -TimeoutSec 3 | Out-Null } catch { $ok = $false } } until ($ok)
Start-Sleep -Seconds 10
Mostrar-Replicas

Write-Host "`n5) Falla de la base de datos (Supabase): circuit breaker + caché" -ForegroundColor Cyan
Mostrar-Catalogo
Simular-Supabase $true
Start-Sleep -Seconds 1
for ($i = 0; $i -lt 4; $i++) { Mostrar-Catalogo }
Mostrar-Replicas 4
Write-Host "  -> Revisa Grafana (http://localhost:3000): el panel 'Circuit breaker Supabase' pasa a ABIERTO" -ForegroundColor Yellow

Write-Host "`n6) Supabase vuelve: el circuito se cierra solo tras la espera (CB_ESPERA_SEGUNDOS)" -ForegroundColor Cyan
Simular-Supabase $false
Start-Sleep -Seconds 22
Mostrar-Catalogo
Mostrar-Replicas 4
Write-Host "`nDemostración terminada." -ForegroundColor Green
