# =============================================================================
# Demostración de tolerancia a fallos (Windows PowerShell)
#   powershell -ExecutionPolicy Bypass -File scripts\demo-failover.ps1
# Requisito: docker compose up -d --build   y que las dos réplicas estén "healthy"
# =============================================================================
$ErrorActionPreference = "Continue"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$Base = if ($env:BASE_URL) { $env:BASE_URL } else { "http://localhost:8080" }

function Mostrar-Replicas([int]$Veces = 6) {
    for ($i = 1; $i -le $Veces; $i++) {
        try {
            $r = Invoke-WebRequest -Uri "$Base/api/info" -UseBasicParsing -TimeoutSec 15
            $info = $r.Content | ConvertFrom-Json
            Write-Host ("  petición {0}: atendida por {1}  (circuito Supabase: {2})" -f $i, $info.instancia, $info.circuito_supabase)
        } catch {
            Write-Host ("  petición {0}: sin respuesta de la API -> el sitio usa el modo respaldo" -f $i) -ForegroundColor Yellow
        }
        Start-Sleep -Milliseconds 400
    }
}

function Mostrar-Catalogo {
    try {
        $r = Invoke-WebRequest -Uri "$Base/api/productos" -UseBasicParsing -TimeoutSec 40
        $productos = $r.Content | ConvertFrom-Json
        Write-Host ("  catálogo: {0} productos | fuente: {1} | réplica: {2}" -f $productos.Count, $r.Headers["X-Fuente-Datos"], $r.Headers["X-Instancia"])
    } catch {
        Write-Host ("  catálogo: la consulta tardó demasiado o falló ({0})" -f $_.Exception.Message) -ForegroundColor Yellow
    }
}

function Simular-Supabase([bool]$Caido) {
    $estado = $Caido.ToString().ToLower()
    for ($i = 0; $i -lt 6; $i++) {   # varias veces para que el balanceador alcance ambas réplicas
        try { Invoke-WebRequest -Method Post -Uri "$Base/api/caos/supabase?activo=$estado" -UseBasicParsing -TimeoutSec 10 | Out-Null } catch {}
    }
}

function Esperar-Replicas {
    Write-Host "  esperando a que Payara arranque en las dos réplicas (puede tardar 2 a 3 minutos)..."
    $limite = (Get-Date).AddMinutes(6)
    do {
        Start-Sleep -Seconds 10
        $e1 = docker inspect -f "{{.State.Health.Status}}" optica-backend-1 2>$null
        $e2 = docker inspect -f "{{.State.Health.Status}}" optica-backend-2 2>$null
        Write-Host ("    api-1: {0} | api-2: {1}" -f $e1, $e2)
    } until (($e1 -eq "healthy" -and $e2 -eq "healthy") -or (Get-Date) -gt $limite)
}

Write-Host "`n0) Preparación: se carga el catálogo en la caché de las réplicas" -ForegroundColor Cyan
Mostrar-Catalogo
Mostrar-Catalogo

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
Esperar-Replicas
Mostrar-Replicas

Write-Host "`n5) Falla de la base de datos (Supabase): circuit breaker + caché" -ForegroundColor Cyan
Mostrar-Catalogo
Mostrar-Catalogo
Simular-Supabase $true
Start-Sleep -Seconds 1
# Cada réplica necesita 3 fallos seguidos de Supabase para abrir el circuito
for ($i = 0; $i -lt 8; $i++) { Mostrar-Catalogo }
Mostrar-Replicas 4
Write-Host "  -> Revisa Grafana (http://localhost:3000): el panel 'Circuit breaker Supabase' pasa a ABIERTO" -ForegroundColor Yellow

Write-Host "`n6) Supabase vuelve: el circuito se cierra solo tras la espera (CB_ESPERA_SEGUNDOS)" -ForegroundColor Cyan
Simular-Supabase $false
Start-Sleep -Seconds 22
Mostrar-Catalogo
Mostrar-Replicas 4
Write-Host "`nDemostración terminada." -ForegroundColor Green
