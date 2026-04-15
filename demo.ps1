# ╔══════════════════════════════════════════════════════╗
# ║         VotingDAO — Iniciar / Resetear Demo          ║
# ║   Uso: click derecho → "Ejecutar con PowerShell"     ║
# ╚══════════════════════════════════════════════════════╝

$root     = Split-Path -Parent $MyInvocation.MyCommand.Path
$frontend = Join-Path $root "frontend"

Write-Host ""
Write-Host "══════════════════════════════════════" -ForegroundColor Cyan
Write-Host "   VotingDAO - Iniciando demo...      " -ForegroundColor Cyan
Write-Host "══════════════════════════════════════" -ForegroundColor Cyan
Write-Host ""

# ── 1. Arrancar nodo SOLO si no está corriendo ────────────────
$nodoActivo = (Get-NetTCPConnection -LocalPort 8546 -ErrorAction SilentlyContinue).Count -gt 0

if ($nodoActivo) {
    Write-Host "✅ Nodo Hardhat ya está corriendo (puerto 8545)" -ForegroundColor Green
} else {
    Write-Host "🔗 Arrancando nodo Hardhat..." -ForegroundColor Yellow
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root'; npm run node" -WindowStyle Normal
    Write-Host "   Esperando que el nodo arranque..." -ForegroundColor Gray
    Start-Sleep -Seconds 6
}

# ── 2. Matar solo el frontend (puerto 3000) ───────────────────
Write-Host "🔪 Liberando frontend (puerto 3000)..." -ForegroundColor Yellow
$pids3000 = (Get-NetTCPConnection -LocalPort 3000 -ErrorAction SilentlyContinue).OwningProcess | Select-Object -Unique
foreach ($p in $pids3000) {
    if ($p -and $p -ne 0) {
        Stop-Process -Id $p -Force -ErrorAction SilentlyContinue
        Write-Host "   Puerto 3000 liberado (PID $p)" -ForegroundColor Gray
    }
}
Start-Sleep -Seconds 1

# ── 3. Correr reset.js ────────────────────────────────────────
Write-Host "🔄 Reseteando blockchain..." -ForegroundColor Yellow
Set-Location $root
$result = & npx hardhat run scripts/reset.js --network localhost 2>&1
Write-Host $result

# ── 4. Arrancar frontend en ventana nueva ─────────────────────
Write-Host ""
Write-Host "🌐 Arrancando frontend..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$frontend'; npm start"

Write-Host ""
Write-Host "══════════════════════════════════════" -ForegroundColor Green
Write-Host "   ✅ Todo listo!                     " -ForegroundColor Green
Write-Host "   Abre: http://localhost:3000        " -ForegroundColor Green
Write-Host "══════════════════════════════════════" -ForegroundColor Green
Write-Host ""
Write-Host "Presiona Enter para cerrar esta ventana..."
Read-Host
