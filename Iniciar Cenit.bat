@echo off
chcp 65001 >nul
title Cenit
cd /d "%~dp0"
rem ID de cliente de Google del proyecto Cenit (no es secreto)
set GOOGLE_CLIENT_ID=848668787303-6i0htflhkbpemv95s7kmm995tv0ho76j.apps.googleusercontent.com
where node >nul 2>nul || (echo Instala Node.js desde https://nodejs.org y vuelve a abrir este archivo. & pause & exit /b)
start "" /min cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:4200"
node server.js --local
pause
