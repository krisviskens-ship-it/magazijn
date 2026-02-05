@echo off
title Fluxys ICM Magazijn Shop - Server
cd /d "%~dp0"

echo ====================================================
echo   FLUXYS ICM MAGAZIJN SHOP - LOKALE SERVER
echo ====================================================
echo.
echo Status: Actief op poort 3000
echo Link: http://localhost:3000
echo.
echo TIP: Als de pagina wit blijft, druk Ctrl+F5 in Chrome.
echo.

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "$port=3000; $url='http://localhost:'+$port+'/'; $baseDir='%~dp0'.TrimEnd('\'); " ^
    "$listener=New-Object System.Net.HttpListener; $listener.Prefixes.Add($url); " ^
    "try { $listener.Start() } catch { Write-Host 'FOUT: Sluit andere zwarte vensters eerst.' -ForegroundColor Red; pause; exit }; " ^
    "Start-Process $url; " ^
    "while ($listener.IsListening) { " ^
    "    $context=$listener.GetContext(); $req=$context.Request; $res=$context.Response; " ^
    "    $path=$req.Url.LocalPath.TrimStart('/'); if ([string]::IsNullOrEmpty($path)) { $path='index.html' }; " ^
    "    $file=Join-Path $baseDir $path; " ^
    "    if (-not (Test-Path $file -PathType Leaf)) { " ^
    "        if (Test-Path ($file+'.tsx')) { $file+='.tsx' } " ^
    "        elseif (Test-Path ($file+'.ts')) { $file+='.ts' } " ^
    "    }; " ^
    "    if (Test-Path $file -PathType Leaf) { " ^
    "        $ext=[System.IO.Path]::GetExtension($file).ToLower(); " ^
    "        $res.ContentType = switch($ext) { " ^
    "            '.html' {'text/html; charset=utf-8'} " ^
    "            '.tsx'  {'text/javascript; charset=utf-8'} " ^
    "            '.ts'   {'text/javascript; charset=utf-8'} " ^
    "            '.js'   {'text/javascript; charset=utf-8'} " ^
    "            '.css'  {'text/css; charset=utf-8'} " ^
    "            '.json' {'application/json; charset=utf-8'} " ^
    "            default {'application/octet-stream'} " ^
    "        }; " ^
    "        $res.AddHeader('Access-Control-Allow-Origin', '*'); " ^
    "        $res.AddHeader('Cache-Control', 'no-store, no-cache, must-revalidate'); " ^
    "        $bytes=[System.IO.File]::ReadAllBytes($file); " ^
    "        $res.ContentLength64=$bytes.Length; " ^
    "        $res.OutputStream.Write($bytes, 0, $bytes.Length); " ^
    "        Write-Host ('[LADEN] ' + $path) -ForegroundColor Gray; " ^
    "    } else { " ^
    "        $res.StatusCode=404; " ^
    "    }; " ^
    "    $res.Close(); " ^
    "} "
pause